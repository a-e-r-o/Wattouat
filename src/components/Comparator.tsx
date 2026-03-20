"use client";

import { useState, useCallback, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { useTranslation } from "@/i18n/I18nContext";
import { getVehicleById } from "@/data/vehicles";
import { VehicleSelector } from "./VehicleSelector";
import { ParameterSliders } from "./ParameterSliders";
import { ComparisonResults } from "./ComparisonResults";
import { LanguageSwitcher } from "./LanguageSwitcher";
import type { ComparisonParams, Vehicle } from "@/lib/types";

/* ── Default parameters ───────────────────────────── */

const DEFAULTS: ComparisonParams = {
  vehicleAId: null,
  vehicleBId: null,
  priceA: 22000,
  priceB: 38000,
  consumptionA: 5.5,
  consumptionB: 14.5,
  rangeA: 800,
  rangeB: 510,
  typeA: "thermal",
  typeB: "electric",
  kmPerYear: 15000,
  projectionYears: 5,
  fuelPrice: 1.85,
  homeChargingPercent: 80,
  homePeakPrice: 0.27,
  homeOffPeakPrice: 0.15,
  offPeakPercent: 70,
  publicChargingPrice: 0.4,
};

/* ── URL param keys (short for compact URLs) ──────── */

const URL_KEYS: Record<string, keyof ComparisonParams> = {
  va: "vehicleAId",
  vb: "vehicleBId",
  pa: "priceA",
  pb: "priceB",
  ca: "consumptionA",
  cb: "consumptionB",
  km: "kmPerYear",
  py: "projectionYears",
  fp: "fuelPrice",
  hcp: "homeChargingPercent",
  hpp: "homePeakPrice",
  hop: "homeOffPeakPrice",
  opp: "offPeakPercent",
  pcp: "publicChargingPrice",
};

function parseParamsFromURL(
  searchParams: URLSearchParams
): Partial<ComparisonParams> {
  const parsed: Partial<ComparisonParams> = {};

  for (const [short, key] of Object.entries(URL_KEYS)) {
    const val = searchParams.get(short);
    if (val === null) continue;

    if (key === "vehicleAId" || key === "vehicleBId") {
      (parsed as Record<string, unknown>)[key] = val;
    } else {
      const num = Number(val);
      if (!isNaN(num)) {
        (parsed as Record<string, unknown>)[key] = num;
      }
    }
  }

  return parsed;
}

function buildShareURL(params: ComparisonParams, locale: string): string {
  const url = new URL(window.location.href.split("?")[0]);
  url.searchParams.set("lang", locale);

  for (const [short, key] of Object.entries(URL_KEYS)) {
    const value = params[key];
    if (value !== null && value !== undefined) {
      url.searchParams.set(short, String(value));
    }
  }
  return url.toString();
}

/* ── Comparator (inner, needs Suspense) ───────────── */

function ComparatorInner() {
  const { t, locale, setLocale } = useTranslation();
  const searchParams = useSearchParams();
  const [copyFeedback, setCopyFeedback] = useState(false);

  // Initialize state from URL or defaults
  const [params, setParams] = useState<ComparisonParams>(() => {
    const urlParams = parseParamsFromURL(searchParams);
    const merged = { ...DEFAULTS, ...urlParams };

    // If vehicles were passed via URL, load their types/ranges
    if (merged.vehicleAId) {
      const v = getVehicleById(merged.vehicleAId);
      if (v) {
        merged.typeA = v.type;
        if (!urlParams.priceA) merged.priceA = v.price;
        if (!urlParams.consumptionA) merged.consumptionA = v.consumption;
        merged.rangeA = v.range;
      }
    }
    if (merged.vehicleBId) {
      const v = getVehicleById(merged.vehicleBId);
      if (v) {
        merged.typeB = v.type;
        if (!urlParams.priceB) merged.priceB = v.price;
        if (!urlParams.consumptionB) merged.consumptionB = v.consumption;
        merged.rangeB = v.range;
      }
    }

    // Set locale from URL
    const langParam = searchParams.get("lang");
    if (langParam === "en" || langParam === "fr") {
      setLocale(langParam);
    }

    return merged;
  });

  const updateParams = useCallback(
    (patch: Partial<ComparisonParams>) => {
      setParams((prev) => ({ ...prev, ...patch }));
    },
    []
  );

  const handleVehicleA = useCallback(
    (v: Vehicle | null) => {
      if (v) {
        updateParams({
          vehicleAId: v.id,
          priceA: v.price,
          consumptionA: v.consumption,
          rangeA: v.range,
          typeA: v.type,
        });
      } else {
        updateParams({ vehicleAId: null });
      }
    },
    [updateParams]
  );

  const handleVehicleB = useCallback(
    (v: Vehicle | null) => {
      if (v) {
        updateParams({
          vehicleBId: v.id,
          priceB: v.price,
          consumptionB: v.consumption,
          rangeB: v.range,
          typeB: v.type,
        });
      } else {
        updateParams({ vehicleBId: null });
      }
    },
    [updateParams]
  );

  const handleShare = useCallback(async () => {
    const url = buildShareURL(params, locale);
    try {
      await navigator.clipboard.writeText(url);
      setCopyFeedback(true);
      setTimeout(() => setCopyFeedback(false), 2000);
    } catch {
      // Fallback: prompt
      prompt("Copy this link:", url);
    }
  }, [params, locale]);

  const nameA = params.vehicleAId
    ? (() => {
        const v = getVehicleById(params.vehicleAId);
        return v ? `${v.brand} ${v.model}` : t("vehicles.vehicleA");
      })()
    : t("vehicles.vehicleA");

  const nameB = params.vehicleBId
    ? (() => {
        const v = getVehicleById(params.vehicleBId);
        return v ? `${v.brand} ${v.model}` : t("vehicles.vehicleB");
      })()
    : t("vehicles.vehicleB");

  const bothSelected = params.vehicleAId && params.vehicleBId;

  return (
    <div className="relative z-10 min-h-screen">
      {/* ── Header ──────────────────────────────── */}
      <header className="flex items-center justify-between px-6 py-4 border-b border-white/5">
        <div>
          <h1 className="font-[family-name:var(--font-display)] text-2xl sm:text-3xl tracking-[0.3em] neon-text-cyan neon-flicker">
            {t("app.title")}
          </h1>
          <p className="text-xs text-white/40 mt-1 tracking-wide">
            {t("app.subtitle")}
          </p>
        </div>
        <div className="flex items-center gap-4">
          <Link
            href="/speedway"
            className="font-[family-name:var(--font-display)] text-sm px-4 py-2 rounded-lg bg-neon-orange/15 border border-neon-orange/50 text-neon-orange hover:bg-neon-orange/25 hover:border-neon-orange transition-all neon-glow-orange tracking-wider"
          >
            🏁 {t("nav.speedway")}
          </Link>
          <button
            onClick={handleShare}
            className="text-xs font-mono px-3 py-1.5 rounded border border-neon-cyan/30 text-neon-cyan hover:bg-neon-cyan/10 transition-all cursor-pointer"
          >
            {copyFeedback ? t("ui.linkCopied") : t("ui.share")}
          </button>
          <LanguageSwitcher />
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-8">
        {/* ── Vehicle selectors ─────────────────── */}
        <div className="grid grid-cols-1 md:grid-cols-[1fr_auto_1fr] gap-4 items-end">
          <VehicleSelector
            label={t("vehicles.vehicleA")}
            selectedId={params.vehicleAId}
            onSelect={handleVehicleA}
          />
          <div className="hidden md:flex items-center justify-center">
            <span className="font-[family-name:var(--font-display)] text-2xl tracking-widest neon-text-cyan neon-pulse mt-5">
              {t("vehicles.vs")}
            </span>
          </div>
          <VehicleSelector
            label={t("vehicles.vehicleB")}
            selectedId={params.vehicleBId}
            onSelect={handleVehicleB}
          />
        </div>

        {/* ── Parameter sliders ─────────────────── */}
        <ParameterSliders params={params} onChange={updateParams} />

        {/* ── Results ───────────────────────────── */}
        {bothSelected && (
          <ComparisonResults
            params={params}
            nameA={nameA}
            nameB={nameB}
          />
        )}

        {!bothSelected && (
          <div className="text-center py-16 text-white/30 font-mono text-sm">
            <div className="text-4xl mb-4">⚡ vs ⛽</div>
            <p>{t("app.description")}</p>
          </div>
        )}
      </main>
    </div>
  );
}

/* ── Exported wrapper with Suspense ───────────────── */

export function Comparator() {
  return (
    <Suspense
      fallback={
        <div className="relative z-10 min-h-screen flex items-center justify-center">
          <div className="neon-text-cyan font-[family-name:var(--font-display)] text-xl tracking-widest animate-pulse">
            WATTOUAT
          </div>
        </div>
      }
    >
      <ComparatorInner />
    </Suspense>
  );
}
