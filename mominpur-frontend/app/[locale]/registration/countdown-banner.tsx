"use client";

import { useState, useEffect } from "react";
import { useLang } from "@/lib/i18n/LanguageProvider";
import { LocalizedText } from "@/lib/i18n/LocalizedText";

// ১৬ ডিসেম্বর (অনুষ্ঠানের দিন) সহ রেজিস্ট্রেশন খোলা থাকবে।
const DEADLINE = new Date("2026-12-16T23:59:59+06:00").getTime();

export default function CountdownBanner() {
  const { t, num, locale } = useLang();
  // Bangla page e zero ta Bangla digit dekhay, tai "0" hardcode korle "05" mix hoy.
  const zero = locale === "bn" ? "০" : "0";
  const pad2 = (n: number) => (num(n).length < 2 ? zero + num(n) : num(n));

  const [timeLeft, setTimeLeft] = useState<{
    days: number;
    hours: number;
    minutes: number;
    seconds: number;
  } | null>(null);
  const [expired, setExpired] = useState(false);

  useEffect(() => {
    function tick() {
      const diff = DEADLINE - Date.now();
      if (diff <= 0) {
        setExpired(true);
        setTimeLeft(null);
        return;
      }
      setTimeLeft({
        days: Math.floor(diff / (1000 * 60 * 60 * 24)),
        hours: Math.floor((diff / (1000 * 60 * 60)) % 24),
        minutes: Math.floor((diff / (1000 * 60)) % 60),
        seconds: Math.floor((diff / 1000) % 60),
      });
    }

    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, []);

  if (timeLeft === null && !expired) return null;

  const boxes = expired
    ? []
    : [
        { value: num(timeLeft!.days), label: t.registration.countdownDays },
        { value: pad2(timeLeft!.hours), label: t.registration.countdownHours },
        { value: pad2(timeLeft!.minutes), label: t.registration.countdownMinutes },
        { value: pad2(timeLeft!.seconds), label: t.registration.countdownSeconds },
      ];

  return (
    <div
      className="py-4 px-4 text-center"
      style={{ backgroundColor: "#FFFFFF" }}
    >
      {expired ? (
        <p className="text-xl font-bold" style={{ color: "#064E3B" }}>
          <LocalizedText text={t.registration.countdownExpired} />
        </p>
      ) : (
        <div className="max-w-md mx-auto">
          <p className="text-lg font-semibold mb-2" style={{ color: "#064E3B" }}>
            <LocalizedText text={t.registration.countdownTitle} />
          </p>
          <div className="grid grid-cols-4 gap-2">
            {boxes.map((b) => (
              <div
                key={b.label}
                className="rounded-lg py-2 px-1"
                style={{ backgroundColor: "#0A3D2A" }}
              >
                <span className="block text-2xl md:text-3xl font-bold text-white">
                  {b.value}
                </span>
                <span className="block text-xs text-emerald-300">
                  {b.label}
                </span>
              </div>
            ))}
          </div>

          <div
            className="mt-3 flex items-start gap-2.5 rounded-xl border px-3.5 py-2.5 text-left"
            style={{ backgroundColor: "#FFFBEB", borderColor: "#FDE68A" }}
          >
            <svg
              className="mt-0.5 h-4 w-4 shrink-0"
              style={{ color: "#B45309" }}
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth={1.8}
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M11.25 11.25l.041-.02a.75.75 0 011.063.852l-.708 2.836a.75.75 0 001.063.853l.041-.021M21 12a9 9 0 11-18 0 9 9 0 0118 0zm-9-3.75h.008v.008H12V8.25z"
              />
            </svg>
            <div>
              <p
                className="text-[11px] font-bold uppercase tracking-wide"
                style={{ color: "#B45309" }}
              >
                {t.registration.countdownNoteTitle}
              </p>
              <p className="mt-0.5 text-[13px] leading-snug" style={{ color: "#92400E" }}>
                {t.registration.countdownNote}
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
