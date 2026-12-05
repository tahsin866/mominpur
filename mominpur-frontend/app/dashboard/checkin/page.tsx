"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import QrScanner from "./qr-scanner";

interface DistributionInfo {
  registrationId: number;
  name: string;
  phone: string;
  studyFrom: string;
  studyTo: string;
  guestCount: number;
  boothNumber: number | null;
  serialNumber: number | null;
  badgeDistributed: boolean;
  badgeDistributedAt: string | null;
  crestDistributed: boolean;
  crestDistributedAt: string | null;
}

const getToken = (): string => {
  try {
    const raw = sessionStorage.getItem("user") || localStorage.getItem("user");
    return JSON.parse(raw || "{}").token || "";
  } catch {
    return "";
  }
};

const authHeaders = (): HeadersInit => {
  const token = getToken();
  return token ? { Authorization: `Bearer ${token}` } : {};
};

function formatTime(value: string | null): string {
  if (!value) return "";
  const d = new Date(value);
  if (isNaN(d.getTime())) return "";
  return d.toLocaleTimeString("bn-BD", { hour: "2-digit", minute: "2-digit" });
}

/** সফল/ব্যর্থ হলে সংক্ষিপ্ত বিপ — bhirer modhhe choto text pora kothin, শব্দটা সবাই বুঝবে। */
function beep(success: boolean) {
  try {
    const ctx = new (window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext)();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.frequency.value = success ? 880 : 220;
    gain.gain.setValueAtTime(0.15, ctx.currentTime);
    osc.start();
    osc.stop(ctx.currentTime + (success ? 0.12 : 0.25));
    osc.onended = () => ctx.close();
  } catch {
    // সাউন্ড না হলেও সমস্যা নেই
  }
}

