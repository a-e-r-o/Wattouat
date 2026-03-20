"use client";

import { useTranslation } from "@/i18n/I18nContext";
import type { Locale } from "@/lib/types";

const LOCALES: { value: Locale; label: string }[] = [
  { value: "fr", label: "🇫🇷 FR" },
  { value: "en", label: "🇬🇧 EN" },
];

export function LanguageSwitcher() {
  const { locale, setLocale } = useTranslation();

  return (
    <select
      value={locale}
      onChange={(e) => setLocale(e.target.value as Locale)}
      className="font-mono text-sm px-2 py-1.5 rounded border border-neon-cyan/30 bg-dark-card text-neon-cyan hover:bg-neon-cyan/10 transition-all cursor-pointer appearance-none pr-6 focus:outline-none focus:ring-1 focus:ring-neon-cyan/50"
      style={{
        backgroundImage: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='12' viewBox='0 0 12 12'%3E%3Cpath fill='%2300f0ff' d='M2 4l4 4 4-4'/%3E%3C/svg%3E")`,
        backgroundRepeat: "no-repeat",
        backgroundPosition: "right 6px center",
      }}
    >
      {LOCALES.map((l) => (
        <option key={l.value} value={l.value} className="bg-dark-bg text-white">
          {l.label}
        </option>
      ))}
    </select>
  );
}
