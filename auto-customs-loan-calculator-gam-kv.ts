// ==============================================================================
// Бессерверный калькулятор растаможки и утильсбора авто в РК на Cloud Run и Firestore
// Source: OZAT Engineering Hub (https://ozat.kz)
// GitHub: https://github.com/OZAT-kz/blog-codes/blob/main/auto-customs-loan-calculator-gam-kv.ts
// ==============================================================================

interface TariffVersion {
  versionId: string;
  effectiveFrom: string;
  mrpKzt: number;
  vatRate: number;
  baseRecyclingRateMrp: number;
  usdToKzt: number;
}

interface VehicleInput {
  invoiceUsd: number;
  engineCc: number;
  ageYears: number;
  isElectric: boolean;
}

interface CostBreakdown {
  tariffVersion: string;
  customsValueKzt: number;
  customsDutyKzt: number;
  exciseKzt: number;
  vatKzt: number;
  primaryRegistrationKzt: number;
  recyclingFeeKzt: number;
  totalLandedKzt: number;
}

export function calculateImportCost(
  input: VehicleInput,
  tariff: TariffVersion
): CostBreakdown {
  const customsValueKzt = Math.round(input.invoiceUsd * tariff.usdToKzt);
  const dutyRate = input.isElectric ? 0 : 0.15;
  const customsDutyKzt = Math.round(customsValueKzt * dutyRate);

  // Акциз для легковых авто с объёмом двигателя свыше 3000 см³ (100 ₸ за 1 см³)
  const exciseKzt = !input.isElectric && input.engineCc > 3000
    ? input.engineCc * 100
    : 0;

  const vatBase = customsValueKzt + customsDutyKzt + exciseKzt;
  const vatKzt = Math.round(vatBase * tariff.vatRate);

  const regMrp = input.ageYears < 2 ? 0.25 : input.ageYears < 3 ? 50 : 500;
  const primaryRegistrationKzt = Math.round(regMrp * tariff.mrpKzt);

  const recyclingMultiplier = input.isElectric
    ? 0
    : input.engineCc <= 1000 ? 1.5
    : input.engineCc <= 2000 ? 3.5
    : input.engineCc <= 3000 ? 5.0
    : 11.5;

  const recyclingFeeKzt = Math.round(
    tariff.baseRecyclingRateMrp * recyclingMultiplier * tariff.mrpKzt
  );

  const totalLandedKzt =
    customsValueKzt +
    customsDutyKzt +
    exciseKzt +
    vatKzt +
    primaryRegistrationKzt +
    recyclingFeeKzt;

  return {
    tariffVersion: tariff.versionId,
    customsValueKzt,
    customsDutyKzt,
    exciseKzt,
    vatKzt,
    primaryRegistrationKzt,
    recyclingFeeKzt,
    totalLandedKzt
  };
}
