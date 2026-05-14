"use client";

import { useState, useTransition, useEffect } from "react";
import { useLocale, useTranslations } from "next-intl";
import { updateTicketStatus } from "@/lib/actions/manager";
import { getActionTeam } from "@/lib/team";
import { getHotelDisplayName } from "@/lib/schemas";
import type { TicketWithRelations, TicketHistoryWithManager, TicketStatus, MakkahDetails, TentDetails } from "@/lib/types";

interface TicketDetailPanelProps {
  ticket: TicketWithRelations | null;
  history: TicketHistoryWithManager[];
  isLoadingHistory: boolean;
  onClose: () => void;
  onUpdated: (ticket: TicketWithRelations) => void;
}

const STATUS_COLORS: Record<TicketStatus, string> = {
  open: "bg-yellow-100 text-yellow-800 border-yellow-200",
  in_progress: "bg-blue-100 text-blue-800 border-blue-200",
  resolved_pending_confirmation: "bg-green-100 text-green-800 border-green-200",
  closed: "bg-gray-100 text-gray-600 border-gray-200",
};

// Valid status transitions managers can make (cannot set 'closed')
const MANAGER_STATUSES: { value: TicketStatus; labelAr: string; labelEn: string; labelId: string }[] = [
  { value: "open", labelAr: "مفتوحة", labelEn: "Open", labelId: "Terbuka" },
  { value: "in_progress", labelAr: "قيد المعالجة", labelEn: "In Progress", labelId: "Sedang Diproses" },
  { value: "resolved_pending_confirmation", labelAr: "تم الحل — بانتظار التأكيد", labelEn: "Resolved (Pending Confirmation)", labelId: "Diselesaikan (Menunggu Konfirmasi)" },
];

