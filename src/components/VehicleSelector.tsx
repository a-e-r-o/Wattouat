"use client";

import { useTranslation } from "@/i18n/I18nContext";
import { vehicles } from "@/data/vehicles";
import type { Vehicle } from "@/lib/types";

interface VehicleSelectorProps {
  label: string;
  selectedId: string | null;
  onSelect: (vehicle: Vehicle | null) => void;
  className?: string;
}

export function VehicleSelector({
  label,
  selectedId,
  onSelect,
  className = "",
}: VehicleSelectorProps) {
  const { t: translate } = useTranslation();

  const thermals = vehicles.filter((v) => v.type === "thermal");
  const electrics = vehicles.filter((v) => v.type === "electric");

  const handleChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const id = e.target.value;
    if (!id) {
      onSelect(null);
      return;
    }
    const vehicle = vehicles.find((v) => v.id === id) ?? null;
    onSelect(vehicle);
  };

  return (
    <div className={`flex flex-col gap-2 ${className}`}>
      <label className="text-xs uppercase tracking-widest text-white/50 font-mono">
        {label}
      </label>
      <select
        value={selectedId ?? ""}
        onChange={handleChange}
        className="w-full"
      >
        <option value="">{translate("vehicles.selectModel")}</option>
        <optgroup label={`⚡ ${translate("vehicles.electric")}`}>
          {electrics.map((v) => (
            <option key={v.id} value={v.id}>
              {v.brand} {v.model} ({v.year})
            </option>
          ))}
        </optgroup>
        <optgroup label={`⛽ ${translate("vehicles.thermal")}`}>
          {thermals.map((v) => (
            <option key={v.id} value={v.id}>
              {v.brand} {v.model} ({v.year})
            </option>
          ))}
        </optgroup>
      </select>
    </div>
  );
}
