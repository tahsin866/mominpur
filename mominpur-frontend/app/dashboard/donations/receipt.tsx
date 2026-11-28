"use client";

import { useRef, useState } from "react";
import Image from "next/image";
import html2canvas from "html2canvas-pro";

export interface DonationForReceipt {
  id: number;
  name: string;
  phone: string;
  division?: string;
  district?: string;
  thana?: string;
  country?: string;
  addressDetails?: string;
  studyFrom?: string;
  studyTo?: string;
  bankHolderName?: string;
  bankName?: string;
  bankBranch?: string;
  bankAccountNumber?: string;
  bankRoutingNumber?: string;
  paidAmount: number | null;
  approvedAt?: string;
  submittedAt: string;
}

function formatDate(value?: string): string {
  if (!value) return "-";
  const d = new Date(value);
  if (isNaN(d.getTime())) return "-";
  return d.toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" });
}

function addressLine(d: DonationForReceipt): string {
  if (d.country) {
    return [d.addressDetails, d.country].filter(Boolean).join(", ");
  }
  return [d.addressDetails, d.thana, d.district, d.division].filter(Boolean).join(", ");
}

export default function DonationReceipt({ donation, onClose }: { donation: DonationForReceipt; onClose: () => void }) {
  const receiptRef = useRef<HTMLDivElement>(null);
  const [downloading, setDownloading] = useState(false);

  const handleDownload = async () => {
    if (!receiptRef.current) return;
    setDownloading(true);
    try {
      const canvas = await html2canvas(receiptRef.current, {
        scale: 3,
        backgroundColor: "#FFFFFF",
        useCORS: true,
        logging: false,
      });
      const link = document.createElement("a");
      link.download = `donation-receipt-${donation.id}.png`;
      link.href = canvas.toDataURL("image/png", 1.0);
      link.click();
    } catch (error) {
      console.error("Download error:", error);
      alert("রশিদ ডাউনলোড করা যায়নি। আবার চেষ্টা করুন।");
    } finally {
      setDownloading(false);
    }
  };

  const receiptNo = `DON-${String(donation.id).padStart(5, "0")}`;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 print:bg-white print:p-0" id="donation-receipt-overlay">
      <style>{`
        @media print {
          body * { visibility: hidden; }
          #donation-receipt-printable, #donation-receipt-printable * { visibility: visible; }
          #donation-receipt-printable {
            position: fixed; left: 0; top: 0; width: 100%; margin: 0; box-shadow: none; border: none;
          }
          #donation-receipt-actions { display: none !important; }
        }
      `}</style>
      <div className="w-full max-w-xl max-h-[92vh] overflow-y-auto rounded-2xl bg-white shadow-2xl">
        <div
          ref={receiptRef}
          id="donation-receipt-printable"
          className="relative overflow-hidden"
          style={{ fontFamily: "var(--font-body, sans-serif)", backgroundColor: "#FFFFFF" }}
        >
          {/* Header band */}
          <div className="relative px-7 pt-7 pb-6 text-center overflow-hidden">
            <div
              className="absolute inset-0"
              style={{ backgroundImage: "url(/madrasa-building.jpg)", backgroundSize: "cover", backgroundPosition: "center" }}
            />
            <div
              className="absolute inset-0"
              style={{ background: "linear-gradient(135deg, rgba(10,61,42,0.90) 0%, rgba(6,78,59,0.85) 55%, rgba(6,95,70,0.88) 100%)" }}
            />
            <div className="relative z-10 flex flex-col items-center">
              <div className="w-14 h-14 rounded-full bg-white/10 border border-white/20 flex items-center justify-center mb-2.5 overflow-hidden">
                <Image src="/muminpur-logo-v2.png" alt="" width={56} height={56} className="w-full h-full object-contain p-1.5" />
              </div>
              <p className="text-[10px] font-semibold tracking-[2px] uppercase text-emerald-200/90 mb-1">মানি রিসিট</p>
              <h1 className="text-lg font-extrabold text-white leading-snug">আল-মাদরাসাতুল-ইসলামিয়্যাহ মুমিনপুর</h1>
              <p className="text-xs text-emerald-100/80 mt-1 leading-relaxed">
                পোঃ শাহ্তলী, উপজেলাঃ চাঁদপুর সদর, জেলাঃ চাঁদপুর, বাংলাদেশ
              </p>
            </div>
          </div>

          {/* Receipt meta strip */}
          <div className="flex items-center justify-between px-7 py-3 text-xs" style={{ backgroundColor: "#F0FDF4", borderBottom: "1px dashed rgba(10,61,42,0.25)" }}>
            <span className="font-semibold tracking-wide" style={{ color: "#0A3D2A" }}>রশিদ নং: {receiptNo}</span>
            <span style={{ color: "#4B6358" }}>তারিখ: {formatDate(donation.approvedAt || donation.submittedAt)}</span>
          </div>

          <div className="relative px-7 pt-6 pb-7">
            {/* Approved stamp */}
            <div
              className="absolute top-5 right-6 px-3 py-1 rounded-md text-[11px] font-extrabold tracking-wider"
              style={{
                color: "#059669",
                border: "2px solid #059669",
                transform: "rotate(-9deg)",
                opacity: 0.85,
              }}
            >
              ✓ অনুমোদিত
            </div>

            {/* Donor info */}
            <Section title="দাতার তথ্য">
              <div className="grid grid-cols-2 gap-x-4 gap-y-2.5">
                <Field label="নাম" value={donation.name} />
                <Field label="মোবাইল নম্বর" value={donation.phone} />
                <Field label="অধ্যয়নকাল" value={`${donation.studyFrom || "-"} - ${donation.studyTo || "-"}`} />
                <Field label="ঠিকানা" value={addressLine(donation) || "-"} span />
              </div>
            </Section>

            {/* Bank info */}
            <Section title="জমাকৃত ব্যাংক হিসাব" className="mt-5">
              <div className="rounded-xl p-4" style={{ backgroundColor: "#F8FAF9", border: "1px solid rgba(10,61,42,0.12)" }}>
                <div className="grid grid-cols-2 gap-x-4 gap-y-2.5">
                  <Field label="হিসাবধারী" value={donation.bankHolderName || "-"} />
                  <Field label="ব্যাংক" value={donation.bankName || "-"} />
                  <Field label="শাখা" value={donation.bankBranch || "-"} />
                  <Field label="হিসাব নম্বর" value={donation.bankAccountNumber || "-"} />
                  {donation.bankRoutingNumber && <Field label="রাউটিং নম্বর" value={donation.bankRoutingNumber} />}
                </div>
              </div>
            </Section>

            {/* Amount */}
            <div
              className="mt-5 flex items-center justify-between rounded-xl px-5 py-4"
              style={{ background: "linear-gradient(135deg, #0A3D2A 0%, #065F46 100%)" }}
            >
              <span className="text-sm font-semibold text-emerald-100">দানের পরিমাণ</span>
              <span className="text-2xl font-extrabold text-white tracking-wide">
                {(donation.paidAmount ?? 0).toLocaleString()} <span className="text-base font-semibold text-emerald-200">টাকা</span>
              </span>
            </div>

            {/* Footer note */}
            <div className="mt-6 pt-4 text-center" style={{ borderTop: "1px dashed rgba(10,61,42,0.2)" }}>
              <p className="text-xs font-medium" style={{ color: "#0A3D2A" }}>
                আপনার উদার দানের জন্য আন্তরিক ধন্যবাদ
              </p>
              <p className="text-[11px] text-zinc-400 mt-1">
                এই রশিদ কম্পিউটার জেনারেটেড, স্বাক্ষরের প্রয়োজন নেই।
              </p>
            </div>
          </div>
        </div>

        <div id="donation-receipt-actions" className="flex gap-2 p-4 border-t">
          <button
            onClick={onClose}
            className="flex-1 py-2 text-sm font-semibold rounded-sm border border-zinc-200 text-zinc-600 hover:bg-zinc-50"
          >
            বন্ধ করুন
          </button>
          <button
            onClick={handleDownload}
            disabled={downloading}
            className="flex-1 py-2 text-sm font-semibold rounded-sm bg-emerald-600 text-white hover:bg-emerald-700 disabled:opacity-50"
          >
            {downloading ? "প্রসেস হচ্ছে..." : "ডাউনলোড"}
          </button>
          <button
            onClick={() => window.print()}
            className="flex-1 py-2 text-sm font-semibold rounded-sm bg-zinc-800 text-white hover:bg-zinc-900"
          >
            প্রিন্ট
          </button>
        </div>
      </div>
    </div>
  );
}

function Section({ title, children, className = "" }: { title: string; children: React.ReactNode; className?: string }) {
  return (
    <div className={className}>
      <p className="text-[11px] font-bold uppercase tracking-wider mb-2.5" style={{ color: "#059669" }}>
        {title}
      </p>
      {children}
    </div>
  );
}

function Field({ label, value, span = false }: { label: string; value: string; span?: boolean }) {
  return (
    <div className={span ? "col-span-2" : ""}>
      <p className="text-[11px] text-zinc-400">{label}</p>
      <p className="text-sm font-semibold" style={{ color: "#111827" }}>{value}</p>
    </div>
  );
}
