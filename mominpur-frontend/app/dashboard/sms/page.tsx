"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";

interface BroadcastSummary {
  id: number;
  message: string;
  totalRecipients: number;
  sentCount: number;
  failedCount: number;
  status: "RUNNING" | "COMPLETED" | "FAILED";
  createdBy: string;
  startedAt: string;
  completedAt: string | null;
}

interface PreviewResponse {
  sampleName: string | null;
  renderedMessage: string;
  recipientCount: number;
}

interface TestSendResponse {
  success: boolean;
  matchedName: string | null;
  renderedMessage: string;
  errorMessage: string | null;
}

// ব্যাকএন্ড (SslWirelessClient) BTRC নিয়ম মেনে প্রতিটা SMS-এর শুরুতে এই ট্যাগ বসায় —
// প্রিভিউ আর অক্ষর-গণনায় যেন আসল SMS-টাই দেখা যায়, তাই এখানেও যোগ করা হয়।
const SMS_COMPANY_TAG = "{abnayemuminpur}\n";

// বাংলা (Unicode) SMS: ১টা SMS-এ ৭০ অক্ষর, বড় হলে প্রতি অংশে ৬৭। শুধু ইংরেজি হলে ১৬০ / ১৫৩।
function smsParts(text: string): { chars: number; parts: number; unicode: boolean } {
  const chars = [...text].length;
  const unicode = /[^\x00-\x7F]/.test(text);
  const single = unicode ? 70 : 160;
  const multi = unicode ? 67 : 153;
  const parts = chars === 0 ? 0 : chars <= single ? 1 : Math.ceil(chars / multi);
  return { chars, parts, unicode };
}

const PLACEHOLDERS: { label: string; token: string }[] = [
  { label: "নাম", token: "{{name}}" },
  { label: "আইডি", token: "{{id}}" },
  { label: "অধ্যয়ন শুরু", token: "{{studyFrom}}" },
  { label: "অধ্যয়ন শেষ", token: "{{studyTo}}" },
  { label: "অতিথি সংখ্যা", token: "{{guestCount}}" },
  { label: "বুথ নম্বর", token: "{{boothNumber}}" },
  { label: "সিরিয়াল নম্বর", token: "{{serialNumber}}" },
];

const getToken = (): string => {
  try {
    const raw = sessionStorage.getItem("user") || localStorage.getItem("user");
    return JSON.parse(raw || "{}").token || "";
  } catch {
    return "";
  }
};

const getRole = (): string => {
  try {
    const raw = sessionStorage.getItem("user") || localStorage.getItem("user");
    return JSON.parse(raw || "{}").role || "";
  } catch {
    return "";
  }
};

const authHeaders = (): HeadersInit => {
  const token = getToken();
  return token ? { Authorization: `Bearer ${token}` } : {};
};

function formatTime(value: string | null): string {
  if (!value) return "—";
  return new Date(value).toLocaleString("bn-BD", { dateStyle: "medium", timeStyle: "short" });
}

