export interface ClinicRevenueLeakInput {
  dailyAppointments: number;
  averageConsultationFeeInr: number;
  missedCallsPerDay: number;
  noShowRatePercent: number;
  workingDaysPerMonth?: number;
  docodoMonthlyCostInr?: number;
}

export interface ClinicRevenueLeakResult {
  workingDaysPerMonth: number;
  monthlyMissedCallLossInr: number;
  monthlyNoShowLossInr: number;
  totalMonthlyRevenueLeakInr: number;
  totalAnnualRevenueLeakInr: number;
  estimatedRecoverableMonthlyInr: number;
  docodoMonthlyCostInr: number;
  netMonthlyGainInr: number;
  roiMultiple: number;
}

function sanitizeNonNegative(val: number, fallback = 0): number {
  if (typeof val !== "number" || !Number.isFinite(val)) return fallback;
  return Math.max(0, val);
}

export function calculateClinicRevenueLeak(
  input: ClinicRevenueLeakInput
): ClinicRevenueLeakResult {
  const dailyAppointments = sanitizeNonNegative(input.dailyAppointments);
  const avgFee = sanitizeNonNegative(input.averageConsultationFeeInr);
  const missedCalls = sanitizeNonNegative(input.missedCallsPerDay);
  const noShowRatePercent = Math.min(100, sanitizeNonNegative(input.noShowRatePercent));
  const workingDaysPerMonth =
    input.workingDaysPerMonth !== undefined && Number.isFinite(input.workingDaysPerMonth) && input.workingDaysPerMonth > 0
      ? Math.min(31, Math.round(input.workingDaysPerMonth))
      : 26;
  const docodoMonthlyCostInr =
    input.docodoMonthlyCostInr !== undefined && Number.isFinite(input.docodoMonthlyCostInr) && input.docodoMonthlyCostInr >= 0
      ? input.docodoMonthlyCostInr
      : 1499;

  const monthlyMissedCallLossInr = Math.round(missedCalls * avgFee * workingDaysPerMonth);
  const monthlyNoShowLossInr = Math.round(
    dailyAppointments * (noShowRatePercent / 100) * avgFee * workingDaysPerMonth
  );
  const totalMonthlyRevenueLeakInr = monthlyMissedCallLossInr + monthlyNoShowLossInr;
  const totalAnnualRevenueLeakInr = totalMonthlyRevenueLeakInr * 12;

  // Conservative 65% recovery via 24/7 WhatsApp booking + automated 24h pre-visit reminders
  const estimatedRecoverableMonthlyInr = Math.round(totalMonthlyRevenueLeakInr * 0.65);
  const netMonthlyGainInr = estimatedRecoverableMonthlyInr - docodoMonthlyCostInr;
  const roiMultiple =
    docodoMonthlyCostInr > 0
      ? Math.round((estimatedRecoverableMonthlyInr / docodoMonthlyCostInr) * 10) / 10
      : 0;

  return {
    workingDaysPerMonth,
    monthlyMissedCallLossInr,
    monthlyNoShowLossInr,
    totalMonthlyRevenueLeakInr,
    totalAnnualRevenueLeakInr,
    estimatedRecoverableMonthlyInr,
    docodoMonthlyCostInr,
    netMonthlyGainInr,
    roiMultiple,
  };
}
