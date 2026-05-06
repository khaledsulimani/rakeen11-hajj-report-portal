"use client";

import { useState, useTransition } from "react";
import { useLocale, useTranslations } from "next-intl";
import Image from "next/image";
import { login } from "@/lib/actions/auth";

export default function LoginForm() {
  const t = useTranslations("auth");
  const locale = useLocale();
  const [name, setName] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [isPending, startTransition] = useTransition();

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    startTransition(async () => {
      const result = await login({ name, password }, locale);
      if (!result.success) {
        setError(result.error);
      }
    });
  }

  const inputCls =
    "w-full px-4 py-3 border border-gray-300 rounded-xl text-sm focus:outline-none focus:border-[#987C3E] focus:ring-1 focus:ring-[#987C3E] bg-white transition";

  return (
    <div className="w-full max-w-sm">
      {/* Logo */}
      <div className="text-center mb-8">
        <div className="inline-flex items-center justify-center mb-4">
          <div className="bg-white p-1.5 rounded-md">
            <Image
              src="/rakeen-11.jpeg"
              alt="Rakeen 11"
              width={160}
              height={56}
              className="h-14 w-auto object-contain"
              priority
            />
          </div>
        </div>
        <h1 className="text-xl font-bold text-gray-800">{t("loginTitle")}</h1>
        <p className="text-gray-500 text-sm mt-1">{t("loginSubtitle")}</p>
      </div>

      <form onSubmit={handleSubmit} className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6 space-y-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1.5">
            {t("email")}
          </label>
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder={t("emailPlaceholder")}
            required
            autoComplete="name"
            className={inputCls}
            dir="auto"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1.5">
            {t("password")}
          </label>
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder={t("passwordPlaceholder")}
            required
            autoComplete="current-password"
            className={inputCls}
            dir="ltr"
          />
        </div>

        {error && (
          <div className="bg-red-50 border border-red-200 rounded-xl px-4 py-3 text-red-700 text-sm text-center">
            {error}
          </div>
        )}

        <button
          type="submit"
          disabled={isPending}
          className="w-full bg-[#987C3E] hover:bg-[#7a6330] disabled:opacity-60 text-white font-semibold py-3 rounded-xl transition-colors flex items-center justify-center gap-2 mt-2"
        >
          {isPending ? (
            <span className="w-4 h-4 border-2 border-white/50 border-t-white rounded-full animate-spin" />
          ) : null}
          {t("loginButton")}
        </button>
      </form>
    </div>
  );
}