export default function SmsBroadcastPage() {
  const router = useRouter();
  const [authorized, setAuthorized] = useState(false);

  const [message, setMessage] = useState("");
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

  const [preview, setPreview] = useState<PreviewResponse | null>(null);
  const [previewLoading, setPreviewLoading] = useState(false);
  const [previewError, setPreviewError] = useState("");

  const [sending, setSending] = useState(false);
  const [sendError, setSendError] = useState("");
  const [activeBroadcast, setActiveBroadcast] = useState<BroadcastSummary | null>(null);

  const [testPhone, setTestPhone] = useState("");
  const [testSending, setTestSending] = useState(false);
  const [testResult, setTestResult] = useState<TestSendResponse | null>(null);
  const [testError, setTestError] = useState("");

  const [history, setHistory] = useState<BroadcastSummary[]>([]);
  const [historyLoading, setHistoryLoading] = useState(true);

  const loadHistory = useCallback(() => {
    fetch("/api/sms/broadcasts", { headers: authHeaders() })
      .then((r) => (r.ok ? r.json() : []))
      .then((data: BroadcastSummary[]) => setHistory(Array.isArray(data) ? data : []))
      .finally(() => setHistoryLoading(false));
  }, []);

  useEffect(() => {
    const token = getToken();
    if (!token) {
      router.push("/login");
      return;
    }
    if (getRole() !== "ADMIN") {
      router.push("/dashboard/checkin");
      return;
    }
    setAuthorized(true);
    loadHistory();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [router]);

  // মেসেজ বদলালে (debounce সহ) preview লোড করা
  useEffect(() => {
    if (!authorized) return;
    if (!message.trim()) {
      setPreview(null);
      setPreviewError("");
      return;
    }
    setPreviewLoading(true);
    const timer = setTimeout(() => {
      fetch(`/api/sms/preview?message=${encodeURIComponent(message)}`, { headers: authHeaders() })
        .then(async (r) => {
          const text = await r.text();
          if (!r.ok) throw new Error(text || "প্রিভিউ লোড করা যায়নি");
          return JSON.parse(text) as PreviewResponse;
        })
        .then((data) => {
          setPreview(data);
          setPreviewError("");
        })
        .catch((err: unknown) => setPreviewError(err instanceof Error ? err.message : "সমস্যা হয়েছে"))
        .finally(() => setPreviewLoading(false));
    }, 500);
    return () => clearTimeout(timer);
  }, [message, authorized]);

  // Running broadcast থাকলে প্রতি ২ সেকেন্ডে status poll করা
  useEffect(() => {
    if (!activeBroadcast || activeBroadcast.status !== "RUNNING") return;
    const interval = setInterval(() => {
      fetch(`/api/sms/broadcast/${activeBroadcast.id}`, { headers: authHeaders() })
        .then((r) => (r.ok ? r.json() : null))
        .then((data: BroadcastSummary | null) => {
          if (!data) return;
          setActiveBroadcast(data);
          if (data.status !== "RUNNING") {
            loadHistory();
          }
        });
    }, 2000);
    return () => clearInterval(interval);
  }, [activeBroadcast, loadHistory]);

  // বাটন চাপলে শুধু {{token}} না বসিয়ে "লেবেল: {{token}}" বসানো হয়, আর আগে লেখা থাকলে নতুন লাইনে —
  // নাহলে সব মান জোড়া লেগে "তাহসিন আব্দুল্লাহ175200920110333" এর মতো হয়ে যায়।
  const insertPlaceholder = (label: string, token: string) => {
    const el = textareaRef.current;
    const start = el?.selectionStart ?? message.length;
    const end = el?.selectionEnd ?? message.length;
    const before = message.slice(0, start);
    const needsBreak = before.length > 0 && !/\s$/.test(before);
    const snippet = `${needsBreak ? "\n" : ""}${label}: ${token}`;
    const next = before + snippet + message.slice(end);
    setMessage(next);
    if (!el) return;
    requestAnimationFrame(() => {
      el.focus();
      const cursor = start + snippet.length;
      el.setSelectionRange(cursor, cursor);
    });
  };

  const handleTestSend = async () => {
    if (!testPhone.trim() || !message.trim()) return;
    setTestSending(true);
    setTestError("");
    setTestResult(null);
    try {
      const res = await fetch("/api/sms/test-send", {
        method: "POST",
        headers: { ...authHeaders(), "Content-Type": "application/json" },
        body: JSON.stringify({ phone: testPhone.trim(), message }),
      });
      const text = await res.text();
      if (!res.ok) throw new Error(text || "পাঠানো যায়নি");
      setTestResult(JSON.parse(text) as TestSendResponse);
    } catch (err: unknown) {
      setTestError(err instanceof Error ? err.message : "সমস্যা হয়েছে");
    } finally {
      setTestSending(false);
    }
  };

  const handleSend = async () => {
    if (!message.trim() || !preview) return;
    const confirmed = confirm(
      `${preview.recipientCount} জন APPROVED শিক্ষার্থীর কাছে এই SMS পাঠানো হবে। এটা আর ফেরানো যাবে না। নিশ্চিত?`
    );
    if (!confirmed) return;

    setSending(true);
    setSendError("");
    try {
      const res = await fetch("/api/sms/broadcast", {
        method: "POST",
        headers: { ...authHeaders(), "Content-Type": "application/json" },
        body: JSON.stringify({ message }),
      });
      const text = await res.text();
      if (!res.ok) throw new Error(text || "পাঠানো যায়নি");
      const data = JSON.parse(text) as BroadcastSummary;
      setActiveBroadcast(data);
      setMessage("");
      setPreview(null);
    } catch (err: unknown) {
      setSendError(err instanceof Error ? err.message : "সমস্যা হয়েছে");
    } finally {
      setSending(false);
    }
  };

  if (!authorized) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="flex flex-col items-center gap-3">
          <div className="w-8 h-8 border-2 border-emerald-200 border-t-emerald-600 rounded-full animate-spin" />
          <p className="text-sm text-zinc-400 dark:text-zinc-500">Loading...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl font-bold text-zinc-900 dark:text-zinc-100">SMS ব্রডকাস্ট</h1>
        <p className="text-sm text-zinc-400 dark:text-zinc-500 mt-0.5">
          APPROVED শিক্ষার্থীদের কাছে এক ক্লিকে কাস্টম SMS পাঠান — প্রতিজনের নাম/বুথ/সিরিয়াল ইত্যাদি অটো বসে যাবে
        </p>
      </div>

      {activeBroadcast && (
        <div className="bg-white rounded-xl border border-zinc-100 p-4 shadow-sm dark:bg-zinc-900 dark:border-zinc-800">
          <div className="flex items-center justify-between mb-2">
            <p className="text-sm font-semibold text-zinc-700 dark:text-zinc-300">
              {activeBroadcast.status === "RUNNING" ? "পাঠানো হচ্ছে..." : "পাঠানো শেষ হয়েছে"}
            </p>
            <span
              className={`text-xs font-semibold px-2 py-0.5 rounded-full ${
                activeBroadcast.status === "RUNNING"
                  ? "bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400"
                  : "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400"
              }`}
            >
              {activeBroadcast.status === "RUNNING" ? "চলমান" : "সম্পন্ন"}
            </span>
          </div>
          <div className="w-full bg-zinc-100 dark:bg-zinc-800 rounded-full h-2.5 overflow-hidden">
            <div
              className="bg-emerald-600 h-2.5 transition-all duration-500"
              style={{
                width: `${
                  activeBroadcast.totalRecipients
                    ? ((activeBroadcast.sentCount + activeBroadcast.failedCount) / activeBroadcast.totalRecipients) * 100
                    : 0
                }%`,
              }}
            />
          </div>
          <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-2">
            {activeBroadcast.sentCount + activeBroadcast.failedCount} / {activeBroadcast.totalRecipients} —{" "}
            <span className="text-emerald-600 dark:text-emerald-400">{activeBroadcast.sentCount} সফল</span>
            {activeBroadcast.failedCount > 0 && (
              <>
                , <span className="text-red-600 dark:text-red-400">{activeBroadcast.failedCount} ব্যর্থ</span>
              </>
            )}
          </p>
        </div>
      )}

      <div className="bg-white rounded-xl border border-zinc-100 p-4 shadow-sm dark:bg-zinc-900 dark:border-zinc-800 space-y-4">
        <div>
          <label className="block text-xs font-semibold text-zinc-500 mb-2">প্লেসহোল্ডার যোগ করুন</label>
          <div className="flex flex-wrap gap-2">
            {PLACEHOLDERS.map((p) => (
              <button
                key={p.token}
                type="button"
                onClick={() => insertPlaceholder(p.label, p.token)}
                className="px-2.5 py-1 text-xs font-medium rounded-md bg-emerald-50 text-emerald-700 hover:bg-emerald-100 dark:bg-emerald-900/20 dark:text-emerald-400 dark:hover:bg-emerald-900/40 transition-colors"
              >
                {p.label}
              </button>
            ))}
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-zinc-500 mb-1">মেসেজ</label>
          <textarea
            ref={textareaRef}
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            rows={5}
            placeholder="যেমন: প্রিয় {{name}}, আপনার বুথ নম্বর {{boothNumber}}, সিরিয়াল {{serialNumber}}। অনুষ্ঠানে স্বাগতম।"
            className="w-full text-sm px-3 py-2 border border-zinc-200 rounded-md bg-white dark:bg-zinc-800 dark:border-zinc-700 resize-none"
          />
        </div>

        {message.trim() && (
          <div className="rounded-md bg-zinc-50 dark:bg-zinc-800/50 border border-zinc-100 dark:border-zinc-800 p-3">
            {previewLoading ? (
              <p className="text-xs text-zinc-400">প্রিভিউ লোড হচ্ছে...</p>
            ) : previewError ? (
              <p className="text-xs text-red-600">{previewError}</p>
            ) : preview ? (
              <>
                <p className="text-xs font-semibold text-zinc-500 mb-1">
                  প্রিভিউ ({preview.sampleName ?? "নমুনা নেই"}) — মোট{" "}
                  <span className="text-emerald-600 dark:text-emerald-400">{preview.recipientCount} জন</span> APPROVED
                  শিক্ষার্থী পাবে
                </p>
                <p className="text-sm text-zinc-700 dark:text-zinc-300 whitespace-pre-wrap">
                  {SMS_COMPANY_TAG + preview.renderedMessage}
                </p>
                {(() => {
                  const info = smsParts(SMS_COMPANY_TAG + preview.renderedMessage);
                  return (
                    <p className={`text-xs mt-2 ${info.parts > 3 ? "text-amber-600" : "text-zinc-400"}`}>
                      {info.chars} অক্ষর · {info.parts}টি SMS{info.unicode ? " (বাংলা)" : ""} — প্রতি জনে {info.parts}টি SMS-এর
                      খরচ পড়বে
                    </p>
                  );
                })()}
              </>
            ) : null}
          </div>
        )}

        <div className="rounded-md border border-dashed border-zinc-200 dark:border-zinc-700 p-3 space-y-2">
          <label className="block text-xs font-semibold text-zinc-500">টেস্ট SMS (শুধু একজনকে পাঠিয়ে দেখুন)</label>
          <div className="flex gap-2">
            <input
              value={testPhone}
              onChange={(e) => setTestPhone(e.target.value)}
              placeholder="01XXXXXXXXX"
              className="flex-1 text-sm px-3 py-2 border border-zinc-200 rounded-md bg-white dark:bg-zinc-800 dark:border-zinc-700"
            />
            <button
              type="button"
              onClick={handleTestSend}
              disabled={testSending || !testPhone.trim() || !message.trim()}
              className="px-4 py-2 text-sm font-semibold rounded-md bg-zinc-700 text-white hover:bg-zinc-800 disabled:opacity-50 transition-colors whitespace-nowrap"
            >
              {testSending ? "পাঠানো হচ্ছে..." : "টেস্ট পাঠান"}
            </button>
          </div>
          {testError && <p className="text-xs text-red-600">{testError}</p>}
          {testResult && (
            <div className={`text-xs rounded-md p-2 ${testResult.success ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-900/20 dark:text-emerald-400" : "bg-red-50 text-red-700 dark:bg-red-900/20 dark:text-red-400"}`}>
              <p className="font-semibold">
                {testResult.success ? "✓ সফলভাবে পাঠানো হয়েছে" : `✗ ব্যর্থ: ${testResult.errorMessage ?? "অজানা ত্রুটি"}`}
                {testResult.matchedName && ` — রেজিস্ট্রেশনে মিলেছে: ${testResult.matchedName}`}
                {!testResult.matchedName && " — এই নম্বর কোনো APPROVED রেজিস্ট্রেশনে পাওয়া যায়নি, তাই placeholder বসেনি"}
              </p>
              <p className="mt-1 whitespace-pre-wrap">{testResult.renderedMessage}</p>
            </div>
          )}
        </div>

        {sendError && <p className="text-sm text-red-600">{sendError}</p>}

        <button
          onClick={handleSend}
          disabled={sending || !message.trim() || !preview || preview.recipientCount === 0}
          className="w-full py-2.5 text-sm font-semibold rounded-md bg-emerald-600 text-white hover:bg-emerald-700 disabled:opacity-50 transition-colors"
        >
          {sending ? "পাঠানো হচ্ছে..." : "সবাইকে পাঠান"}
        </button>
      </div>

      <div className="bg-white rounded-xl border border-zinc-100 overflow-hidden shadow-sm dark:bg-zinc-900 dark:border-zinc-800">
        <div className="px-4 py-3 border-b border-zinc-100 dark:border-zinc-800">
          <h2 className="text-sm font-semibold text-zinc-700 dark:text-zinc-300">পাঠানোর ইতিহাস</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead>
              <tr className="bg-zinc-50 dark:bg-zinc-800/50">
                {["মেসেজ", "মোট", "সফল", "ব্যর্থ", "স্ট্যাটাস", "পাঠিয়েছেন", "সময়"].map((col) => (
                  <th key={col} className="px-4 py-3 text-xs font-semibold text-zinc-500 dark:text-zinc-400 whitespace-nowrap">
                    {col}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800">
              {historyLoading ? (
                <tr>
                  <td colSpan={7} className="px-4 py-6 text-center text-zinc-400 text-sm">
                    লোড হচ্ছে...
                  </td>
                </tr>
              ) : history.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-6 text-center text-zinc-400 text-sm">
                    এখনো কোনো SMS পাঠানো হয়নি
                  </td>
                </tr>
              ) : (
                history.map((b, i) => (
                  <tr key={b.id} className={i % 2 === 1 ? "bg-zinc-50/50 dark:bg-zinc-800/20" : ""}>
                    <td className="px-4 py-3 max-w-xs truncate text-zinc-700 dark:text-zinc-300" title={b.message}>
                      {b.message}
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap text-zinc-700 dark:text-zinc-300">{b.totalRecipients}</td>
                    <td className="px-4 py-3 whitespace-nowrap text-emerald-600 dark:text-emerald-400">{b.sentCount}</td>
                    <td className="px-4 py-3 whitespace-nowrap text-red-600 dark:text-red-400">{b.failedCount}</td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <span
                        className={`text-xs font-semibold px-2 py-0.5 rounded-full ${
                          b.status === "RUNNING"
                            ? "bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400"
                            : "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400"
                        }`}
                      >
                        {b.status === "RUNNING" ? "চলমান" : "সম্পন্ন"}
                      </span>
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap text-zinc-700 dark:text-zinc-300">{b.createdBy}</td>
                    <td className="px-4 py-3 whitespace-nowrap text-zinc-500 dark:text-zinc-400 text-xs">
                      {formatTime(b.startedAt)}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
