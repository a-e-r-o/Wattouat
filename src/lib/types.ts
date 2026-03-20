export type VehicleType = "thermal" | "electric";
export type FuelType = "gasoline" | "diesel" | "electric";

export interface Vehicle {
  id: string;
  brand: string;
  model: string;
  year: number;
  type: VehicleType;
  fuel: FuelType;
  /** L/100km for thermal, kWh/100km for electric */
  consumption: number;
  /** km — manufacturer rated range */
  range: number;
  /** Base catalog price in € */
  price: number;
  /** Battery capacity in kWh (electric only) */
  batteryCapacity: number | null;
  /** 0-100 km/h time in seconds */
  zeroTo100: number | null;
  /** 1/4 mile (~400m) time in seconds */
  quarterMile: number | null;
}

export interface ComparisonParams {
  vehicleAId: string | null;
  vehicleBId: string | null;
  priceA: number;
  priceB: number;
  consumptionA: number;
  consumptionB: number;
  rangeA: number;
  rangeB: number;
  typeA: VehicleType;
  typeB: VehicleType;

  // Shared
  kmPerYear: number;
  projectionYears: number;

  // Fuel (thermal)
  fuelPrice: number; // €/L

  // Electric pricing
  homeChargingPercent: number; // 0–100
  homePeakPrice: number; // €/kWh
  homeOffPeakPrice: number; // €/kWh
  offPeakPercent: number; // 0–100 (% of home charging during off-peak)
  publicChargingPrice: number; // €/kWh
}

export interface ComparisonResult {
  costPer100kmA: number;
  costPer100kmB: number;
  annualCostA: number;
  annualCostB: number;
  totalCostA: number;
  totalCostB: number;
  /** Positive = B saves over A; negative = A saves over B */
  savingsAtProjection: number;
  /** Months until cheaper vehicle recoups purchase price diff. null if never. */
  breakEvenMonths: number | null;
  rangeA: number;
  rangeB: number;
}

export type Locale = "fr" | "en";

export interface SliderConfig {
  min: number;
  max: number;
  step: number;
  value: number;
  onChange: (v: number) => void;
  label: string;
  unit?: string;
  formatValue?: (v: number) => string;
}