export default function CheckinPage() {
  const router = useRouter();
  const [authorized, setAuthorized] = useState(false);
  const [phone, setPhone] = useState("");
  const [result, setResult] = useState<DistributionInfo | null>(null);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [flash, setFlash] = useState<"success" | "error" | null>(null);
  const [scannerOpen, setScannerOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const token = getToken();
    if (!token) {
      router.push("/login");
      return;
    }
    setAuthorized(true);
    inputRef.current?.focus();
  }, [router]);

  const flashFeedback = (success: boolean) => {
    beep(success);
    setFlash(success ? "success" : "error");
    setTimeout(() => setFlash(null), 700);
  };

  const handleLookup = async (value: string) => {
    const phoneValue = value.trim();
    if (!phoneValue) return;
    setLoading(true);
    setMessage("");
    setResult(null);
    try {
      const res = await fetch(`/api/event-distribution/lookup?phone=${encodeURIComponent(phoneValue)}`, {
        headers: authHeaders(),
      });
      const text = await res.text();
      if (!res.ok) {
        setMessage(text || "খুঁজে পাওয়া যায়নি");
        flashFeedback(false);
        return;
      }
      setResult(JSON.parse(text));
      flashFeedback(true);
    } catch {
      setMessage("সার্ভারে সংযোগ করা যায়নি।");
      flashFeedback(false);
    } finally {
      setLoading(false);
      setPhone("");
      inputRef.current?.focus();
    }
  };

  const handleScanned = (text: string) => {
    setScannerOpen(false);
    setPhone(text);
    handleLookup(text);
  };

  const handleDistribute = async (kind: "badge" | "crest") => {
    if (!result) return;
    setBusy(true);
    setMessage("");
    try {
      const res = await fetch(`/api/event-distribution/${result.registrationId}/${kind}`, {
        method: "POST",
        headers: authHeaders(),
      });
      const text = await res.text();
      if (!res.ok) {
        setMessage(text || "সমস্যা হয়েছে");
        flashFeedback(false);
        return;
      }
      setResult(JSON.parse(text));
      flashFeedback(true);
    } catch {
      setMessage("সার্ভারে সংযোগ করা যায়নি।");
      flashFeedback(false);
    } finally {
      setBusy(false);
      inputRef.current?.focus();
    }
  };

  if (!authorized) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="w-8 h-8 border-2 border-emerald-200 border-t-emerald-600 rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div
      className="space-y-5 transition-all duration-300 -m-4 p-4 sm:-m-6 sm:p-6 lg:-m-8 lg:p-8 rounded-2xl"
      style={{
        boxShadow:
          flash === "success"
            ? "inset 0 0 0 3px rgba(16,185,129,0.6)"
            : flash === "error"
              ? "inset 0 0 0 3px rgba(239,68,68,0.6)"
              : "inset 0 0 0 0 transparent",
      }}
    >
      {/* Header */}
      <div
        className="rounded-2xl p-5 text-white relative overflow-hidden"
        style={{ background: "linear-gradient(135deg, #0A3D2A 0%, #065F46 100%)" }}
      >
        <div className="relative z-10 flex items-center gap-3">
          <div className="w-11 h-11 rounded-xl bg-white/15 flex items-center justify-center text-2xl shrink-0">🎫</div>
          <div>
            <h1 className="text-lg font-bold">চেক-ইন ও বিতরণ</h1>
            <p className="text-xs text-emerald-100/80 mt-0.5">
              ফোন নম্বর টাইপ করুন, ব্যারকোড স্ক্যানার ব্যবহার করুন, অথবা ক্যামেরা দিয়ে QR স্ক্যান করুন
            </p>
          </div>
        </div>
        <div className="absolute -right-6 -bottom-10 w-32 h-32 rounded-full bg-white/5" />
        <div className="absolute -right-2 -top-10 w-20 h-20 rounded-full bg-white/5" />
      </div>

      {/* Search bar */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          handleLookup(phone);
        }}
        className="flex gap-2"
      >
        <div className="relative flex-1">
          <span className="absolute left-4 top-1/2 -translate-y-1/2 text-zinc-400 text-lg">📱</span>
          <input
            ref={inputRef}
            type="text"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="ফোন নম্বর লিখুন অথবা স্ক্যান করুন..."
            autoFocus
            className="w-full text-lg pl-11 pr-4 py-3.5 border border-zinc-200 rounded-2xl bg-white shadow-sm focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 dark:bg-zinc-900 dark:border-zinc-700 dark:text-zinc-100 transition"
          />
        </div>
        <button
          type="submit"
          disabled={loading}
          className="px-5 py-3.5 text-sm font-semibold rounded-2xl bg-emerald-600 text-white hover:bg-emerald-700 disabled:opacity-50 shadow-sm transition active:scale-95"
        >
          {loading ? "খোঁজা হচ্ছে..." : "খুঁজুন"}
        </button>
        <button
          type="button"
          onClick={() => setScannerOpen(true)}
          className="px-5 py-3.5 text-sm font-semibold rounded-2xl bg-zinc-800 text-white hover:bg-zinc-900 shadow-sm transition active:scale-95"
        >
          📷 স্ক্যান
        </button>
      </form>

      {message && (
        <div className="flex items-center gap-2 p-3.5 rounded-xl text-sm font-medium bg-red-50 text-red-700 border border-red-200 dark:bg-red-950/30 dark:border-red-900/50 dark:text-red-400">
          <span>⚠️</span> {message}
        </div>
      )}

      {result && (
        <div className="bg-white rounded-2xl border border-zinc-100 shadow-md overflow-hidden dark:bg-zinc-900 dark:border-zinc-800">
          {/* Identity header */}
          <div className="p-5 bg-gradient-to-br from-zinc-50 to-white dark:from-zinc-800/60 dark:to-zinc-900 border-b border-zinc-100 dark:border-zinc-800">
            <div className="flex items-center justify-between flex-wrap gap-3">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-full bg-emerald-100 dark:bg-emerald-950/50 flex items-center justify-center text-xl font-bold text-emerald-700 dark:text-emerald-400 shrink-0">
                  {result.name.charAt(0).toUpperCase()}
                </div>
                <div>
                  <p className="text-lg font-bold text-zinc-900 dark:text-zinc-100 leading-tight">{result.name}</p>
                  <p className="text-sm text-zinc-500 dark:text-zinc-400">{result.phone} · ID #{result.registrationId}</p>
                </div>
              </div>
              <span className="px-3 py-1 rounded-full text-xs font-semibold bg-zinc-100 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300">
                অধ্যয়নকাল {result.studyFrom}–{result.studyTo}
              </span>
            </div>
          </div>

          {/* Booth / Serial / Guest strip — always visible, guest count included so volunteer sees everything at a glance */}
          {result.boothNumber ? (
            <div className="grid grid-cols-3 divide-x divide-emerald-100/60 dark:divide-emerald-900/30 bg-gradient-to-r from-emerald-50 to-teal-50 dark:from-emerald-950/20 dark:to-teal-950/10">
              <div className="p-4 sm:p-5 text-center">
                <p className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-400 uppercase tracking-wider">বুথ</p>
                <p className="text-3xl sm:text-4xl font-extrabold text-emerald-800 dark:text-emerald-300">{result.boothNumber}</p>
              </div>
              <div className="p-4 sm:p-5 text-center">
                <p className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-400 uppercase tracking-wider">সিরিয়াল</p>
                <p className="text-3xl sm:text-4xl font-extrabold text-emerald-800 dark:text-emerald-300">{result.serialNumber}</p>
              </div>
              <div className="p-4 sm:p-5 text-center">
                <p className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-400 uppercase tracking-wider">অতিথি</p>
                <p
                  className={`text-3xl sm:text-4xl font-extrabold ${
                    result.guestCount > 0 ? "text-amber-600 dark:text-amber-400" : "text-emerald-800 dark:text-emerald-300"
                  }`}
                >
                  {result.guestCount}
                </p>
              </div>
            </div>
          ) : (
            <div className="p-4 text-center text-sm text-amber-700 bg-amber-50 dark:bg-amber-950/20 dark:text-amber-400">
              ⚠️ এখনো বুথ নির্ধারণ হয়নি
            </div>
          )}

          <div className="p-5 space-y-3">
            {result.guestCount > 0 && (
              <div className="flex items-center gap-2.5 p-3 rounded-xl bg-amber-50 border border-amber-200 dark:bg-amber-950/20 dark:border-amber-900/40">
                <span className="text-lg">👥</span>
                <p className="text-sm text-amber-800 dark:text-amber-300">
                  সাথে <span className="font-bold">{result.guestCount} জন অতিথি</span> — মূল ব্যাজের সাথে অতিথি ব্যাজও বুঝিয়ে দিন
                </p>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {result.badgeDistributed ? (
                <div className="flex items-center justify-center gap-2 py-3.5 text-sm font-semibold rounded-xl bg-emerald-50 text-emerald-700 border border-emerald-200 dark:bg-emerald-950/30 dark:border-emerald-900/50 dark:text-emerald-400">
                  ✓ ব্যাজ দেওয়া হয়েছে · {formatTime(result.badgeDistributedAt)}
                </div>
              ) : (
                <button
                  onClick={() => handleDistribute("badge")}
                  disabled={busy || !result.boothNumber}
                  className="py-3.5 text-sm font-semibold rounded-xl bg-emerald-600 text-white hover:bg-emerald-700 disabled:opacity-50 disabled:cursor-not-allowed shadow-sm transition active:scale-95"
                >
                  🪪 ব্যাজ প্রদান
                </button>
              )}

              {result.crestDistributed ? (
                <div className="flex items-center justify-center gap-2 py-3.5 text-sm font-semibold rounded-xl bg-amber-50 text-amber-700 border border-amber-200 dark:bg-amber-950/30 dark:border-amber-900/50 dark:text-amber-400">
                  ✓ ক্রেস্ট দেওয়া হয়েছে · {formatTime(result.crestDistributedAt)}
                </div>
              ) : (
                <button
                  onClick={() => handleDistribute("crest")}
                  disabled={busy || !result.badgeDistributed}
                  className="py-3.5 text-sm font-semibold rounded-xl bg-amber-600 text-white hover:bg-amber-700 disabled:opacity-50 disabled:cursor-not-allowed shadow-sm transition active:scale-95"
                >
                  🏆 ক্রেস্ট প্রদান
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {scannerOpen && <QrScanner onDetected={handleScanned} onClose={() => setScannerOpen(false)} />}
    </div>
  );
}
