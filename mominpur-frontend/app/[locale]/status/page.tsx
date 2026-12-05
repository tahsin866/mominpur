"use client";

import { useState } from "react";
import Link from "next/link";
import EventCard from "./event-card";
import GuestAddForm from "./guest-add-form";
import { useLang } from "@/lib/i18n/LanguageProvider";
import { apiHeaders } from "@/lib/i18n/api";
import { LocalizedText } from "@/lib/i18n/LocalizedText";

interface StatusResult {
  id: number;
  name: string;
  phone: string;
  status: string;
  guestCount: number;
  submittedAt: string;
  studyFrom: string;
  studyTo: string;
  fatherName: string;
  boothNumber: number | null;
  serialNumber: number | null;
}

const MAX_GUESTS = 2;

export default function StatusPage() {
  const { t, num, fmt, locale } = useLang();
  const [phone, setPhone] = useState("");
  const [result, setResult] = useState<StatusResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [showGuestForm, setShowGuestForm] = useState(false);

  const fetchStatus = async (phoneNum: string) => {
    const res = await fetch(
        `/api/registrations/check-status?phone=${encodeURIComponent(phoneNum.trim())}`,
        {
          headers: apiHeaders(locale),
        }
      );
    if (res.ok) {
      const data = await res.json();
      setResult(data);
      return true;
    }
    return false;
  };

  const handleCheck = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");
    setResult(null);
    setShowGuestForm(false);

    if (!phone.trim()) {
      setError(t.status.errPhoneRequired);
      setLoading(false);
      return;
    }

    try {
      const res = await fetch(
        `/api/registrations/check-status?phone=${encodeURIComponent(phone.trim())}`,
        {
          headers: apiHeaders(locale),
        }
      );
      if (res.status === 404) {
        setError(t.status.errNotFound);
      } else if (res.ok) {
        const data = await res.json();
        setResult(data);
      } else {
        setError(t.status.errServer);
      }
    } catch {
      setError(t.status.errNetwork);
    } finally {
      setLoading(false);
    }
  };

  const statusInfo = (s: string) => {
    switch (s) {
      case "APPROVED":
        return { label: t.status.approved, color: "text-emerald-700 bg-emerald-50 border-emerald-200", icon: "✓" };
      case "REJECTED":
        return { label: t.status.rejected, color: "text-red-700 bg-red-50 border-red-200", icon: "✕" };
      default:
        return { label: t.status.pending, color: "text-yellow-700 bg-yellow-50 border-yellow-200", icon: "⏳" };
    }
  };

  const handleGuestAddSuccess = () => {
    setShowGuestForm(false);
    // Refresh status to get updated data
    fetchStatus(phone);
  };

  return (
    <div className="min-h-screen flex flex-col" style={{ backgroundColor: "#FFFFFF" }}>
      <main className="flex-1 max-w-2xl w-full mx-auto px-4 py-8 sm:py-16">
        <div className="text-center mb-10">
          <div className="w-16 h-16 rounded-full mx-auto mb-4 flex items-center justify-center" style={{ backgroundColor: "#ECFDF5" }}>
            <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="#0A3D2A" strokeWidth="2">
              <path d="M22 16.92v3a2 2 0 01-2.18 2 19.79 19.79 0 01-8.63-3.07 19.5 19.5 0 01-6-6A19.79 19.79 0 012.12 4.18 2 2 0 014.11 2h3a2 2 0 012 1.72c.127.96.361 1.903.7 2.81a2 2 0 01-.45 2.11L8.09 9.91a16 16 0 006 6l1.27-1.27a2 2 0 012.11-.45c.907.339 1.85.573 2.81.7A2 2 0 0122 16.92z" />
            </svg>
          </div>
          <h2 className="text-2xl font-bold mb-2" style={{ fontFamily: "var(--font-display)", color: "#064E3B" }}>
            <LocalizedText text={t.status.title} />
          </h2>
          <p className="text-sm" style={{ color: "#6B7280" }}>
            <LocalizedText text={t.status.subtitle} />
          </p>
        </div>

        <form onSubmit={handleCheck} className="mb-8">
          <div className="flex flex-col sm:flex-row gap-3">
            <input
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder={t.status.phonePlaceholder}
              className="flex-1 text-base sm:text-lg px-4 py-3 border rounded-sm bg-white dark:bg-gray-800 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
              style={{ borderColor: "rgba(10,61,42,0.2)" }}
              required
            />
            <button
              type="submit"
              disabled={loading}
              className="px-6 py-3 text-white font-semibold rounded-sm hover:opacity-90 transition disabled:opacity-50"
              style={{ backgroundColor: "#0A3D2A" }}
            >
              {loading ? t.status.checking : t.status.checkButton}
            </button>
          </div>
        </form>

        {error && (
          <div className="p-4 rounded-sm text-sm font-medium bg-red-50 text-red-700 border border-red-200 mb-6">
            {error}
          </div>
        )}

        {result && (
          <div className="p-4 sm:p-6 rounded-sm border" style={{ borderColor: "rgba(10,61,42,0.15)" }}>
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 mb-4 pb-4" style={{ borderBottom: "1px solid rgba(10,61,42,0.1)" }}>
              <div>
                <p className="text-sm" style={{ color: "#6B7280" }}>{t.status.resultTitle}</p>
                <p className="text-lg font-bold" style={{ color: "#064E3B" }}>{result.name}</p>
              </div>
              {(() => {
                const info = statusInfo(result.status);
                return (
                  <span className={`inline-flex items-center gap-1.5 px-4 py-2 text-sm font-semibold rounded-sm border ${info.color}`}>
                    {info.icon} {info.label}
                  </span>
                );
              })()}
            </div>

            <div className="space-y-3">
              <div className="flex justify-between text-sm">
                <span style={{ color: "#6B7280" }}>{t.status.labelPhone}</span>
                <span className="font-medium" style={{ color: "#064E3B" }}>{result.phone}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span style={{ color: "#6B7280" }}>{t.status.labelDate}</span>
                <span className="font-medium" style={{ color: "#064E3B" }}>
                  {result.submittedAt ? new Date(result.submittedAt).toLocaleDateString(locale) : "-"}
                </span>
              </div>
              <div className="flex justify-between text-sm">
                <span style={{ color: "#6B7280" }}>{t.status.labelGuests}</span>
                <span className="font-medium" style={{ color: "#064E3B" }}>{num(result.guestCount)} {t.status.unitPersons}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span style={{ color: "#6B7280" }}>{t.status.labelStatus}</span>
                <span className="font-medium" style={{ color: "#064E3B" }}>{statusInfo(result.status).label}</span>
              </div>
            </div>

            {result.status === "APPROVED" && (
              <>
                <div className="mt-4 p-3 rounded-sm text-sm" style={{ backgroundColor: "#ECFDF5", color: "#064E3B" }}>
                  <LocalizedText text={t.status.msgApproved} />
                </div>

                {/* Guest Add Button */}
                {result.guestCount < MAX_GUESTS && !showGuestForm && (
                  <div className="mt-4 p-4 rounded-sm" style={{ backgroundColor: "#FFFBEB", border: "1px solid #FEF3C7" }}>
                    <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                      <div>
                        <p className="text-sm font-semibold" style={{ color: "#92400E" }}>
                          <LocalizedText text={t.status.guestInviteTitle} />
                        </p>
                        <p className="text-xs mt-0.5" style={{ color: "#B45309" }}>
                          <LocalizedText text={fmt(t.status.guestInviteBody, { n: MAX_GUESTS - result.guestCount })} />
                        </p>
                      </div>
                      <button
                        onClick={() => setShowGuestForm(true)}
                        className="flex items-center gap-1.5 px-4 py-2 text-sm font-semibold text-white rounded-sm hover:opacity-90 transition"
                        style={{ backgroundColor: "#D97706" }}
                      >
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                          <path d="M16 21v-2a4 4 0 00-4-4H6a4 4 0 00-4-4v2" />
                          <circle cx="9" cy="7" r="4" />
                          <line x1="19" y1="8" x2="19" y2="14" />
                          <line x1="22" y1="11" x2="16" y2="11" />
                        </svg>
                        <LocalizedText text={t.status.guestAddButton} />
                      </button>
                    </div>
                  </div>
                )}

                {/* Guest Add Form */}
                {showGuestForm && (
                  <GuestAddForm
                    phone={result.phone}
                    name={result.name}
                    currentGuestCount={result.guestCount}
                    registrationId={result.id}
                    onSuccess={handleGuestAddSuccess}
                    onCancel={() => setShowGuestForm(false)}
                  />
                )}

                <EventCard
                  id={result.id}
                  name={result.name}
                  phone={result.phone}
                  guestCount={result.guestCount}
                  studyFrom={result.studyFrom}
                  studyTo={result.studyTo}
                  fatherName={result.fatherName}
                  boothNumber={result.boothNumber}
                  serialNumber={result.serialNumber}
                />
              </>
            )}
            {result.status === "REJECTED" && (
              <div className="mt-4 p-3 rounded-sm text-sm" style={{ backgroundColor: "#FEF2F2", color: "#991B1B" }}>
                <LocalizedText text={t.status.msgRejected} />
              </div>
            )}
            {result.status === "PENDING" && (
              <div className="mt-4 p-3 rounded-sm text-sm" style={{ backgroundColor: "#FFFBEB", color: "#92400E" }}>
                <LocalizedText text={t.status.msgPending} />
              </div>
            )}
          </div>
        )}
      </main>

      <footer className="py-6 text-center text-sm" style={{ borderTop: "1px solid rgba(10,61,42,0.15)", color: "#6B7280" }}>
        <p><LocalizedText text={t.status.footer} /></p>
      </footer>
    </div>
  );
}
