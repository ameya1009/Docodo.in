"use client";

import React, { useState, useMemo } from "react";
import Link from "next/link";
import { calculateClinicRevenueLeak } from "@/lib/tools/roi-calculator";
import { ArrowRight, Calculator, PhoneMissed, CalendarX2, TrendingUp, ShieldCheck } from "lucide-react";

export default function RoiCalculatorClient() {
  const [dailyAppointments, setDailyAppointments] = useState<number>(20);
  const [avgFee, setAvgFee] = useState<number>(600);
  const [missedCallsPerDay, setMissedCallsPerDay] = useState<number>(4);
  const [noShowRatePercent, setNoShowRatePercent] = useState<number>(15);
  const [planCost, setPlanCost] = useState<number>(1499);

  const result = useMemo(
    () =>
      calculateClinicRevenueLeak({
        dailyAppointments,
        averageConsultationFeeInr: avgFee,
        missedCallsPerDay,
        noShowRatePercent,
        workingDaysPerMonth: 26,
        docodoMonthlyCostInr: planCost,
      }),
    [dailyAppointments, avgFee, missedCallsPerDay, noShowRatePercent, planCost]
  );

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
      {/* Left: Interactive Inputs */}
      <div className="lg:col-span-6 rounded-3xl bg-[var(--bg-surface)] border border-[var(--border-default)] p-6 sm:p-8 space-y-6">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-2xl bg-[var(--lime-ghost)] border border-[var(--lime)]/30 text-[var(--lime)] flex items-center justify-center">
            <Calculator size={22} />
          </div>
          <div>
            <h2 className="text-lg font-bold text-white">Your Clinic OPD Metrics</h2>
            <p className="text-xs text-[var(--text-secondary)]">Adjust sliders to match your daily practice</p>
          </div>
        </div>

        <div className="space-y-5">
          <div>
            <div className="flex justify-between text-xs font-semibold mb-2">
              <span className="text-[var(--text-secondary)]">Daily OPD Appointments</span>
              <span className="font-mono text-white">{dailyAppointments} patients/day</span>
            </div>
            <input
              type="range"
              min={5}
              max={100}
              value={dailyAppointments}
              onChange={(e) => setDailyAppointments(Number(e.target.value))}
              className="w-full accent-[#C8F135]"
            />
          </div>

          <div>
            <div className="flex justify-between text-xs font-semibold mb-2">
              <span className="text-[var(--text-secondary)]">Average Consultation / Procedure Fee</span>
              <span className="font-mono text-white">₹{avgFee.toLocaleString("en-IN")}</span>
            </div>
            <input
              type="range"
              min={200}
              max={5000}
              step={50}
              value={avgFee}
              onChange={(e) => setAvgFee(Number(e.target.value))}
              className="w-full accent-[#C8F135]"
            />
          </div>

          <div>
            <div className="flex justify-between text-xs font-semibold mb-2">
              <span className="text-[var(--text-secondary)]">Missed Calls / Unanswered WhatsApps per Day</span>
              <span className="font-mono text-amber-400">{missedCallsPerDay} calls/day</span>
            </div>
            <input
              type="range"
              min={0}
              max={25}
              value={missedCallsPerDay}
              onChange={(e) => setMissedCallsPerDay(Number(e.target.value))}
              className="w-full accent-[#C8F135]"
            />
          </div>

          <div>
            <div className="flex justify-between text-xs font-semibold mb-2">
              <span className="text-[var(--text-secondary)]">Patient No-Show Rate</span>
              <span className="font-mono text-rose-400">{noShowRatePercent}%</span>
            </div>
            <input
              type="range"
              min={0}
              max={40}
              value={noShowRatePercent}
              onChange={(e) => setNoShowRatePercent(Number(e.target.value))}
              className="w-full accent-[#C8F135]"
            />
          </div>

          <div className="pt-2 border-t border-[var(--border-subtle)]">
            <span className="block text-xs font-semibold text-[var(--text-secondary)] mb-2">
              Compare Against Docodo Plan
            </span>
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setPlanCost(1499)}
                className={`py-2.5 px-3 rounded-xl text-xs font-bold border transition-all ${
                  planCost === 1499
                    ? "bg-[var(--lime)] text-black border-[var(--lime)]"
                    : "bg-[var(--bg-elevated)] text-white border-[var(--border-subtle)]"
                }`}
              >
                Starter (₹1,499/mo)
              </button>
              <button
                type="button"
                onClick={() => setPlanCost(3499)}
                className={`py-2.5 px-3 rounded-xl text-xs font-bold border transition-all ${
                  planCost === 3499
                    ? "bg-[var(--lime)] text-black border-[var(--lime)]"
                    : "bg-[var(--bg-elevated)] text-white border-[var(--border-subtle)]"
                }`}
              >
                Growth (₹3,499/mo)
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Right: Results */}
      <div className="lg:col-span-6 space-y-5">
        <div className="rounded-3xl bg-gradient-to-br from-rose-950/50 via-[var(--bg-surface)] to-[var(--bg-surface)] border border-rose-500/30 p-6 sm:p-8 space-y-4">
          <span className="text-[11px] font-mono font-bold uppercase tracking-widest text-rose-400">
            Estimated Monthly Revenue Leak (26 OPD Days)
          </span>
          <div className="text-4xl sm:text-5xl font-display font-black text-white">
            ₹{result.totalMonthlyRevenueLeakInr.toLocaleString("en-IN")}
            <span className="text-base font-normal text-[var(--text-secondary)]"> / month</span>
          </div>
          <p className="text-xs text-[var(--text-secondary)]">
            That&apos;s <strong className="text-rose-300">₹{result.totalAnnualRevenueLeakInr.toLocaleString("en-IN")}</strong> lost every year to unanswered calls and unconfirmed slots.
          </p>

          <div className="grid grid-cols-2 gap-3 pt-2">
            <div className="p-3.5 rounded-2xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)]">
              <div className="flex items-center gap-1.5 text-[11px] text-amber-400 font-semibold mb-1">
                <PhoneMissed size={14} /> Missed-Call Loss
              </div>
              <div className="text-lg font-mono font-bold text-white">
                ₹{result.monthlyMissedCallLossInr.toLocaleString("en-IN")}
              </div>
            </div>
            <div className="p-3.5 rounded-2xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)]">
              <div className="flex items-center gap-1.5 text-[11px] text-rose-400 font-semibold mb-1">
                <CalendarX2 size={14} /> No-Show Loss
              </div>
              <div className="text-lg font-mono font-bold text-white">
                ₹{result.monthlyNoShowLossInr.toLocaleString("en-IN")}
              </div>
            </div>
          </div>
        </div>

        <div className="rounded-3xl bg-[var(--bg-surface)] border border-[var(--lime)]/40 p-6 sm:p-8 space-y-4">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-mono font-bold uppercase tracking-widest text-[var(--lime)] flex items-center gap-1.5">
              <TrendingUp size={14} /> Recoverable With Docodo (65% Conservative)
            </span>
            <span className="px-2.5 py-1 rounded-full bg-[var(--lime-ghost)] text-[var(--lime)] text-xs font-mono font-bold">
              {result.roiMultiple}x ROI
            </span>
          </div>

          <div className="text-3xl font-display font-black text-[var(--lime)]">
            +₹{result.netMonthlyGainInr.toLocaleString("en-IN")} net / month
          </div>
          <p className="text-xs text-[var(--text-secondary)]">
            Estimated ₹{result.estimatedRecoverableMonthlyInr.toLocaleString("en-IN")} recovered monthly via 24/7 WhatsApp booking &amp; automated 24h reminders, minus ₹{result.docodoMonthlyCostInr.toLocaleString("en-IN")} subscription.
          </p>

          <div className="flex flex-col sm:flex-row gap-3 pt-2">
            <Link
              href={`/checkout?plan=${planCost === 3499 ? "growth" : "starter"}`}
              className="flex-1 py-3.5 px-5 rounded-xl bg-[var(--lime)] text-black font-bold text-xs flex items-center justify-center gap-2 hover:brightness-110 transition-all"
            >
              Start Recovering Revenue <ArrowRight size={15} />
            </Link>
            <Link
              href="/demo"
              className="py-3.5 px-5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-default)] text-white font-semibold text-xs flex items-center justify-center gap-2 hover:border-white/30 transition-all"
            >
              <ShieldCheck size={15} className="text-emerald-400" /> Book Live Demo
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
