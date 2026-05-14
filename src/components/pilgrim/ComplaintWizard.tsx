"use client";

import { useState, useTransition, useRef } from "react";
import { useLocale, useTranslations } from "next-intl";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { createClient } from "@/lib/supabase/client";
import { createTicket } from "@/lib/actions/create-ticket";
import { MAKKAH_CLUSTERS, MAKKAH_FLOORS } from "@/lib/schemas";
import imageCompression from "browser-image-compression";
import ContactsAndHotels from "./ContactsAndHotels";
import type { Category, Location } from "@/lib/types";

// ── Category icons (emoji fallback by slug) ──────────────────
const CATEGORY_ICONS: Record<string, string> = {
  room: "🛏️",
  elevator: "🛗",
  overcrowding_room: "👥",
  tent: "⛺",
  overcrowding_tent: "👥",
  bathrooms: "🚿",
  electrical_fault: "⚡",
  ac_fault: "❄️",
  missing_bedding: "🛏",
  worker_shortage: "👷",
  meal_delay: "🍽️",
  no_cold_drinks: "🥤",
  no_water: "💧",
  deaths: "🛑",
  patients: "🏥",
  special_needs: "♿",
  transport: "🚌",
  lost_nusuk_card: "🪪",
  missing_nusuk_card: "🔍",
  other: "📝",
};

// Categories that use "وصف الحالة" instead of "وصف المشكلة"
const CASE_DESC_SLUGS = new Set([
  "patients",
  "deaths",
  "special_needs",
  "lost_nusuk_card",
  "missing_nusuk_card",
]);

// ── Steps ─────────────────────────────────────────────────────
type Step = "location" | "details" | "category" | "info" | "success";

interface WizardProps {
  locations: Location[];
  categories: Category[];
}

// ── Makkah details form schema ────────────────────────────────
const makkahDetailsForm = z.object({
  residence_name: z.string().min(1, "required"),
  floor: z.string().min(1, "required"),
  cluster: z.string().min(1, "required"),
});

const tentDetailsForm = z.object({
  tent_number: z.string().min(1, "required"),
  cluster: z.string().min(1, "required"),
});

type MakkahForm = z.infer<typeof makkahDetailsForm>;
type TentForm = z.infer<typeof tentDetailsForm>;

// ── Info form ──────────────────────────────────────────────────
interface InfoForm {
  pilgrim_name: string;
  notes: string;
}

