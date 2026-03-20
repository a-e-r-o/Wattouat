import type { ComparisonParams, ComparisonResult } from "./types";

/**
 * Compute the effective €/kWh for electric vehicles based on
 * home vs public charging split and peak/off-peak hours.
 */
export function getEffectiveElectricPrice(params: ComparisonParams): number {
  const homePrice =
    (params.offPeakPercent / 100) * params.homeOffPeakPrice +
    (1 - params.offPeakPercent / 100) * params.homePeakPrice;
  return (
    (params.homeChargingPercent / 100) * homePrice +
    (1 - params.homeChargingPercent / 100) * params.publicChargingPrice
  );
}

/**
 * Cost to drive 100 km for one vehicle side.
 */
export function getCostPer100km(
  type: "thermal" | "electric",
  consumption: number,
  params: ComparisonParams
): number {
  if (type === "thermal") {
    return consumption * params.fuelPrice;
  }
  return consumption * getEffectiveElectricPrice(params);
}

/**
 * Annual energy cost.
 */
export function getAnnualEnergyCost(
  type: "thermal" | "electric",
  consumption: number,
  params: ComparisonParams
): number {
  return getCostPer100km(type, consumption, params) * (params.kmPerYear / 100);
}

/**
 * Total cost (purchase + energy) over N years.
 */
export function getTotalCost(
  purchasePrice: number,
  type: "thermal" | "electric",
  consumption: number,
  params: ComparisonParams,
  years: number
): number {
  return purchasePrice + getAnnualEnergyCost(type, consumption, params) * years;
}

/**
 * Full comparison between vehicle A and vehicle B.
 *
 * Convention: positive `savingsAtProjection` means B is cheaper overall,
 * negative means A is cheaper.
 */
export function computeComparison(params: ComparisonParams): ComparisonResult {
  const costPer100kmA = getCostPer100km(
    params.typeA,
    params.consumptionA,
    params
  );
  const costPer100kmB = getCostPer100km(
    params.typeB,
    params.consumptionB,
    params
  );

  const annualCostA = getAnnualEnergyCost(
    params.typeA,
    params.consumptionA,
    params
  );
  const annualCostB = getAnnualEnergyCost(
    params.typeB,
    params.consumptionB,
    params
  );

  const totalCostA = getTotalCost(
    params.priceA,
    params.typeA,
    params.consumptionA,
    params,
    params.projectionYears
  );
  const totalCostB = getTotalCost(
    params.priceB,
    params.typeB,
    params.consumptionB,
    params,
    params.projectionYears
  );

  // Savings: positive means A is cheaper overall (total cost of A < total cost of B)
  const savingsAtProjection = totalCostB - totalCostA;

  // Break-even: which vehicle is more expensive to buy but cheaper to run?
  const purchaseDiff = params.priceA - params.priceB; // positive if A costs more
  const annualSaving = annualCostB - annualCostA; // positive if A is cheaper to run

  let breakEvenMonths: number | null = null;

  if (purchaseDiff > 0 && annualSaving > 0) {
    // A costs more upfront but is cheaper to run
    breakEvenMonths = (purchaseDiff / annualSaving) * 12;
  } else if (purchaseDiff < 0 && annualSaving < 0) {
    // B costs more upfront but is cheaper to run
    breakEvenMonths = (Math.abs(purchaseDiff) / Math.abs(annualSaving)) * 12;
  } else if (
    (purchaseDiff <= 0 && annualSaving >= 0) ||
    (purchaseDiff >= 0 && annualSaving <= 0 && purchaseDiff === 0)
  ) {
    // Already cheaper or equal in every way
    breakEvenMonths = 0;
  }
  // else: more expensive AND more costly to run → null (never)

  return {
    costPer100kmA,
    costPer100kmB,
    annualCostA,
    annualCostB,
    totalCostA,
    totalCostB,
    savingsAtProjection,
    breakEvenMonths,
    rangeA: params.rangeA,
    rangeB: params.rangeB,
  };
}

/**
 * Generate data points for a cost projection graph (year by year).
 */
export function getCostProjection(
  params: ComparisonParams,
  maxYears: number = 15
): { year: number; costA: number; costB: number }[] {
  const points: { year: number; costA: number; costB: number }[] = [];
  for (let y = 0; y <= maxYears; y++) {
    points.push({
      year: y,
      costA: getTotalCost(
        params.priceA,
        params.typeA,
        params.consumptionA,
        params,
        y
      ),
      costB: getTotalCost(
        params.priceB,
        params.typeB,
        params.consumptionB,
        params,
        y
      ),
    });
  }
  return points;
}
