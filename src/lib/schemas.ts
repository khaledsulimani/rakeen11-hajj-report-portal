import { z } from "zod";

// ── Predefined Makkah select options ────────────────────────

/** Cluster codes for Makkah accommodation — used in select and server validation */
export const MAKKAH_CLUSTERS = [
  "KJT-17", "KJT-18", "KJT-19", "KJT-20", "KJT-21", "KJT-22",
  "UPG-25", "UPG-26", "UPG-27", "UPG-28",
  "YIA-24",
] as const;

/** Floor numbers for Makkah accommodation — stored as numeric strings "1"–"15" */
export const MAKKAH_FLOORS = [
  "1","2","3","4","5","6","7","8","9","10","11","12","13","14","15",
] as const;

/**
 * Canonical hotel list with per-locale display labels.
 * The wizard stores whatever label the pilgrim's locale shows; the reverse-lookup
 * in `getHotelDisplayName` maps any stored variant back to the correct display.
 */
export const MAKKAH_HOTELS: ReadonlyArray<{
  value: string;
  labels: { ar: string; en: string; id: string };
}> = [
  {
    value: "Wahdat Al-Khayr Hotel",
    labels: { ar: "فندق وحدة الخير", en: "Wahdat Al-Khayr Hotel", id: "Wahdat Al-Khayr Hotel" },
  },
  {
    value: "Maysan Al-Zumurrud Hotel Company",
    labels: { ar: "شركة ميسان الزمرد الفندقية", en: "Maysan Al-Zumurrud Hotel Company", id: "Maysan Al-Zumurrud Hotel Company" },
  },
  {
    value: "Maysan Al-Masi Hotel Company",
    labels: { ar: "شركة ميسان الماسي الفندقية", en: "Maysan Al-Masi Hotel Company", id: "Maysan Al-Masi Hotel Company" },
  },
  {
    value: "Qasr Su'ad Hotel Establishment",
    labels: { ar: "مؤسسة قصر سعاد الفندقية", en: "Qasr Su'ad Hotel Establishment", id: "Qasr Su'ad Hotel Establishment" },
  },
  {
    value: "Zahrat Al-Sa'd Hotel",
    labels: { ar: "فندق زهرة السعد الفندقية", en: "Zahrat Al-Sa'd Hotel", id: "Zahrat Al-Sa'd Hotel" },
  },
  {
    value: "Al-Masah Al-Rawdah",
    labels: { ar: "الماسة الروضة", en: "Al-Masah Al-Rawdah", id: "Al-Masah Al-Rawdah" },
  },
  {
    value: "Waqf Yaqub Bek Al-Qoqandi 1",
    labels: { ar: "وقف يعقوب بيك القوقندي 1", en: "Waqf Yaqub Bek Al-Qoqandi 1", id: "Waqf Yaqub Bek Al-Qoqandi 1" },
  },
  {
    value: "Waqf Yaqub Bek Al-Qoqandi 2",
    labels: { ar: "وقف يعقوب بيك القوقندي 2", en: "Waqf Yaqub Bek Al-Qoqandi 2", id: "Waqf Yaqub Bek Al-Qoqandi 2" },
  },
];

/**
 * Reverse-lookup: given any stored residence_name value (which could be the Arabic,
 * English, or Indonesian hotel name depending on which locale the pilgrim used),
 * return the appropriate localised display label.
 *
 * Falls back to the original stored string for old free-text tickets or unknown values.
 */
const _hotelByAnyName = new Map<string, { ar: string; en: string; id: string }>();
for (const hotel of MAKKAH_HOTELS) {
  _hotelByAnyName.set(hotel.labels.ar, hotel.labels);
  _hotelByAnyName.set(hotel.labels.en, hotel.labels);
  _hotelByAnyName.set(hotel.labels.id, hotel.labels);
}

export function getHotelDisplayName(stored: string | null | undefined, locale: string): string {
  if (!stored) return stored ?? "";
  const labels = _hotelByAnyName.get(stored);
  if (!labels) return stored; // safe fallback for old or unknown values
  if (locale === "ar") return labels.ar;
  if (locale === "id") return labels.id;
  return labels.en;
}

