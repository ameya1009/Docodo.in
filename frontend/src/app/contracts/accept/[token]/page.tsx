"use client";

import React, { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { loadRazorpayScript } from "@/lib/razorpay";

interface ContractData {
  id: string;
  clinicName: string;
  doctorName: string;
  doctorEmail: string;
  doctorPhone: string;
  clinicAddress?: string | null;
  city?: string | null;
  detectedProblems?: string | null;
  clinicProvides: string[];
  docodoProvides: string[];
  setupFeeInr: number;
  monthlyPlanId: string;
  monthlyFeeInr: number;
  acceptanceToken: string;
  status: string;
  acceptedAt?: string | null;
}

export default function ContractAcceptPage() {
  const params = useParams<{ token: string }>();
  const token = params?.token || "";

  const [contract, setContract] = useState<ContractData | null>(null);
  const [contractHtml, setContractHtml] = useState<string>("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [processing, setProcessing] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  useEffect(() => {
    if (!token) return;
    fetch(`/api/contracts/accept?token=${encodeURIComponent(token)}`)
      .then(async (res) => {
        if (!res.ok) {
          const data = await res.json().catch(() => ({}));
          throw new Error(data.error || "Contract not found");
        }
        return res.json();
      })
      .then((data) => {
        setContract(data.contract);
        setContractHtml(data.contractHtml || "");
      })
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, [token]);

  const handlePrintContract = () => {
    const win = window.open("", "_blank");
    if (win && contractHtml) {
      win.document.write(contractHtml);
      win.document.close();
      win.print();
    }
  };

  const handleAcceptAndPay = async () => {
    if (!contract) return;
    setProcessing(true);
    setError(null);
    setStatusMessage("Recording agreement acceptance...");

    try {
      const acceptRes = await fetch("/api/contracts/accept", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token: contract.acceptanceToken }),
      });

      const acceptData = await acceptRes.json();
      if (!acceptRes.ok || !acceptData.success) {
        throw new Error(acceptData.error || "Could not accept contract");
      }

      setContract(acceptData.contract);
      setStatusMessage("Agreement accepted! Preparing split Setup + Maintenance checkout...");

      const loaded = await loadRazorpayScript();
      if (!loaded) {
        setStatusMessage(
          "Agreement accepted. Razorpay checkout script unavailable in this environment — you can complete setup & maintenance payment from your email link."
        );
        return;
      }

      // 1. Create One-Time Setup Fee Order
      const orderRes = await fetch("/api/create-order", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(acceptData.splitBilling.setupOrderPayload),
      });
      const orderData = await orderRes.json();
      if (!orderRes.ok) {
        throw new Error(orderData.error || "Failed to initiate Setup Fee order");
      }

      // 2. Open Razorpay Setup Checkout, then trigger Monthly Maintenance Subscription
      const rzp = new (window as any).Razorpay({
        key: orderData.key_id,
        amount: orderData.amount,
        currency: orderData.currency,
        name: "Docodo.in",
        description: `One-Time Setup Fee — ${contract.clinicName}`,
        order_id: orderData.order_id,
        prefill: {
          name: contract.doctorName,
          email: contract.doctorEmail,
          contact: contract.doctorPhone,
        },
        handler: async () => {
          setStatusMessage("Setup fee paid! Activating Monthly Maintenance subscription...");
          const subRes = await fetch("/api/create-subscription", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(acceptData.splitBilling.maintenanceSubscriptionPayload),
          });
          const subData = await subRes.json();
          if (subRes.ok && subData.subscription_id) {
            const subRzp = new (window as any).Razorpay({
              key: subData.key_id,
              subscription_id: subData.subscription_id,
              name: "Docodo.in",
              description: `Monthly Maintenance (${contract.monthlyPlanId.toUpperCase()}) — ₹${contract.monthlyFeeInr}/mo`,
              prefill: {
                name: contract.doctorName,
                email: contract.doctorEmail,
                contact: contract.doctorPhone,
              },
              handler: () => {
                setStatusMessage(
                  "Setup & Monthly Maintenance activated! Your clinic booking page & QR kit are being provisioned and emailed to you."
                );
              },
            });
            subRzp.open();
          } else {
            setStatusMessage(
              "Setup fee paid! Maintenance subscription link will be shared via WhatsApp & Email."
            );
          }
        },
      });
      rzp.open();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to process acceptance");
    } finally {
      setProcessing(false);
    }
  };

  if (loading) {
    return (
      <main className="min-h-screen bg-slate-950 text-slate-100 flex items-center justify-center p-6">
        <p className="text-slate-400">Loading clinic service agreement...</p>
      </main>
    );
  }

  if (error && !contract) {
    return (
      <main className="min-h-screen bg-slate-950 text-slate-100 flex items-center justify-center p-6">
        <div className="max-w-md rounded-xl border border-red-800 bg-red-950/40 p-6 text-center">
          <h1 className="text-lg font-semibold text-red-300">Agreement Unavailable</h1>
          <p className="mt-2 text-sm text-slate-300">{error}</p>
        </div>
      </main>
    );
  }

  if (!contract) return null;

  return (
    <main className="min-h-screen bg-slate-950 text-slate-100 py-10 px-4">
      <div className="max-w-3xl mx-auto space-y-6">
        <div className="rounded-2xl border border-slate-800 bg-slate-900/80 p-6 shadow-xl">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-800 pb-4">
            <div>
              <p className="text-xs uppercase tracking-wider text-emerald-400 font-semibold">
                Docodo.in Service Agreement
              </p>
              <h1 className="text-2xl font-bold text-white mt-1">{contract.clinicName}</h1>
              <p className="text-sm text-slate-400">
                {contract.doctorName} · {contract.doctorPhone} · {contract.doctorEmail}
              </p>
            </div>
            <span className="rounded-full bg-emerald-500/15 border border-emerald-500/40 px-3 py-1 text-xs font-semibold text-emerald-300">
              Status: {contract.status}
            </span>
          </div>

          {contract.detectedProblems && (
            <div className="mt-4 rounded-xl bg-slate-800/60 p-4 text-sm text-slate-200">
              <strong className="text-white">Automation Scope:</strong> {contract.detectedProblems}
            </div>
          )}

          <div className="grid md:grid-cols-2 gap-4 mt-6">
            <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-4">
              <h2 className="text-sm font-semibold text-emerald-400 mb-2">
                1. What Your Clinic Provides
              </h2>
              <ul className="list-disc pl-5 space-y-1.5 text-sm text-slate-300">
                {(contract.clinicProvides || []).map((item, idx) => (
                  <li key={idx}>{item}</li>
                ))}
              </ul>
            </div>

            <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-4">
              <h2 className="text-sm font-semibold text-sky-400 mb-2">
                2. What Docodo.in Provides
              </h2>
              <ul className="list-disc pl-5 space-y-1.5 text-sm text-slate-300">
                {(contract.docodoProvides || []).map((item, idx) => (
                  <li key={idx}>{item}</li>
                ))}
              </ul>
            </div>
          </div>

          <div className="mt-6 rounded-xl border border-emerald-500/30 bg-emerald-950/20 p-5">
            <h2 className="text-base font-semibold text-white">
              3. Split Commercials (Setup &amp; Monthly Maintenance)
            </h2>
            <div className="mt-3 grid sm:grid-cols-2 gap-4 text-sm">
              <div className="rounded-lg bg-slate-900/80 p-3 border border-slate-800">
                <p className="text-slate-400 text-xs uppercase">One-Time Setup Fee</p>
                <p className="text-xl font-bold text-white mt-1">
                  ₹{contract.setupFeeInr.toLocaleString("en-IN")}
                </p>
                <p className="text-xs text-slate-400 mt-1">
                  Booking page, catalog, WhatsApp AI setup, QR standee &amp; 30-day Growth access
                </p>
              </div>
              <div className="rounded-lg bg-slate-900/80 p-3 border border-slate-800">
                <p className="text-slate-400 text-xs uppercase">
                  Monthly Maintenance ({contract.monthlyPlanId})
                </p>
                <p className="text-xl font-bold text-emerald-400 mt-1">
                  ₹{contract.monthlyFeeInr.toLocaleString("en-IN")}/mo
                </p>
                <p className="text-xs text-slate-400 mt-1">
                  Ongoing hosting, reminders, AI receptionist &amp; priority support (0% booking commission)
                </p>
              </div>
            </div>
          </div>

          {statusMessage && (
            <div className="mt-4 rounded-xl border border-emerald-700 bg-emerald-950/40 p-3 text-sm text-emerald-200">
              {statusMessage}
            </div>
          )}

          {error && (
            <div className="mt-4 rounded-xl border border-red-700 bg-red-950/40 p-3 text-sm text-red-200">
              {error}
            </div>
          )}

          <div className="mt-6 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={handleAcceptAndPay}
              disabled={processing}
              className="rounded-xl bg-emerald-500 hover:bg-emerald-400 disabled:opacity-60 text-slate-950 font-semibold px-6 py-3 text-sm transition"
            >
              {processing ? "Processing..." : "Accept & Proceed to Payment"}
            </button>
            <button
              type="button"
              onClick={handlePrintContract}
              className="rounded-xl border border-slate-700 hover:bg-slate-800 text-slate-200 font-medium px-5 py-3 text-sm transition"
            >
              Download / Print Agreement PDF
            </button>
          </div>
        </div>
      </div>
    </main>
  );
}
