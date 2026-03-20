"use client";

import { useTranslation } from "@/i18n/I18nContext";
import { NeonSlider } from "./NeonSlider";
import type { ComparisonParams, VehicleType } from "@/lib/types";

interface ParameterSlidersProps {
  params: ComparisonParams;
  onChange: (patch: Partial<ComparisonParams>) => void;
}

export function ParameterSliders({ params, onChange }: ParameterSlidersProps) {
  const { t: translate } = useTranslation();

  const hasThermal = params.typeA === "thermal" || params.typeB === "thermal";
  const hasElectric = params.typeA === "electric" || params.typeB === "electric";

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
      {/* ── Vehicle A parameters ─────────────────── */}
      <VehicleSideSliders
        label={translate("vehicles.vehicleA")}
        type={params.typeA}
        price={params.priceA}
        consumption={params.consumptionA}
        onPriceChange={(v) => onChange({ priceA: v })}
        onConsumptionChange={(v) => onChange({ consumptionA: v })}
        variant="cyan"
      />

      {/* ── Shared parameters ────────────────────── */}
      <div className="neon-card p-5 flex flex-col gap-5">
        <h3 className="text-xs uppercase tracking-widest text-white/50 font-mono border-b border-white/10 pb-2">
          {translate("params.sharedParams")}
        </h3>

        <NeonSlider
          label={translate("params.kmPerYear")}
          value={params.kmPerYear}
          onChange={(v) => onChange({ kmPerYear: v })}
          min={5000}
          max={50000}
          step={1000}
          unit="km"
          formatValue={(v) => v.toLocaleString()}
        />

        <NeonSlider
          label={translate("params.projectionYears")}
          value={params.projectionYears}
          onChange={(v) => onChange({ projectionYears: v })}
          min={3}
          max={15}
          step={1}
          unit={translate("units.years")}
        />

        {hasThermal && (
          <>
            <h4 className="text-xs uppercase tracking-widest text-neon-orange/70 font-mono mt-2 border-b border-neon-orange/10 pb-1">
              ⛽ {translate("params.fuelParams")}
            </h4>
            <NeonSlider
              label={translate("params.fuelPrice")}
              value={params.fuelPrice}
              onChange={(v) => onChange({ fuelPrice: v })}
              min={1.2}
              max={3.0}
              step={0.01}
              unit={translate("units.euroPerL")}
              formatValue={(v) => v.toFixed(2)}
              variant="orange"
            />
          </>
        )}

        {hasElectric && (
          <>
            <h4 className="text-xs uppercase tracking-widest text-neon-cyan/70 font-mono mt-2 border-b border-neon-cyan/10 pb-1">
              ⚡ {translate("params.electricParams")}
            </h4>
            <NeonSlider
              label={translate("params.homeChargingPercent")}
              value={params.homeChargingPercent}
              onChange={(v) => onChange({ homeChargingPercent: v })}
              min={0}
              max={100}
              step={5}
              unit={translate("units.percent")}
            />
            <NeonSlider
              label={translate("params.offPeakPercent")}
              value={params.offPeakPercent}
              onChange={(v) => onChange({ offPeakPercent: v })}
              min={0}
              max={100}
              step={5}
              unit={translate("units.percent")}
            />
            <NeonSlider
              label={translate("params.homeOffPeakPrice")}
              value={params.homeOffPeakPrice}
              onChange={(v) => onChange({ homeOffPeakPrice: v })}
              min={0.1}
              max={0.5}
              step={0.01}
              unit={translate("units.euroPerKwh")}
              formatValue={(v) => v.toFixed(2)}
            />
            <NeonSlider
              label={translate("params.homePeakPrice")}
              value={params.homePeakPrice}
              onChange={(v) => onChange({ homePeakPrice: v })}
              min={0.1}
              max={0.6}
              step={0.01}
              unit={translate("units.euroPerKwh")}
              formatValue={(v) => v.toFixed(2)}
            />
            <NeonSlider
              label={translate("params.publicChargingPrice")}
              value={params.publicChargingPrice}
              onChange={(v) => onChange({ publicChargingPrice: v })}
              min={0.2}
              max={0.8}
              step={0.01}
              unit={translate("units.euroPerKwh")}
              formatValue={(v) => v.toFixed(2)}
            />
          </>
        )}
      </div>

      {/* ── Vehicle B parameters ─────────────────── */}
      <VehicleSideSliders
        label={translate("vehicles.vehicleB")}
        type={params.typeB}
        price={params.priceB}
        consumption={params.consumptionB}
        onPriceChange={(v) => onChange({ priceB: v })}
        onConsumptionChange={(v) => onChange({ consumptionB: v })}
        variant="orange"
      />
    </div>
  );
}

/* ── Per-vehicle slider panel ──────────────────────── */

function VehicleSideSliders({
  label,
  type,
  price,
  consumption,
  onPriceChange,
  onConsumptionChange,
  variant,
}: {
  label: string;
  type: VehicleType;
  price: number;
  consumption: number;
  onPriceChange: (v: number) => void;
  onConsumptionChange: (v: number) => void;
  variant: "cyan" | "orange";
}) {
  const { t } = useTranslation();
  const isThermal = type === "thermal";

  return (
    <div
      className={
        variant === "cyan" ? "neon-card p-5 flex flex-col gap-5" : "neon-card-orange p-5 flex flex-col gap-5"
      }
    >
      <h3 className="text-xs uppercase tracking-widest text-white/50 font-mono border-b border-white/10 pb-2">
        {label}
      </h3>

      <NeonSlider
        label={t("params.purchasePrice")}
        value={price}
        onChange={onPriceChange}
        min={5000}
        max={80000}
        step={500}
        unit={t("units.euro")}
        formatValue={(v) => v.toLocaleString()}
        variant={variant}
      />

      <NeonSlider
        label={t("params.consumption")}
        value={consumption}
        onChange={onConsumptionChange}
        min={isThermal ? 3 : 10}
        max={isThermal ? 15 : 25}
        step={0.1}
        unit={isThermal ? t("units.lPer100km") : t("units.kwhPer100km")}
        formatValue={(v) => v.toFixed(1)}
        variant={variant}
      />
    </div>
  );
}