// ── Location detail sub-schemas ─────────────────────────────

export const makkahDetailsSchema = z.object({
  residence_name: z.string().min(1).max(200),
  floor: z.enum(MAKKAH_FLOORS),
  cluster: z.enum(MAKKAH_CLUSTERS),
});

export const tentDetailsSchema = z.object({
  tent_number: z.string().min(1).max(50),
  cluster: z.string().min(1).max(100),
});

// ── Create ticket ───────────────────────────────────────────
// Discriminated union: location_slug drives which detail fields are required.
// notes is optional UNLESS category_slug === 'other', enforced with .refine().

export const createTicketSchema = z
  .discriminatedUnion("location_slug", [
    z.object({
      location_slug: z.literal("makkah"),
      location_details: makkahDetailsSchema,
      category_id: z.string().uuid("Invalid category"),
      category_slug: z.string().min(1),
      pilgrim_name: z.string().min(1, "اسم الحاج مطلوب").max(200),
      notes: z.string().max(2000).optional(),
      image_url: z.string().url().optional(),
    }),
    z.object({
      location_slug: z.literal("arafat"),
      location_details: tentDetailsSchema,
      category_id: z.string().uuid("Invalid category"),
      category_slug: z.string().min(1),
      pilgrim_name: z.string().min(1, "اسم الحاج مطلوب").max(200),
      notes: z.string().max(2000).optional(),
      image_url: z.string().url().optional(),
    }),
    z.object({
      location_slug: z.literal("mina"),
      location_details: tentDetailsSchema,
      category_id: z.string().uuid("Invalid category"),
      category_slug: z.string().min(1),
      pilgrim_name: z.string().min(1, "اسم الحاج مطلوب").max(200),
      notes: z.string().max(2000).optional(),
      image_url: z.string().url().optional(),
    }),
  ])
  .refine(
    (data) => {
      // notes is mandatory when category is 'other'
      if (data.category_slug === "other") {
        return typeof data.notes === "string" && data.notes.trim().length > 0;
      }
      return true;
    },
    {
      message: "Notes are required when selecting 'Other' as the category",
      path: ["notes"],
    }
  );

export type CreateTicketInput = z.infer<typeof createTicketSchema>;

// ── Track ticket (pilgrim lookup) ───────────────────────────

export const trackTicketSchema = z.object({
  reference_no: z
    .string()
    .regex(
      /^[MAN]-\d{4}$/,
      "Reference number must be in the format M-1234, A-5678, or N-0001"
    ),
});

export type TrackTicketInput = z.infer<typeof trackTicketSchema>;

// ── Close ticket (pilgrim confirmation) ────────────────────

export const closeTicketSchema = z.object({
  reference_no: z
    .string()
    .regex(/^[MAN]-\d{4}$/),
});

export type CloseTicketInput = z.infer<typeof closeTicketSchema>;

// ── Update ticket status (manager) ─────────────────────────

export const updateTicketStatusSchema = z.object({
  ticket_id: z.string().uuid("Invalid ticket ID"),
  status: z.enum(["open", "in_progress", "resolved_pending_confirmation"]),
  comment: z.string().max(2000).optional(),
});

export type UpdateTicketStatusInput = z.infer<typeof updateTicketStatusSchema>;

// ── Manager login ───────────────────────────────────────────

export const loginSchema = z.object({
  name: z.string().min(1, "Name is required").max(200),
  password: z.string().min(1, "Password is required"),
});

export type LoginInput = z.infer<typeof loginSchema>;

// ── Manager change password ─────────────────────────────────

export const changePasswordSchema = z
  .object({
    new_password: z.string().min(8, "Password must be at least 8 characters"),
    confirm_password: z.string().min(1),
  })
  .refine((data) => data.new_password === data.confirm_password, {
    message: "Passwords do not match",
    path: ["confirm_password"],
  });

export type ChangePasswordInput = z.infer<typeof changePasswordSchema>;
