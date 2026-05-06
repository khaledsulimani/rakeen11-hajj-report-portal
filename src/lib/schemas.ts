import { z } from "zod";

// ── Location detail sub-schemas ─────────────────────────────

export const makkahDetailsSchema = z.object({
  residence_name: z.string().min(1).max(200),
  floor: z.string().min(1).max(100),
  cluster: z.string().min(1).max(100),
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