// ── Pill component ────────────────────────────────────────────
function StepPill({
  stepNum,
  label,
  isActive,
  isDone,
}: {
  stepNum: number;
  label: string;
  isActive: boolean;
  isDone: boolean;
}) {
  return (
    <div className={`flex flex-col items-center gap-1 ${isActive ? "opacity-100" : isDone ? "opacity-60" : "opacity-30"}`}>
      <div
        className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold border-2 transition-colors
          ${isActive ? "bg-[#987C3E] border-[#987C3E] text-white" : isDone ? "bg-green-500 border-green-500 text-white" : "bg-white border-gray-300 text-gray-400"}`}
      >
        {isDone ? "✓" : stepNum}
      </div>
      <span className="text-[10px] text-gray-500 hidden sm:block">{label}</span>
    </div>
  );
}

// ── Main Wizard ───────────────────────────────────────────────
export default function ComplaintWizard({ locations, categories }: WizardProps) {
  const t = useTranslations();
  const locale = useLocale();

  const [step, setStep] = useState<Step>("location");
  const [selectedLocation, setSelectedLocation] = useState<Location | null>(null);
  const [locationDetails, setLocationDetails] = useState<Record<string, string>>({});
  const [selectedCategory, setSelectedCategory] = useState<Category | null>(null);
  const [referenceNo, setReferenceNo] = useState<string>("");
  const [serverError, setServerError] = useState<string>("");
  const [isPending, startTransition] = useTransition();

  // Info form state (simple controlled — avoid hook-form re-init issues)
  const [pilgrimName, setPilgrimName] = useState("");
  const [pilgrimNameError, setPilgrimNameError] = useState("");
  const [notes, setNotes] = useState("");
  const [notesError, setNotesError] = useState("");

  // Image upload
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string>("");
  const [imageUploading, setImageUploading] = useState(false);
  const [imageError, setImageError] = useState("");

  // Makkah details form
  const makkahForm = useForm<MakkahForm>({
    resolver: zodResolver(makkahDetailsForm),
    mode: "onSubmit",
    defaultValues: { residence_name: "", floor: "", cluster: "" },
  });

  // Tent details form
  const tentForm = useForm<TentForm>({
    resolver: zodResolver(tentDetailsForm),
    mode: "onSubmit",
  });

  // ── Helpers ─────────────────────────────────────────────────
  function name(item: { name_ar: string; name_en: string; name_id: string }) {
    if (locale === "ar") return item.name_ar;
    if (locale === "id") return item.name_id;
    return item.name_en;
  }

  const currentStep = (() => {
    if (step === "location") return 1;
    if (step === "details") return 2;
    if (step === "category") return 3;
    if (step === "info") return 4;
    return 5;
  })();

  const filteredCategories = categories.filter((cat) => {
    if (!cat.location_slugs || cat.location_slugs.length === 0) return true;
    return selectedLocation
      ? cat.location_slugs.includes(selectedLocation.slug)
      : true;
  });

  // ── Step handlers ───────────────────────────────────────────
  function pickLocation(loc: Location) {
    setSelectedLocation(loc);
    makkahForm.reset();
    tentForm.reset();
    setStep("details");
  }

  function submitDetails() {
    if (!selectedLocation) return;

    if (selectedLocation.field_schema === "makkah") {
      makkahForm.handleSubmit((data) => {
        setLocationDetails(data);
        setStep("category");
      })();
    } else {
      tentForm.handleSubmit((data) => {
        setLocationDetails(data);
        setStep("category");
      })();
    }
  }

  function pickCategory(cat: Category) {
    setSelectedCategory(cat);
    setNotes("");
    setNotesError("");
    setPilgrimName("");
    setPilgrimNameError("");
    setImageFile(null);
    setImagePreview("");
    setImageError("");
    setStep("info");
  }

  function submitInfo() {
    let valid = true;

    // Pilgrim name is mandatory
    if (!pilgrimName.trim()) {
      setPilgrimNameError(t("pilgrimInfo.nameRequired"));
      valid = false;
    } else {
      setPilgrimNameError("");
    }

    // Notes required for "other"
    if (selectedCategory?.slug === "other" && !notes.trim()) {
      setNotesError(t("pilgrimInfo.notesRequired"));
      valid = false;
    } else {
      setNotesError("");
    }

    if (!valid) return;
    handleSubmit();
  }

  function handleSubmit() {
    if (!selectedLocation || !selectedCategory) return;

    setServerError("");

    startTransition(async () => {
      let imageUrl: string | undefined;

      // Upload image if selected
      if (imageFile) {
        setImageUploading(true);
        setImageError("");
        try {
          const compressed = await imageCompression(imageFile, {
            maxSizeMB: 1,
            maxWidthOrHeight: 1920,
            useWebWorker: true,
          });
          const supabase = createClient();
          const ext = imageFile.name.split(".").pop() ?? "jpg";
          const fileName = `${Date.now()}-${Math.random().toString(36).slice(2)}.${ext}`;
          const { data: uploadData, error: uploadError } = await supabase.storage
            .from("ticket-images")
            .upload(fileName, compressed, { upsert: false });
          if (uploadError) throw uploadError;
          const { data: urlData } = supabase.storage
            .from("ticket-images")
            .getPublicUrl(uploadData.path);
          imageUrl = urlData.publicUrl;
        } catch {
          setImageError(t("pilgrimInfo.photoError"));
          setImageUploading(false);
          return;
        }
        setImageUploading(false);
      }

      const payload = {
        location_slug: selectedLocation.slug as "makkah" | "arafat" | "mina",
        location_details: locationDetails as never,
        category_id: selectedCategory.id,
        category_slug: selectedCategory.slug,
        pilgrim_name: pilgrimName.trim(),
        notes: notes.trim() || undefined,
        image_url: imageUrl,
      };

      const result = await createTicket(payload);

      if (result.success) {
        setReferenceNo(result.ticket.reference_no);
        setStep("success");
      } else {
        setServerError(result.error);
      }
    });
  }

  // ── STEP 1: Location picker ──────────────────────────────────
  if (step === "location") {
    return (
      <div className="step-enter py-8 px-4 max-w-2xl mx-auto">
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold text-[#987C3E] mb-3">
            {t("locations.welcomeTitle")}
          </h1>
          <h2 className="text-xl font-semibold text-gray-800 mb-2">
            {t("locations.title")}
          </h2>
          <p className="text-gray-500 text-sm">{t("locations.subtitle")}</p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {locations.map((loc) => (
            <button
              key={loc.id}
              onClick={() => pickLocation(loc)}
              className="bg-white border-2 border-gray-200 rounded-2xl p-6 flex flex-col items-center justify-center hover:border-[#987C3E] hover:shadow-lg transition-all duration-200 text-center active:scale-95 min-h-[100px]"
            >
              <span className="font-semibold text-gray-800 text-base">
                {name(loc)}
              </span>
            </button>
          ))}
        </div>

        <ContactsAndHotels />
      </div>
    );
  }

  // ── Progress bar (steps 2–4) ─────────────────────────────────
  const stepLabels =
    locale === "ar"
      ? ["الموقع", "التفاصيل", "النوع", "معلوماتك"]
      : locale === "id"
      ? ["Lokasi", "Rincian", "Jenis", "Info"]
      : ["Location", "Details", "Type", "Info"];

  const ProgressBar = (
    <div className="flex items-center justify-center gap-3 mb-6 px-4">
      {[1, 2, 3, 4].map((n) => (
        <div key={n} className="flex items-center gap-2">
          <StepPill
            stepNum={n}
            label={stepLabels[n - 1]}
            isActive={currentStep === n}
            isDone={currentStep > n}
          />
          {n < 4 && (
            <div
              className={`h-0.5 w-6 sm:w-10 transition-colors ${
                currentStep > n ? "bg-green-500" : "bg-gray-200"
              }`}
            />
          )}
        </div>
      ))}
    </div>
  );

  // ── STEP 2: Location details ─────────────────────────────────
  if (step === "details") {
    const inputCls =
      "w-full px-3 py-2.5 border border-gray-300 rounded-xl text-base focus:outline-none focus:border-[#987C3E] focus:ring-1 focus:ring-[#987C3E] bg-white transition";
    const labelCls = "block text-sm font-medium text-gray-700 mb-1";
    const errorCls = "text-red-500 text-xs mt-1";

    // Hotel options — reuse the existing ContactsAndHotels data from translations
    const hotelGroups = t.raw("ContactsAndHotels.hotelGroups") as {
      area: string;
      hotels: { name: string; mapUrl: string }[];
    }[];
    const hotelNames = hotelGroups.flatMap((g) => g.hotels.map((h) => h.name));

    // Localised floor labels (stored value is always the numeric string "1"–"15")
    function floorLabel(n: string) {
      if (locale === "ar") return `الطابق ${n}`;
      if (locale === "id") return `Lantai ${n}`;
      return `Floor ${n}`;
    }

    return (
      <div className="step-enter py-8 px-4 max-w-lg mx-auto">
        {ProgressBar}

        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
          <button
            onClick={() => setStep("location")}
            className="text-[#987C3E] text-sm mb-4 flex items-center gap-1 hover:underline"
          >
            ‹ {t("common.back")}
          </button>
          <h2 className="text-lg font-bold text-gray-800 mb-1">
            {t("locationDetails.title")}
          </h2>
          <p className="text-gray-500 text-xs mb-5">
            {selectedLocation ? name(selectedLocation) : ""}
          </p>

          {selectedLocation?.field_schema === "makkah" ? (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                submitDetails();
              }}
              className="space-y-4"
            >
              {/* Hotel name — select from predefined list */}
              <div>
                <label className={labelCls}>{t("locationDetails.residenceName")} *</label>
                <select
                  {...makkahForm.register("residence_name")}
                  className={inputCls}
                >
                  <option value="" disabled>{t("locationDetails.selectHotel")}</option>
                  {hotelNames.map((hotelName) => (
                    <option key={hotelName} value={hotelName}>
                      {hotelName}
                    </option>
                  ))}
                </select>
                {makkahForm.formState.errors.residence_name && (
                  <p className={errorCls}>{t("common.required")}</p>
                )}
              </div>

              {/* Floor — select 1–15 */}
              <div>
                <label className={labelCls}>{t("locationDetails.floor")} *</label>
                <select
                  {...makkahForm.register("floor")}
                  className={inputCls}
                >
                  <option value="" disabled>{t("locationDetails.selectFloor")}</option>
                  {MAKKAH_FLOORS.map((n) => (
                    <option key={n} value={n}>
                      {floorLabel(n)}
                    </option>
                  ))}
                </select>
                {makkahForm.formState.errors.floor && (
                  <p className={errorCls}>{t("common.required")}</p>
                )}
              </div>

              {/* Cluster — select from predefined codes */}
              <div>
                <label className={labelCls}>{t("locationDetails.cluster")} *</label>
                <select
                  {...makkahForm.register("cluster")}
                  className={inputCls}
                >
                  <option value="" disabled>{t("locationDetails.selectCluster")}</option>
                  {MAKKAH_CLUSTERS.map((code) => (
                    <option key={code} value={code}>
                      {code}
                    </option>
                  ))}
                </select>
                {makkahForm.formState.errors.cluster && (
                  <p className={errorCls}>{t("common.required")}</p>
                )}
              </div>

              <button
                type="submit"
                className="w-full bg-[#987C3E] hover:bg-[#7a6330] text-white font-semibold py-3 rounded-xl transition-colors"
              >
                {t("common.next")}
              </button>
            </form>
          ) : (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                submitDetails();
              }}
              className="space-y-4"
            >
              <div>
                <label className={labelCls}>{t("locationDetails.tentNumber")} *</label>
                <input
                  {...tentForm.register("tent_number")}
                  placeholder={t("locationDetails.tentNumberPlaceholder")}
                  className={inputCls}
                />
                {tentForm.formState.errors.tent_number && (
                  <p className={errorCls}>{t("common.required")}</p>
                )}
              </div>
              <div>
                <label className={labelCls}>{t("locationDetails.tentCluster")} *</label>
                <input
                  {...tentForm.register("cluster")}
                  placeholder={t("locationDetails.tentClusterPlaceholder")}
                  className={inputCls}
                />
                {tentForm.formState.errors.cluster && (
                  <p className={errorCls}>{t("common.required")}</p>
                )}
              </div>
              <button
                type="submit"
                className="w-full bg-[#987C3E] hover:bg-[#7a6330] text-white font-semibold py-3 rounded-xl transition-colors"
              >
                {t("common.next")}
              </button>
            </form>
          )}
        </div>
      </div>
    );
  }

  // ── STEP 3: Category grid ────────────────────────────────────
  if (step === "category") {
    return (
      <div className="step-enter py-8 px-4 max-w-2xl mx-auto">
        {ProgressBar}

        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
          <button
            onClick={() => setStep("details")}
            className="text-[#987C3E] text-sm mb-4 flex items-center gap-1 hover:underline"
          >
            ‹ {t("common.back")}
          </button>
          <h2 className="text-lg font-bold text-gray-800 mb-1">
            {t("categories.title")}
          </h2>
          <p className="text-gray-500 text-xs mb-5">{t("categories.subtitle")}</p>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            {filteredCategories.map((cat) => (
              <button
                key={cat.id}
                onClick={() => pickCategory(cat)}
                className="group flex flex-col items-center gap-2 p-4 bg-gray-50 rounded-xl border-2 border-transparent
                  hover:border-[#987C3E] hover:bg-[#f5f0e8] transition-all duration-150 text-center active:scale-95"
              >
                <span className="text-3xl group-hover:scale-110 transition-transform">
                  {CATEGORY_ICONS[cat.slug] ?? "📋"}
                </span>
                <span className="text-xs font-medium text-gray-700 leading-snug">
                  {name(cat)}
                </span>
              </button>
            ))}
          </div>
        </div>
      </div>
    );
  }

  // ── STEP 4: Pilgrim info + submit ────────────────────────────
  if (step === "info") {
    const inputCls =
      "w-full px-3 py-2.5 border border-gray-300 rounded-xl text-base focus:outline-none focus:border-[#987C3E] focus:ring-1 focus:ring-[#987C3E] bg-white transition";
    const inputErrCls =
      "w-full px-3 py-2.5 border border-red-400 rounded-xl text-base focus:outline-none focus:border-red-500 focus:ring-1 focus:ring-red-500 bg-white transition";
    const labelCls = "block text-sm font-medium text-gray-700 mb-1";

    const isOther = selectedCategory?.slug === "other";
    const isCaseCategory = CASE_DESC_SLUGS.has(selectedCategory?.slug ?? "");
    const notesLabelKey = isCaseCategory ? "pilgrimInfo.notesCaseLabel" : "pilgrimInfo.notesLabel";

    return (
      <div className="step-enter py-8 px-4 max-w-lg mx-auto">
        {ProgressBar}

        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
          <button
            onClick={() => setStep("category")}
            className="text-[#987C3E] text-sm mb-4 flex items-center gap-1 hover:underline"
          >
            ‹ {t("common.back")}
          </button>

          <h2 className="text-lg font-bold text-gray-800 mb-1">
            {t("pilgrimInfo.title")}
          </h2>
          <p className="text-gray-500 text-xs mb-5">{t("pilgrimInfo.subtitle")}</p>

          {/* Summary chip */}
          {selectedCategory && (
            <div className="mb-5 flex items-center gap-2 bg-[#f5f0e8] rounded-xl px-3 py-2 text-sm text-[#7a6330] font-medium">
              <span>{CATEGORY_ICONS[selectedCategory.slug] ?? "📋"}</span>
              <span>{name(selectedCategory)}</span>
            </div>
          )}

          <div className="space-y-4">
            {/* Pilgrim name — mandatory */}
            <div>
              <label className={labelCls}>
                {t("pilgrimInfo.name")}{" "}
                <span className="text-red-500">*</span>
              </label>
              <input
                value={pilgrimName}
                onChange={(e) => {
                  setPilgrimName(e.target.value);
                  if (pilgrimNameError) setPilgrimNameError("");
                }}
                placeholder={t("pilgrimInfo.namePlaceholder")}
                className={pilgrimNameError ? inputErrCls : inputCls}
                maxLength={200}
              />
              {pilgrimNameError && (
                <p className="text-red-500 text-xs mt-1">{pilgrimNameError}</p>
              )}
            </div>

            {/* Notes — dynamic label */}
            <div>
              <label className={labelCls}>
                {t(notesLabelKey)}{" "}
                {isOther ? (
                  <span className="text-red-500">*</span>
                ) : (
                  <span className="text-gray-400 font-normal">({t("common.optional")})</span>
                )}
              </label>
              <textarea
                value={notes}
                onChange={(e) => {
                  setNotes(e.target.value);
                  if (notesError) setNotesError("");
                }}
                placeholder={t("pilgrimInfo.notesPlaceholder")}
                rows={4}
                maxLength={2000}
                className={`${notesError ? inputErrCls : inputCls} resize-none`}
              />
              {notesError && (
                <p className="text-red-500 text-xs mt-1">{notesError}</p>
              )}
            </div>

            {/* Image upload / capture */}
            <div>
              <label className={labelCls}>{t("pilgrimInfo.photoLabel")}</label>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (!file) return;
                  setImageFile(file);
                  setImageError("");
                  const reader = new FileReader();
                  reader.onload = (ev) => setImagePreview(ev.target?.result as string);
                  reader.readAsDataURL(file);
                }}
              />
              {imagePreview ? (
                <div className="relative mt-1">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={imagePreview}
                    alt="preview"
                    className="w-full max-h-48 object-cover rounded-xl border border-gray-200"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      setImageFile(null);
                      setImagePreview("");
                      if (fileInputRef.current) fileInputRef.current.value = "";
                    }}
                    className="absolute top-2 end-2 bg-white/90 text-gray-600 hover:text-red-500 rounded-full w-6 h-6 flex items-center justify-center text-xs shadow"
                    aria-label="Remove image"
                  >
                    ✕
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="mt-1 w-full border-2 border-dashed border-gray-300 hover:border-[#987C3E] rounded-xl py-4 text-sm text-gray-500 hover:text-[#987C3E] transition-colors flex items-center justify-center gap-2"
                >
                  📷 {t("pilgrimInfo.photoButton")}
                </button>
              )}
              {imageError && (
                <p className="text-red-500 text-xs mt-1">{imageError}</p>
              )}
            </div>

            {serverError && (
              <div className="bg-red-50 border border-red-200 rounded-xl px-4 py-3 text-red-700 text-sm">
                {serverError}
              </div>
            )}

            <button
              onClick={submitInfo}
              disabled={isPending || imageUploading}
              className="w-full bg-[#987C3E] hover:bg-[#7a6330] disabled:opacity-60 text-white font-semibold py-3 rounded-xl transition-colors flex items-center justify-center gap-2"
            >
              {isPending || imageUploading ? (
                <>
                  <span className="w-4 h-4 border-2 border-white/50 border-t-white rounded-full animate-spin" />
                  {imageUploading ? t("pilgrimInfo.photoUploading") : t("common.loading")}
                </>
              ) : (
                t("common.submit")
              )}
            </button>
          </div>
        </div>
      </div>
    );
  }

  // ── STEP 5: Success ──────────────────────────────────────────
  return (
    <div className="step-enter py-8 px-4 max-w-md mx-auto text-center">
      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-8">
        <div className="text-6xl mb-4">✅</div>
        <h2 className="text-xl font-bold text-gray-800 mb-2">
          {t("submission.successTitle")}
        </h2>
        <p className="text-gray-500 text-sm mb-6">
          {t("submission.successSubtitle")}
        </p>

        <div className="bg-[#f5f0e8] border-2 border-[#987C3E] rounded-2xl p-5 mb-3">
          <p className="text-xs text-[#7a6330] mb-1 font-medium">
            {t("submission.referenceNumber")}
          </p>
          <p className="text-4xl font-bold tracking-widest text-[#987C3E] font-mono">
            {referenceNo}
          </p>
        </div>

        <p className="text-xs text-gray-400 mb-6">{t("submission.saveReference")}</p>

        <a
          href={`/${locale}/track`}
          className="inline-block w-full bg-[#987C3E] hover:bg-[#7a6330] text-white font-semibold py-3 rounded-xl transition-colors"
        >
          {t("submission.trackNow")}
        </a>

        <button
          onClick={() => {
            setStep("location");
            setSelectedLocation(null);
            setSelectedCategory(null);
            setLocationDetails({});
            setPilgrimName("");
            setNotes("");
            setReferenceNo("");
            setServerError("");
            makkahForm.reset();
            tentForm.reset();
          }}
          className="mt-3 w-full text-sm text-gray-500 hover:text-gray-700 py-2"
        >
          {locale === "ar"
            ? "تقديم شكوى جديدة"
            : locale === "id"
            ? "Ajukan Pengaduan Baru"
            : "Submit Another Complaint"}
        </button>
      </div>
    </div>
  );
}
