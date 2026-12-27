"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  QrCode,
  Printer,
  Copy,
  Check,
  MessageSquare,
  ArrowRight,
  Sparkles,
  ShieldCheck,
  Smartphone,
} from "lucide-react";
import {
  buildClinicBookingUrl,
  buildClinicWhatsAppBookingLink,
  generateQrStandeeSvgDataUrl,
} from "@/lib/tools/qr-standee";

export function QrStandeeClient() {
  const [clinicName, setClinicName] = useState("Sharma Dental & Implant Clinic");
  const [doctorName, setDoctorName] = useState("Dr. Ananya Sharma, MDS");
  const [city, setCity] = useState("Pune");
  const [whatsappNumber, setWhatsappNumber] = useState("9876543210");
  const [qrTargetMode, setQrTargetMode] = useState<"whatsapp" | "docodo">("whatsapp");
  const [copiedType, setCopiedType] = useState<"booking" | "whatsapp" | null>(null);

  const bookingUrl = useMemo(() => buildClinicBookingUrl(clinicName), [clinicName]);
  const whatsappLink = useMemo(
    () => buildClinicWhatsAppBookingLink(whatsappNumber, clinicName),
    [whatsappNumber, clinicName]
  );

  const activeQrTarget =
    qrTargetMode === "whatsapp" && whatsappLink ? whatsappLink : bookingUrl;

  const qrDataUrl = useMemo(
    () => generateQrStandeeSvgDataUrl(activeQrTarget),
    [activeQrTarget]
  );

  const handleCopy = async (text: string, type: "booking" | "whatsapp") => {
    if (!text) return;
    try {
      await navigator.clipboard.writeText(text);
      setCopiedType(type);
      setTimeout(() => setCopiedType(null), 2000);
    } catch {
      // Fallback ignored in non-clipboard environments
    }
  };

  const handlePrint = () => {
    if (typeof window !== "undefined") {
      window.print();
    }
  };

  return (
    <div className="space-y-12">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left: Clinic Details Form (hidden on print) */}
        <div className="lg:col-span-5 p-6 md:p-8 rounded-3xl bg-[var(--bg-surface)] border border-[var(--border-default)] shadow-xl space-y-6 print:hidden">
          <div className="space-y-1">
            <h2 className="text-xl font-bold font-display text-white flex items-center gap-2">
              <QrCode size={20} className="text-[var(--lime)]" />
              <span>Customize Your Reception Standee</span>
            </h2>
            <p className="text-xs text-[var(--text-secondary)]">
              Enter your clinic details to generate a print-ready A5/A4 OPD QR standee and instant WhatsApp booking link.
            </p>
          </div>

          <div className="space-y-4">
            <div>
              <label htmlFor="clinic-name" className="block text-xs font-mono font-semibold text-[var(--text-secondary)] mb-1.5">
                Clinic / Hospital Name
              </label>
              <input
                id="clinic-name"
                type="text"
                maxLength={120}
                value={clinicName}
                onChange={(e) => setClinicName(e.target.value)}
                placeholder="e.g. Sharma Dental Clinic"
                className="w-full px-4 py-2.5 rounded-xl bg-[var(--bg-void)] border border-[var(--border-default)] text-white text-sm focus:outline-none focus:border-[var(--lime)]"
              />
            </div>

            <div>
              <label htmlFor="doctor-name" className="block text-xs font-mono font-semibold text-[var(--text-secondary)] mb-1.5">
                Doctor Name &amp; Qualification
              </label>
              <input
                id="doctor-name"
                type="text"
                maxLength={120}
                value={doctorName}
                onChange={(e) => setDoctorName(e.target.value)}
                placeholder="e.g. Dr. Rajesh Sharma, MBBS, MD"
                className="w-full px-4 py-2.5 rounded-xl bg-[var(--bg-void)] border border-[var(--border-default)] text-white text-sm focus:outline-none focus:border-[var(--lime)]"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="clinic-city" className="block text-xs font-mono font-semibold text-[var(--text-secondary)] mb-1.5">
                  City
                </label>
                <input
                  id="clinic-city"
                  type="text"
                  maxLength={80}
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  placeholder="e.g. Pune"
                  className="w-full px-4 py-2.5 rounded-xl bg-[var(--bg-void)] border border-[var(--border-default)] text-white text-sm focus:outline-none focus:border-[var(--lime)]"
                />
              </div>

              <div>
                <label htmlFor="whatsapp-number" className="block text-xs font-mono font-semibold text-[var(--text-secondary)] mb-1.5">
                  Clinic WhatsApp Number
                </label>
                <input
                  id="whatsapp-number"
                  type="tel"
                  maxLength={20}
                  value={whatsappNumber}
                  onChange={(e) => setWhatsappNumber(e.target.value)}
                  placeholder="e.g. 9876543210"
                  className="w-full px-4 py-2.5 rounded-xl bg-[var(--bg-void)] border border-[var(--border-default)] text-white text-sm focus:outline-none focus:border-[var(--lime)]"
                />
              </div>
            </div>

            {/* QR Target Toggle */}
            <div className="pt-2">
              <span className="block text-xs font-mono font-semibold text-[var(--text-secondary)] mb-2">
                QR Code Destination
              </span>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setQrTargetMode("whatsapp")}
                  className={`px-3 py-2 rounded-xl text-xs font-semibold border transition-all flex items-center justify-center gap-1.5 ${
                    qrTargetMode === "whatsapp"
                      ? "bg-[var(--lime-ghost)] border-[var(--lime)] text-[var(--lime)]"
                      : "bg-[var(--bg-void)] border-[var(--border-default)] text-[var(--text-secondary)] hover:text-white"
                  }`}
                >
                  <MessageSquare size={14} />
                  <span>WhatsApp OPD</span>
                </button>
                <button
                  type="button"
                  onClick={() => setQrTargetMode("docodo")}
                  className={`px-3 py-2 rounded-xl text-xs font-semibold border transition-all flex items-center justify-center gap-1.5 ${
                    qrTargetMode === "docodo"
                      ? "bg-[var(--lime-ghost)] border-[var(--lime)] text-[var(--lime)]"
                      : "bg-[var(--bg-void)] border-[var(--border-default)] text-[var(--text-secondary)] hover:text-white"
                  }`}
                >
                  <Smartphone size={14} />
                  <span>Docodo Booking Page</span>
                </button>
              </div>
              {qrTargetMode === "whatsapp" && !whatsappLink && (
                <p className="mt-1.5 text-[11px] text-amber-400">
                  Enter a valid 10-digit Indian mobile number to activate the WhatsApp QR link (showing Docodo page URL as fallback).
                </p>
              )}
              {qrTargetMode === "docodo" && (
                <p className="mt-1.5 text-[11px] text-amber-400">
                  Before printing, create and publish your clinic page at this URL — otherwise scanning the QR will show a 404. Use &ldquo;WhatsApp OPD&rdquo; mode to test immediately without an account.
                </p>
              )}
            </div>
          </div>

          {/* Generated Links & Actions */}
          <div className="pt-4 border-t border-[var(--border-subtle)] space-y-3">
            <div className="p-3 rounded-xl bg-[var(--bg-void)] border border-[var(--border-subtle)] space-y-1">
              <div className="text-[11px] font-mono text-[var(--text-secondary)]">Your Docodo Booking URL</div>
              <div className="text-xs font-mono text-[var(--lime)] break-all">{bookingUrl}</div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <button
                type="button"
                onClick={handlePrint}
                className="inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-[var(--lime)] text-black font-bold text-xs hover:brightness-110 transition-all"
              >
                <Printer size={15} />
                <span>Print Reception Standee</span>
              </button>

              <button
                type="button"
                onClick={() => handleCopy(bookingUrl, "booking")}
                className="inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-[var(--bg-elevated)] text-white font-bold text-xs border border-[var(--border-default)] hover:border-[var(--lime)] transition-all"
              >
                {copiedType === "booking" ? <Check size={15} className="text-emerald-400" /> : <Copy size={15} />}
                <span>{copiedType === "booking" ? "Copied Booking URL!" : "Copy Booking URL"}</span>
              </button>
            </div>

            {whatsappLink && (
              <button
                type="button"
                onClick={() => handleCopy(whatsappLink, "whatsapp")}
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-500/10 text-emerald-300 font-semibold text-xs border border-emerald-500/30 hover:bg-emerald-500/20 transition-all"
              >
                {copiedType === "whatsapp" ? <Check size={14} /> : <MessageSquare size={14} />}
                <span>
                  {copiedType === "whatsapp"
                    ? "Copied WhatsApp OPD Link!"
                    : "Copy Pre-Filled WhatsApp Booking Link"}
                </span>
              </button>
            )}
          </div>
        </div>

        {/* Right: Live Printable Reception Standee Preview */}
        <div className="lg:col-span-7 flex flex-col items-center">
          <div
            id="printable-qr-standee"
            className="w-full max-w-md rounded-3xl bg-white text-zinc-900 p-8 shadow-2xl border-4 border-zinc-900 text-center space-y-6 print:shadow-none print:border-2 print:mx-auto"
          >
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200 text-[11px] font-bold uppercase tracking-wider">
              <Sparkles size={12} />
              <span>Instant OPD Appointment</span>
            </div>

            <div className="space-y-1">
              <h3 className="text-2xl font-extrabold tracking-tight text-zinc-950">
                {clinicName.trim() || "Your Clinic Name"}
              </h3>
              {doctorName.trim() && (
                <p className="text-sm font-semibold text-zinc-700">{doctorName}</p>
              )}
              {city.trim() && (
                <p className="text-xs font-medium text-zinc-500 uppercase tracking-widest">
                  {city}
                </p>
              )}
            </div>

            <div className="mx-auto w-60 h-60 p-3 rounded-2xl bg-white border-2 border-zinc-200 shadow-inner flex items-center justify-center">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={qrDataUrl}
                alt={`QR Code for ${clinicName || "Clinic"} OPD booking`}
                className="w-full h-full object-contain"
              />
            </div>

            <div className="space-y-2">
              <p className="text-base font-bold text-zinc-900">
                Scan to Book Your Next Visit
              </p>
              <p className="text-xs text-zinc-600 max-w-xs mx-auto">
                No waiting in reception queues. Point your phone camera or Google Lens to book your OPD slot in 15 seconds.
              </p>
            </div>

            <div className="pt-4 border-t border-zinc-200 flex items-center justify-between text-[11px] text-zinc-500 font-mono">
              <span>{whatsappLink ? `WA: +${whatsappLink.match(/wa\.me\/(\d+)/)?.[1] ?? ""}` : "Direct OPD Link"}</span>
              <span className="font-bold text-zinc-800">Powered by Docodo.in</span>
            </div>
          </div>
        </div>
      </div>

      {/* Conversion CTA Banner (hidden on print) */}
      <div className="p-8 md:p-10 rounded-3xl bg-gradient-to-br from-[var(--bg-surface)] to-[var(--bg-elevated)] border border-[var(--lime)]/30 shadow-2xl print:hidden">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
          <div className="lg:col-span-7 space-y-3">
            <div className="inline-flex items-center gap-2 text-xs font-mono font-bold text-[var(--lime)]">
              <ShieldCheck size={14} />
              <span>UPGRADE FROM STATIC QR TO FULL OPD AUTOMATION</span>
            </div>
            <h3 className="text-2xl md:text-3xl font-bold font-display text-white">
              Want this QR to auto-confirm slots, collect UPI tokens &amp; send WhatsApp reminders?
            </h3>
            <p className="text-sm text-[var(--text-secondary)]">
              Activate your live <span className="text-white font-semibold">{bookingUrl}</span> page with 0% aggregator commission, automated 24h patient reminders, and DPDP-compliant patient CRM.
            </p>
          </div>

          <div className="lg:col-span-5 flex flex-col sm:flex-row lg:flex-col gap-3">
            <Link
              href="/checkout?plan=setup-service"
              className="inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl bg-[var(--lime)] text-black font-bold text-sm hover:brightness-110 transition-all"
            >
              <span>Done-For-You Setup — ₹7,999</span>
              <ArrowRight size={16} />
            </Link>
            <Link
              href="/checkout?plan=starter"
              className="inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl bg-[var(--bg-void)] text-white font-bold text-sm border border-[var(--border-default)] hover:border-[var(--lime)] transition-all"
            >
              <span>Start Self-Serve — ₹1,499/mo</span>
              <ArrowRight size={16} />
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