export default function TicketDetailPanel({
  ticket,
  history,
  isLoadingHistory,
  onClose,
  onUpdated,
}: TicketDetailPanelProps) {
  const t = useTranslations();
  const locale = useLocale();

  const [newStatus, setNewStatus] = useState<"open" | "in_progress" | "resolved_pending_confirmation">("open");
  const [comment, setComment] = useState("");
  const [updateError, setUpdateError] = useState("");
  const [updateSuccess, setUpdateSuccess] = useState(false);
  const [isPending, startTransition] = useTransition();

  // Reset form when ticket changes
  useEffect(() => {
    if (ticket) {
      const safeStatus = ticket.status === "closed" ? "open" : ticket.status as "open" | "in_progress" | "resolved_pending_confirmation";
      setNewStatus(safeStatus);
      setComment("");
      setUpdateError("");
      setUpdateSuccess(false);
    }
  }, [ticket?.id]);

  function name(item: { name_ar: string; name_en: string; name_id: string }) {
    if (locale === "ar") return item.name_ar;
    if (locale === "id") return item.name_id;
    return item.name_en;
  }

  function renderLocationDetails() {
    if (!ticket) return null;
    if (ticket.location.slug === "makkah") {
      const d = ticket.location_details as MakkahDetails;
      return (
        <div className="space-y-1 text-sm text-gray-700">
          <div className="flex gap-2">
            <span className="text-gray-400 w-24 shrink-0">
              {locale === "ar" ? "المبنى" : locale === "id" ? "Gedung" : "Building"}
            </span>
            <span className="font-medium">{getHotelDisplayName(d.residence_name, locale)}</span>
          </div>
          <div className="flex gap-2">
            <span className="text-gray-400 w-24 shrink-0">
              {locale === "ar" ? "الدور" : locale === "id" ? "Lantai" : "Floor"}
            </span>
            <span className="font-medium">{d.floor}</span>
          </div>
          <div className="flex gap-2">
            <span className="text-gray-400 w-24 shrink-0">
              {locale === "ar" ? "المجموعة" : locale === "id" ? "Klaster" : "Cluster"}
            </span>
            <span className="font-medium">{d.cluster}</span>
          </div>
        </div>
      );
    } else {
      const d = ticket.location_details as TentDetails;
      return (
        <div className="space-y-1 text-sm text-gray-700">
          <div className="flex gap-2">
            <span className="text-gray-400 w-24 shrink-0">
              {locale === "ar" ? "رقم الخيمة" : locale === "id" ? "No. Tenda" : "Tent No."}
            </span>
            <span className="font-medium">{d.tent_number}</span>
          </div>
          <div className="flex gap-2">
            <span className="text-gray-400 w-24 shrink-0">
              {locale === "ar" ? "المجموعة" : locale === "id" ? "Klaster" : "Cluster"}
            </span>
            <span className="font-medium">{d.cluster}</span>
          </div>
        </div>
      );
    }
  }

  function handleUpdate() {
    if (!ticket) return;
    if (newStatus === ticket.status && !comment.trim()) return;

    setUpdateError("");
    setUpdateSuccess(false);

    startTransition(async () => {
      const result = await updateTicketStatus({
        ticket_id: ticket.id,
        status: newStatus,
        comment: comment.trim() || undefined,
      });

      if (result.success) {
        setUpdateSuccess(true);
        setComment("");
        const updated: TicketWithRelations = {
          ...ticket,
          status: newStatus,
          resolved_at:
            newStatus === "resolved_pending_confirmation"
              ? new Date().toISOString()
              : ticket.resolved_at,
        };
        onUpdated(updated);
      } else {
        setUpdateError(result.error);
      }
    });
  }

  const isOpen = !!ticket;

  // Action team
  const actionTeam = ticket
    ? getActionTeam(ticket.location.slug, ticket.category.slug)
    : [];

  const selectLabel =
    locale === "ar" ? "اختر الحالة الجديدة" : locale === "id" ? "Pilih status baru" : "Select new status";
  const commentLabel =
    locale === "ar" ? "تعليق (اختياري)" : locale === "id" ? "Komentar (opsional)" : "Comment (optional)";
  const updateBtn =
    locale === "ar" ? "تحديث الحالة" : locale === "id" ? "Perbarui Status" : "Update Status";
  const actionTeamLabel =
    locale === "ar" ? "فريق العمل المسؤول" : locale === "id" ? "Tim Tindakan" : "Action Team";
  const historyLabel =
    locale === "ar" ? "سجل التغييرات" : locale === "id" ? "Riwayat Perubahan" : "Change History";

  return (
    <>
      {/* Backdrop */}
      <div
        className={`fixed inset-0 bg-black/40 z-40 transition-opacity duration-300 ${isOpen ? "opacity-100" : "opacity-0 pointer-events-none"}`}
        onClick={onClose}
        aria-hidden="true"
      />

      {/* Panel */}
      <div
        className={`fixed inset-y-0 end-0 w-full sm:w-[500px] bg-white z-50 shadow-2xl flex flex-col
          transition-transform duration-300 ease-out
          ${isOpen ? "translate-x-0 rtl:-translate-x-0" : "translate-x-full rtl:-translate-x-full"}`}
        role="dialog"
        aria-modal="true"
      >
        {ticket && (
          <>
            {/* Header */}
            <div className="flex items-start justify-between px-5 py-4 bg-[#987C3E] text-white shrink-0">
              <div>
                <p className="text-xs opacity-70 mb-0.5">
                  {locale === "ar" ? "رقم الشكوى" : "Reference"}
                </p>
                <p className="text-2xl font-bold font-mono tracking-widest">
                  {ticket.reference_no}
                </p>
              </div>
              <button
                onClick={onClose}
                className="mt-1 p-1 hover:bg-white/20 rounded-lg transition-colors text-white/80 hover:text-white text-xl leading-none"
                aria-label="Close"
              >
                ✕
              </button>
            </div>

            {/* Scrollable body */}
            <div className="flex-1 overflow-y-auto divide-y divide-gray-100">
              {/* Status + meta */}
              <section className="px-5 py-4 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-gray-500">
                    {t("track.statusLabel")}
                  </span>
                  <span
                    className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold border ${STATUS_COLORS[ticket.status]}`}
                  >
                    {t(`status.${ticket.status}`)}
                  </span>
                </div>

                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-gray-500">
                    {t("track.locationLabel")}
                  </span>
                  <span className="text-sm text-gray-800">{name(ticket.location)}</span>
                </div>

                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-gray-500">
                    {t("track.categoryLabel")}
                  </span>
                  <span className="text-sm text-gray-800">{name(ticket.category)}</span>
                </div>

                {ticket.pilgrim_name && (
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-medium text-gray-500">
                      {locale === "ar" ? "اسم الحاج" : "Pilgrim"}
                    </span>
                    <span className="text-sm text-gray-800">{ticket.pilgrim_name}</span>
                  </div>
                )}

                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-gray-500">
                    {t("track.submittedLabel")}
                  </span>
                  <span className="text-sm text-gray-800">
                    {new Date(ticket.created_at).toLocaleString(locale, {
                      day: "numeric",
                      month: "short",
                      year: "numeric",
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                  </span>
                </div>
              </section>

              {/* Location details */}
              <section className="px-5 py-4">
                <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-3">
                  {t("locationDetails.title")}
                </p>
                {renderLocationDetails()}
              </section>

              {/* Notes */}
              {ticket.notes && (
                <section className="px-5 py-4">
                  <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">
                    {locale === "ar" ? "وصف المشكلة" : locale === "id" ? "Deskripsi" : "Description"}
                  </p>
                  <p className="text-sm text-gray-700 leading-relaxed whitespace-pre-wrap">
                    {ticket.notes}
                  </p>
                </section>
              )}

              {/* Attached image */}
              {ticket.image_url && (
                <section className="px-5 py-4">
                  <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-3">
                    {locale === "ar" ? "الصورة المرفقة" : locale === "id" ? "Foto Terlampir" : "Attached Photo"}
                  </p>
                  <a
                    href={ticket.image_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="block relative group rounded-xl overflow-hidden border border-[#987C3E]/30 hover:border-[#987C3E] transition-colors"
                    title={locale === "ar" ? "فتح الصورة كاملة" : locale === "id" ? "Buka foto penuh" : "Open full image"}
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={ticket.image_url}
                      alt={locale === "ar" ? "صورة مرفقة" : "Attached image"}
                      className="w-full max-h-64 object-cover"
                    />
                    <div className="absolute inset-0 bg-black/0 group-hover:bg-black/20 transition-colors flex items-center justify-center">
                      <span className="opacity-0 group-hover:opacity-100 transition-opacity bg-black/60 text-white text-xs px-3 py-1.5 rounded-full">
                        {locale === "ar" ? "عرض بالحجم الكامل ↗" : locale === "id" ? "Lihat penuh ↗" : "View full size ↗"}
                      </span>
                    </div>
                  </a>
                </section>
              )}

              {/* Action team */}
              {actionTeam.length > 0 && (
                <section className="px-5 py-4">
                  <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-3">
                    {actionTeamLabel}
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {actionTeam.map((member) => (
                      <div
                        key={member.id}
                        className="flex flex-col bg-[#f5f0e8] border border-[#987C3E]/30 rounded-xl px-3 py-2"
                      >
                        <span className="text-xs font-semibold text-[#7a6330]">
                          {locale === "ar" ? member.full_name_ar : member.full_name_en}
                        </span>
                        <span className="text-[11px] text-[#987C3E]/70 mt-0.5">
                          {locale === "ar" ? member.role_title_ar : member.role_title_en}
                        </span>
                      </div>
                    ))}
                  </div>
                </section>
              )}

              {/* Status update form (disabled if closed) */}
              {ticket.status !== "closed" && (
                <section className="px-5 py-4 space-y-3">
                  <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider">
                    {t("dashboard.updateStatus")}
                  </p>

                  <select
                    value={newStatus}
                    onChange={(e) => setNewStatus(e.target.value as "open" | "in_progress" | "resolved_pending_confirmation")}
                    className="w-full px-3 py-2.5 border border-gray-300 rounded-xl text-sm focus:outline-none focus:border-[#987C3E] focus:ring-1 focus:ring-[#987C3E] bg-white"
                  >
                    <option value="" disabled>
                      {selectLabel}
                    </option>
                    {MANAGER_STATUSES.map((s) => (
                      <option key={s.value} value={s.value}>
                        {locale === "ar" ? s.labelAr : locale === "id" ? s.labelId : s.labelEn}
                      </option>
                    ))}
                  </select>

                  <textarea
                    value={comment}
                    onChange={(e) => setComment(e.target.value)}
                    placeholder={t("dashboard.commentPlaceholder")}
                    rows={3}
                    maxLength={2000}
                    className="w-full px-3 py-2.5 border border-gray-300 rounded-xl text-sm focus:outline-none focus:border-[#987C3E] focus:ring-1 focus:ring-[#987C3E] resize-none bg-white"
                  />

                  {updateError && (
                    <p className="text-red-600 text-xs">{updateError}</p>
                  )}

                  {updateSuccess && (
                    <p className="text-green-600 text-xs font-medium">
                      {locale === "ar" ? "✓ تم تحديث الحالة" : locale === "id" ? "✓ Status diperbarui" : "✓ Status updated"}
                    </p>
                  )}

                  <button
                    onClick={handleUpdate}
                    disabled={isPending || newStatus === ticket.status && !comment.trim()}
                    className="w-full bg-[#987C3E] hover:bg-[#7a6330] disabled:opacity-50 text-white font-semibold py-2.5 rounded-xl transition-colors text-sm flex items-center justify-center gap-2"
                  >
                    {isPending && (
                      <span className="w-3.5 h-3.5 border-2 border-white/40 border-t-white rounded-full animate-spin" />
                    )}
                    {updateBtn}
                  </button>
                </section>
              )}

              {/* History */}
              <section className="px-5 py-4">
                <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-3">
                  {historyLabel}
                </p>

                {isLoadingHistory ? (
                  <div className="flex justify-center py-4">
                    <span className="w-5 h-5 border-2 border-[#987C3E]/30 border-t-[#987C3E] rounded-full animate-spin" />
                  </div>
                ) : history.length === 0 ? (
                  <p className="text-xs text-gray-400">—</p>
                ) : (
                  <div className="space-y-3">
                    {history.map((h) => (
                      <div key={h.id} className="flex gap-3">
                        <div className="mt-1.5 w-2 h-2 rounded-full bg-[#987C3E] shrink-0" />
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className="text-xs font-semibold text-gray-700">
                              {t(`status.${h.new_status}`)}
                            </span>
                            {h.actor_type === "manager" && h.manager && (
                              <span className="text-xs text-gray-400">
                                — {h.manager.full_name}
                              </span>
                            )}
                            {h.actor_type === "pilgrim" && (
                              <span className="text-xs text-gray-400">
                                — {locale === "ar" ? "الحاج" : locale === "id" ? "Jamaah" : "Pilgrim"}
                              </span>
                            )}
                          </div>
                          {h.comment && (
                            <p className="text-xs text-gray-500 mt-0.5 leading-relaxed">
                              {h.comment}
                            </p>
                          )}
                          <p className="text-[11px] text-gray-400 mt-0.5">
                            {new Date(h.changed_at).toLocaleString(locale, {
                              day: "numeric",
                              month: "short",
                              hour: "2-digit",
                              minute: "2-digit",
                            })}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </section>
            </div>
          </>
        )}
      </div>
    </>
  );
}
