"use client";

import { useTranslation } from "@/i18n/I18nContext";
import { computeComparison } from "@/lib/calculations";
import type { ComparisonParams } from "@/lib/types";

interface ComparisonResultsProps {
  params: ComparisonParams;
  nameA: string;
  nameB: string;
}

export function ComparisonResults({
  params,
  nameA,
  nameB,
}: ComparisonResultsProps) {
  const { t } = useTranslation();
  const r = computeComparison(params);

  const fmt = (n: number) =>
    Math.round(n).toLocaleString(undefined, { maximumFractionDigits: 0 });
  const fmt2 = (n: number) => n.toFixed(2);

  // Determine which side is cheaper overall
  const aIsOverallCheaper = r.totalCostA < r.totalCostB;
  const cheaperName = aIsOverallCheaper ? nameA : nameB;
  const expensiveName = aIsOverallCheaper ? nameB : nameA;
  const savings = Math.abs(r.savingsAtProjection);

  return (
    <div className="space-y-6">
      <h2 className="font-[family-name:var(--font-display)] text-xl uppercase tracking-widest neon-text-cyan text-center">
        {t("results.title")}
      </h2>

      {/* ── Stat cards ────────────────────────────── */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          title={t("results.costPer100km")}
          valueA={`${fmt2(r.costPer100kmA)} €`}
          valueB={`${fmt2(r.costPer100kmB)} €`}
          nameA={nameA}
          nameB={nameB}
          highlightA={r.costPer100kmA < r.costPer100kmB}
        />
        <StatCard
          title={t("results.annualCost")}
          valueA={`${fmt(r.annualCostA)} €`}
          valueB={`${fmt(r.annualCostB)} €`}
          nameA={nameA}
          nameB={nameB}
          highlightA={r.annualCostA < r.annualCostB}
        />
        <StatCard
          title={t("results.range")}
          valueA={`${fmt(r.rangeA)} km`}
          valueB={`${fmt(r.rangeB)} km`}
          nameA={nameA}
          nameB={nameB}
          highlightA={r.rangeA > r.rangeB}
        />
        <StatCard
          title={t("results.totalCost", {
            years: params.projectionYears,
          })}
          valueA={`${fmt(r.totalCostA)} €`}
          valueB={`${fmt(r.totalCostB)} €`}
          nameA={nameA}
          nameB={nameB}
          highlightA={aIsOverallCheaper}
        />
      </div>

      {/* ── Big result: savings ────────────────────── */}
      <div className="neon-card p-6 text-center space-y-3">
        <div className="font-[family-name:var(--font-display)] text-3xl sm:text-4xl neon-pulse">
          <span className={aIsOverallCheaper ? "neon-text-cyan" : "neon-text-orange"}>
            {fmt(savings)} €
          </span>
        </div>
        <p className="text-white/60 text-sm">
          {savings > 0
            ? t("results.savingsPositive", {
                name: cheaperName,
                amount: fmt(savings),
                other: expensiveName,
              })
            : t("results.savingsNegative", {
                name: expensiveName,
                amount: fmt(savings),
                other: cheaperName,
              })}
        </p>
        <p className="text-xs text-white/40">
          {t("results.savingsAt", { years: params.projectionYears })}
        </p>
      </div>

      {/* ── Break-even ────────────────────────────── */}
      <div className="neon-card p-6 text-center space-y-2">
        <h3 className="text-xs uppercase tracking-widest text-white/50 font-mono">
          {t("results.breakEven")}
        </h3>
        <BreakEvenDisplay
          months={r.breakEvenMonths}
          nameA={nameA}
          nameB={nameB}
          aIsOverallCheaper={aIsOverallCheaper}
        />
      </div>

      {/* ── Cost progression bar ──────────────────── */}
      <CostBar
        costA={r.totalCostA}
        costB={r.totalCostB}
        nameA={nameA}
        nameB={nameB}
        years={params.projectionYears}
      />
    </div>
  );
}

/* ── Stat card ─────────────────────────────────────── */

function StatCard({
  title,
  valueA,
  valueB,
  nameA,
  nameB,
  highlightA,
}: {
  title: string;
  valueA: string;
  valueB: string;
  nameA: string;
  nameB: string;
  highlightA: boolean;
}) {
  return (
    <div className="neon-card p-4 space-y-3">
      <h4 className="text-xs uppercase tracking-widest text-white/50 font-mono text-center">
        {title}
      </h4>
      <div className="flex justify-between items-end gap-2">
        <div className="flex-1 text-center">
          <div className="text-[10px] text-white/40 truncate mb-1">{nameA}</div>
          <div
            className={`font-mono text-lg font-bold ${
              highlightA ? "neon-text-cyan" : "text-white/60"
            }`}
          >
            {valueA}
          </div>
        </div>
        <div className="text-white/15 text-xs font-mono">vs</div>
        <div className="flex-1 text-center">
          <div className="text-[10px] text-white/40 truncate mb-1">{nameB}</div>
          <div
            className={`font-mono text-lg font-bold ${
              !highlightA ? "neon-text-orange" : "text-white/60"
            }`}
          >
            {valueB}
          </div>
        </div>
      </div>
    </div>
  );
}

/* ── Break-even display ────────────────────────────── */

function BreakEvenDisplay({
  months,
  nameA,
  nameB,
  aIsOverallCheaper,
}: {
  months: number | null;
  nameA: string;
  nameB: string;
  aIsOverallCheaper: boolean;
}) {
  const { t } = useTranslation();

  if (months === null) {
    return (
      <p className="text-neon-pink text-sm font-mono">
        {t("results.neverBreakEven")}
      </p>
    );
  }

  if (months === 0) {
    return (
      <p className="neon-text-cyan text-sm font-mono">
        {t("results.alreadyCheaper")}
      </p>
    );
  }

  const years = Math.floor(months / 12);
  const remainingMonths = Math.round(months % 12);

  // Determine who has the break-even story
  // The more expensive to buy but cheaper to run side
  const winner = aIsOverallCheaper ? nameA : nameB;

  return (
    <div className="space-y-1">
      <div className="font-[family-name:var(--font-display)] text-2xl">
        <span className="neon-text-cyan">
          {t("results.breakEvenResult", {
            years,
            months: remainingMonths,
          })}
        </span>
      </div>
      <p className="text-white/40 text-xs">
        {t("results.breakEvenExplain", {
          name: winner,
          years,
          months: remainingMonths,
        })}
      </p>
    </div>
  );
}

/* ── Visual cost comparison bar ────────────────────── */

function CostBar({
  costA,
  costB,
  nameA,
  nameB,
  years,
}: {
  costA: number;
  costB: number;
  nameA: string;
  nameB: string;
  years: number;
}) {
  const { t } = useTranslation();
  const maxCost = Math.max(costA, costB);
  const pctA = maxCost > 0 ? (costA / maxCost) * 100 : 50;
  const pctB = maxCost > 0 ? (costB / maxCost) * 100 : 50;
  const fmt = (n: number) => Math.round(n).toLocaleString();

  return (
    <div className="neon-card p-5 space-y-4">
      <h4 className="text-xs uppercase tracking-widest text-white/50 font-mono text-center">
        {t("results.totalCost", { years })}
      </h4>

      {/* Bar A */}
      <div className="space-y-1">
        <div className="flex justify-between text-xs text-white/50">
          <span>{nameA}</span>
          <span className="font-mono neon-text-cyan">{fmt(costA)} €</span>
        </div>
        <div className="h-4 w-full bg-dark-surface rounded-full overflow-hidden">
          <div
            className="h-full rounded-full transition-all duration-700"
            style={{
              width: `${pctA}%`,
              background:
                "linear-gradient(90deg, rgba(0,240,255,0.6), rgba(0,240,255,0.3))",
              boxShadow: "0 0 10px rgba(0,240,255,0.4)",
            }}
          />
        </div>
      </div>

      {/* Bar B */}
      <div className="space-y-1">
        <div className="flex justify-between text-xs text-white/50">
          <span>{nameB}</span>
          <span className="font-mono neon-text-orange">{fmt(costB)} €</span>
        </div>
        <div className="h-4 w-full bg-dark-surface rounded-full overflow-hidden">
          <div
            className="h-full rounded-full transition-all duration-700"
            style={{
              width: `${pctB}%`,
              background:
                "linear-gradient(90deg, rgba(255,106,0,0.6), rgba(255,106,0,0.3))",
              boxShadow: "0 0 10px rgba(255,106,0,0.4)",
            }}
          />
        </div>
      </div>
    </div>
  );
}
