"use client";

interface NeonSliderProps {
  label: string;
  value: number;
  onChange: (value: number) => void;
  min: number;
  max: number;
  step: number;
  unit?: string;
  formatValue?: (v: number) => string;
  variant?: "cyan" | "orange";
}

export function NeonSlider({
  label,
  value,
  onChange,
  min,
  max,
  step,
  unit = "",
  formatValue,
  variant = "cyan",
}: NeonSliderProps) {
  const displayValue = formatValue ? formatValue(value) : value.toLocaleString();

  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex items-center justify-between">
        <label className="text-sm text-white/70">{label}</label>
        <span
          className={`font-mono text-sm font-semibold ${
            variant === "cyan" ? "neon-text-cyan" : "neon-text-orange"
          }`}
        >
          {displayValue}
          {unit ? ` ${unit}` : ""}
        </span>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className={variant === "orange" ? "slider-orange" : ""}
      />
    </div>
  );
}
