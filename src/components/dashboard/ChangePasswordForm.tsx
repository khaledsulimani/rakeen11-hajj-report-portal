"use client";

import { useState, useTransition } from "react";
import { useLocale, useTranslations } from "next-intl";
import { changePassword } from "@/lib/actions/manager";

export default function ChangePasswordForm() {
  const t = useTranslations("auth");
  const locale = useLocale();
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);
  const [isPending, startTransition] = useTransition();

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setSuccess(false);

    if (newPassword !== confirmPassword) {
      setError(t("passwordMismatch"));
      return;
    }

    startTransition(async () => {
      const result = await changePassword({
        new_password: newPassword,
        confirm_password: confirmPassword,
      });

      if (result.success) {
        setSuccess(true);
        setNewPassword("");
        setConfirmPassword("");
      } else {
        setError(result.error);
      }
    });
  }

  const inputCls =
    "w-full px-4 py-3 border border-gray-300 rounded-xl text-sm focus:outline-none focus:border-[#987C3E] focus:ring-1 focus:ring-[#987C3E] bg-white transition";
  const labelCls = "block text-sm font-medium text-gray-700 mb-1.5";

  const backLabel =
    locale === "ar" ? "← العودة للوحة التحكم" : locale === "id" ? "← Kembali ke Dasbor" : "← Back to Dashboard";

  return (
    <div className="max-w-md">
      <h1 className="text-xl font-bold text-gray-800 mb-6">{t("changePassword")}</h1>

      <form onSubmit={handleSubmit} className="bg-white rounded-2xl border border-gray-200 p-6 space-y-4">
        <div>
          <label className={labelCls}>{t("newPassword")}</label>
          <input
            type="password"
            value={newPassword}
            onChange={(e) => {
              setNewPassword(e.target.value);
              setError("");
            }}
            required
            minLength={8}
            autoComplete="new-password"
            className={inputCls}
            dir="ltr"
          />
          <p className="text-xs text-gray-400 mt-1">{t("newPasswordMin")}</p>
        </div>

        <div>
          <label className={labelCls}>{t("confirmPassword")}</label>
          <input
            type="password"
            value={confirmPassword}
            onChange={(e) => {
              setConfirmPassword(e.target.value);
              setError("");
            }}
            required
            autoComplete="new-password"
            className={inputCls}
            dir="ltr"
          />
        </div>

        {error && (
          <div className="bg-red-50 border border-red-200 rounded-xl px-4 py-3 text-red-700 text-sm">
            {error}
          </div>
        )}

        {success && (
          <div className="bg-green-50 border border-green-200 rounded-xl px-4 py-3 text-green-700 text-sm font-medium">
            ✓ {t("passwordChanged")}
          </div>
        )}

        <button
          type="submit"
          disabled={isPending}
          className="w-full bg-[#987C3E] hover:bg-[#7a6330] disabled:opacity-60 text-white font-semibold py-3 rounded-xl transition-colors flex items-center justify-center gap-2"
        >
          {isPending && (
            <span className="w-4 h-4 border-2 border-white/50 border-t-white rounded-full animate-spin" />
          )}
          {t("changePassword")}
        </button>
      </form>

      <a
        href={`/${locale}/dashboard`}
        className="mt-4 inline-block text-sm text-[#987C3E] hover:underline"
      >
        {backLabel}
      </a>
    </div>
  );
}
