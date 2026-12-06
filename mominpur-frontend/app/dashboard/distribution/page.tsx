"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { exportPDF } from "@/app/dashboard/reports/export-utils";
import { exportExcel } from "@/app/dashboard/reports/excel-utils";

interface DistributionEntry {
  registrationId: number;
  name: string;
  phone: string;
  studyFrom: string;
  studyTo: string;
  guestCount: number;
  boothNumber: number;
  serialNumber: number;
  badgeDistributed: boolean;
  badgeDistributedAt: string | null;
  crestDistributed: boolean;
  crestDistributedAt: string | null;
}

type YesNoAll = "ALL" | "YES" | "NO";

interface ReportFilters {
  badge: YesNoAll;
  crest: YesNoAll;
  guest: YesNoAll;
  booth: "ALL" | number;
}

const DEFAULT_FILTERS: ReportFilters = { badge: "ALL", crest: "ALL", guest: "ALL", booth: "ALL" };

interface BoothStat {
  booth: number;
  assigned: number;
  badgeGiven: number;
  crestGiven: number;
  fromYear: number | null;
  toYear: number | null;
}

interface Stats {
  totalAssigned: number;
  badgeGiven: number;
  badgeNotGiven: number;
  crestGiven: number;
  crestNotGiven: number;
  badgeButNoCrest: number;
  neitherGiven: number;
  boothStats: BoothStat[];
}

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

const REFRESH_INTERVAL_MS = 15000;

export default function DistributionDashboardPage() {
  const router = useRouter();
  const [authorized, setAuthorized] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);
  const [stats, setStats] = useState<Stats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [assigning, setAssigning] = useState(false);
  const [assignMessage, setAssignMessage] = useState("");
  const [exporting, setExporting] = useState(false);
  const [exportError, setExportError] = useState("");

  const [fullList, setFullList] = useState<DistributionEntry[] | null>(null);
  const [fullListLoading, setFullListLoading] = useState(false);
  const [fullListError, setFullListError] = useState("");
  const [filters, setFilters] = useState<ReportFilters>(DEFAULT_FILTERS);

  const loadStats = () => {
    fetch("/api/event-distribution/stats", { headers: authHeaders() })
      .then((r) => {
        if (!r.ok) throw new Error("Failed to load stats");
        return r.json();
      })
      .then((data: Stats) => setStats(data))
      .catch((err: unknown) => setError(err instanceof Error ? err.message : "Failed to load data"))
      .finally(() => setLoading(false));
  };

  const fetchFullList = async (): Promise<DistributionEntry[]> => {
    const res = await fetch("/api/event-distribution/all", { headers: authHeaders() });
    if (!res.ok) throw new Error("তালিকা লোড করা যায়নি");
    return res.json();
  };

  const loadFullList = async () => {
    setFullListLoading(true);
    setFullListError("");
    try {
      setFullList(await fetchFullList());
    } catch (err: unknown) {
      setFullListError(err instanceof Error ? err.message : "তালিকা লোড করা যায়নি");
    } finally {
      setFullListLoading(false);
    }
  };

  useEffect(() => {
    const token = getToken();
    const role = getRole();
    if (!token) {
      router.push("/login");
      return;
    }
    if (role !== "ADMIN" && role !== "VOLUNTEER") {
      router.push("/login");
      return;
    }
    setAuthorized(true);
    setIsAdmin(role === "ADMIN");
    loadStats();
    if (role === "ADMIN") loadFullList();

    const interval = setInterval(loadStats, REFRESH_INTERVAL_MS);
    return () => clearInterval(interval);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [router]);

  const toRows = (entries: DistributionEntry[]) =>
    entries.map((e) => [
      e.serialNumber,
      e.name,
      e.registrationId,
      e.phone,
      `${e.studyFrom} - ${e.studyTo}`,
      e.guestCount,
    ]);

  const columns = ["সিরিয়াল", "নাম", "আইডি", "ফোন", "অধ্যয়নকাল", "অতিথি"];

  const handleExportExcel = async () => {
    setExporting(true);
    setExportError("");
    try {
      const entries = await fetchFullList();
      const byBooth = new Map<number, DistributionEntry[]>();
      for (const e of entries) {
        if (!byBooth.has(e.boothNumber)) byBooth.set(e.boothNumber, []);
        byBooth.get(e.boothNumber)!.push(e);
      }
      const sheets = Array.from(byBooth.entries())
        .sort(([a], [b]) => a - b)
        .map(([booth, list]) => ({
          name: `বুথ ${booth}`,
          columns,
          rows: toRows(list),
        }));
      exportExcel({ filename: "booth-distribution-list", title: "বুথ ভিত্তিক তালিকা", sheets });
    } catch (err: unknown) {
      setExportError(err instanceof Error ? err.message : "এক্সপোর্ট করা যায়নি");
    } finally {
      setExporting(false);
    }
  };

  const handleExportPDF = async () => {
    setExporting(true);
    setExportError("");
    try {
      const entries = await fetchFullList();
      await exportPDF({
        title: "বুথ ভিত্তিক তালিকা",
        subtitle: "Badge/Crest বিতরণের জন্য বুথ ও সিরিয়াল অনুযায়ী সাজানো",
        columns: ["বুথ", ...columns],
        rows: entries.map((e) => [e.boothNumber, ...toRows([e])[0]]),
      });
    } catch (err: unknown) {
      setExportError(err instanceof Error ? err.message : "এক্সপোর্ট করা যায়নি");
    } finally {
      setExporting(false);
    }
  };

  const filteredList = useMemo(() => {
    if (!fullList) return [];
    return fullList.filter((e) => {
      if (filters.badge === "YES" && !e.badgeDistributed) return false;
      if (filters.badge === "NO" && e.badgeDistributed) return false;
      if (filters.crest === "YES" && !e.crestDistributed) return false;
      if (filters.crest === "NO" && e.crestDistributed) return false;
      if (filters.guest === "YES" && e.guestCount <= 0) return false;
      if (filters.guest === "NO" && e.guestCount > 0) return false;
      if (filters.booth !== "ALL" && e.boothNumber !== filters.booth) return false;
      return true;
    });
  }, [fullList, filters]);

  const filterDescription = () => {
    const parts: string[] = [];
    if (filters.badge !== "ALL") parts.push(`ব্যাজ: ${filters.badge === "YES" ? "নিয়েছে" : "নেয়নি"}`);
    if (filters.crest !== "ALL") parts.push(`ক্রেস্ট: ${filters.crest === "YES" ? "নিয়েছে" : "নেয়নি"}`);
    if (filters.guest !== "ALL") parts.push(`অতিথি: ${filters.guest === "YES" ? "আছে" : "নেই"}`);
    if (filters.booth !== "ALL") parts.push(`বুথ: ${filters.booth}`);
    return parts.length > 0 ? parts.join(" · ") : "সবাই (কোনো ফিল্টার নেই)";
  };

  const reportColumns = ["সিরিয়াল", "নাম", "আইডি", "ফোন", "বুথ", "অধ্যয়নকাল", "অতিথি", "ব্যাজ", "ক্রেস্ট"];

  const toReportRows = (entries: DistributionEntry[]) =>
    entries.map((e) => [
      e.serialNumber,
      e.name,
      e.registrationId,
      e.phone,
      e.boothNumber,
      `${e.studyFrom} - ${e.studyTo}`,
      e.guestCount,
      e.badgeDistributed ? "নিয়েছে" : "নেয়নি",
      e.crestDistributed ? "নিয়েছে" : "নেয়নি",
    ]);

  const handleExportCustomExcel = () => {
    exportExcel({
      filename: "custom-distribution-report",
      title: "কাস্টম রিপোর্ট",
      details: [{ label: "ফিল্টার", value: filterDescription() }, { label: "মোট", value: String(filteredList.length) }],
      sheets: [{ name: "তালিকা", columns: reportColumns, rows: toReportRows(filteredList) }],
    });
  };

  const handleExportCustomPDF = async () => {
    try {
      await exportPDF({
        title: "কাস্টম রিপোর্ট",
        subtitle: filterDescription(),
        columns: reportColumns,
        rows: toReportRows(filteredList),
      });
    } catch (err: unknown) {
      setFullListError(err instanceof Error ? err.message : "এক্সপোর্ট করা যায়নি");
    }
  };

  const handleAssignBooths = async () => {
    if (!confirm("৪ ডিসেম্বরের পর একবারই এটি চালানো উচিত। বিতরণ শুরু হয়ে গেলে এটি আর চালানো যাবে না। এগোবেন?")) {
      return;
    }
    setAssigning(true);
    setAssignMessage("");
    try {
      const res = await fetch("/api/event-distribution/assign-booths", {
        method: "POST",
        headers: authHeaders(),
      });
      const text = await res.text();
      if (!res.ok) throw new Error(text || "বুথ নির্ধারণ করা যায়নি");
      setAssignMessage("বুথ সফলভাবে নির্ধারণ করা হয়েছে।");
      loadStats();
    } catch (err: unknown) {
      setAssignMessage("Error: " + (err instanceof Error ? err.message : "সমস্যা হয়েছে"));
    } finally {
      setAssigning(false);
    }
  };

  if (!authorized || loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="flex flex-col items-center gap-3">
          <div className="w-8 h-8 border-2 border-emerald-200 border-t-emerald-600 rounded-full animate-spin" />
          <p className="text-sm text-zinc-400 dark:text-zinc-500">Loading...</p>
        </div>
      </div>
    );
  }

  if (error || !stats) {
    return (
      <div className="p-4 text-sm text-red-600 bg-red-50 border border-red-200 rounded-xl dark:bg-red-950/30 dark:border-red-900/50 dark:text-red-400">
        {error || "ডেটা পাওয়া যায়নি"}
      </div>
    );
  }

  const cards = [
    { label: "মোট নির্ধারিত", value: stats.totalAssigned, color: "from-zinc-600 to-zinc-700" },
    { label: "ব্যাজ দেওয়া হয়েছে", value: stats.badgeGiven, color: "from-emerald-500 to-emerald-600" },
    { label: "ব্যাজ দেওয়া হয়নি", value: stats.badgeNotGiven, color: "from-amber-500 to-orange-500" },
    { label: "ক্রেস্ট দেওয়া হয়েছে", value: stats.crestGiven, color: "from-teal-500 to-cyan-500" },
    { label: "ক্রেস্ট দেওয়া হয়নি", value: stats.crestNotGiven, color: "from-amber-500 to-orange-500" },
    { label: "ব্যাজ নিয়েছে, ক্রেস্ট নেয়নি", value: stats.badgeButNoCrest, color: "from-blue-500 to-blue-600" },
    { label: "কোনোটিই নেয়নি", value: stats.neitherGiven, color: "from-zinc-400 to-zinc-500" },
  ];

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-xl font-bold text-zinc-900 dark:text-zinc-100">বিতরণ ড্যাশবোর্ড</h1>
          <p className="text-sm text-zinc-400 dark:text-zinc-500 mt-0.5">
            Badge/Crest বিতরণের লাইভ হিসাব — প্রতি {REFRESH_INTERVAL_MS / 1000} সেকেন্ডে আপডেট হয়
          </p>
        </div>
        {isAdmin && (
          <div className="flex flex-wrap gap-2">
            <button
              onClick={handleExportExcel}
              disabled={exporting}
              className="px-4 py-2 text-sm font-semibold rounded-md bg-emerald-600 text-white hover:bg-emerald-700 disabled:opacity-50"
            >
              {exporting ? "চলছে..." : "📊 Excel (বুথ অনুযায়ী শীট)"}
            </button>
            <button
              onClick={handleExportPDF}
              disabled={exporting}
              className="px-4 py-2 text-sm font-semibold rounded-md bg-zinc-700 text-white hover:bg-zinc-800 disabled:opacity-50"
            >
              {exporting ? "চলছে..." : "📄 PDF"}
            </button>
            <button
              onClick={handleAssignBooths}
              disabled={assigning}
              className="px-4 py-2 text-sm font-semibold rounded-md bg-zinc-800 text-white hover:bg-zinc-900 disabled:opacity-50"
            >
              {assigning ? "চলছে..." : "বুথ নির্ধারণ করুন"}
            </button>
          </div>
        )}
      </div>

      {exportError && (
        <div className="p-3 rounded-sm text-sm font-medium bg-red-50 text-red-700 border border-red-200">
          {exportError}
        </div>
      )}

      {assignMessage && (
        <div
          className={`p-3 rounded-sm text-sm font-medium ${
            assignMessage.startsWith("Error")
              ? "bg-red-50 text-red-700 border border-red-200"
              : "bg-emerald-50 text-emerald-700 border border-emerald-200"
          }`}
        >
          {assignMessage}
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        {cards.map((c) => (
          <div
            key={c.label}
            className={`relative overflow-hidden rounded-xl bg-gradient-to-br ${c.color} p-4 text-white shadow-sm`}
          >
            <p className="text-xs font-medium text-white/80 uppercase tracking-wider">{c.label}</p>
            <p className="text-2xl font-bold mt-1">{c.value.toLocaleString()}</p>
            <div className="absolute -right-3 -bottom-3 w-16 h-16 rounded-full bg-white/10" />
          </div>
        ))}
      </div>

      <div className="bg-white rounded-xl border border-zinc-100 overflow-hidden shadow-sm dark:bg-zinc-900 dark:border-zinc-800">
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead>
              <tr className="bg-zinc-50 dark:bg-zinc-800/50">
                {["বুথ", "পাসিং ইয়ার", "নির্ধারিত সংখ্যা", "ব্যাজ দিয়েছে", "ক্রেস্ট দিয়েছে", "অগ্রগতি"].map((col) => (
                  <th key={col} className="px-4 py-3 text-xs font-semibold text-zinc-500 dark:text-zinc-400 whitespace-nowrap">
                    {col}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800">
              {stats.boothStats.map((b, i) => {
                const pct = b.assigned > 0 ? Math.round((b.badgeGiven / b.assigned) * 100) : 0;
                return (
                  <tr key={b.booth} className={i % 2 === 1 ? "bg-zinc-50/50 dark:bg-zinc-800/20" : ""}>
                    <td className="px-4 py-3 whitespace-nowrap font-semibold text-zinc-800 dark:text-zinc-100">বুথ {b.booth}</td>
                    <td className="px-4 py-3 whitespace-nowrap text-zinc-700 dark:text-zinc-300">
                      {b.fromYear != null && b.toYear != null ? `${b.fromYear} – ${b.toYear}` : "-"}
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap text-zinc-700 dark:text-zinc-300">{b.assigned}</td>
                    <td className="px-4 py-3 whitespace-nowrap text-zinc-700 dark:text-zinc-300">{b.badgeGiven}</td>
                    <td className="px-4 py-3 whitespace-nowrap text-zinc-700 dark:text-zinc-300">{b.crestGiven}</td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <div className="w-32 h-2 rounded-full bg-zinc-100 dark:bg-zinc-800 overflow-hidden">
                        <div className="h-full bg-emerald-500" style={{ width: `${pct}%` }} />
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {isAdmin && (
        <div className="bg-white rounded-xl border border-zinc-100 shadow-sm dark:bg-zinc-900 dark:border-zinc-800 p-5 space-y-4">
          <div className="flex items-center justify-between flex-wrap gap-2">
            <div>
              <h2 className="text-base font-bold text-zinc-900 dark:text-zinc-100">কাস্টম রিপোর্ট</h2>
              <p className="text-xs text-zinc-400 dark:text-zinc-500 mt-0.5">
                যেকোনো ফিল্টার দিয়ে তালিকা বানান — জমা নিয়েছে/নেয়নি, বুথ, অতিথি ইত্যাদি
              </p>
            </div>
            <button
              onClick={loadFullList}
              disabled={fullListLoading}
              className="px-3 py-1.5 text-xs font-semibold rounded-md border border-zinc-200 text-zinc-600 hover:bg-zinc-50 disabled:opacity-50 dark:border-zinc-700 dark:text-zinc-300"
            >
              {fullListLoading ? "লোড হচ্ছে..." : "🔄 রিফ্রেশ"}
            </button>
          </div>

          {fullListError && (
            <div className="p-3 rounded-sm text-sm font-medium bg-red-50 text-red-700 border border-red-200">
              {fullListError}
            </div>
          )}

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div>
              <label className="block text-xs font-semibold text-zinc-500 mb-1">ব্যাজ</label>
              <select
                value={filters.badge}
                onChange={(e) => setFilters((f) => ({ ...f, badge: e.target.value as YesNoAll }))}
                className="w-full text-sm px-3 py-2 border border-zinc-200 rounded-md bg-white dark:bg-zinc-800 dark:border-zinc-700"
              >
                <option value="ALL">সবাই</option>
                <option value="YES">নিয়েছে</option>
                <option value="NO">নেয়নি</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-zinc-500 mb-1">ক্রেস্ট</label>
              <select
                value={filters.crest}
                onChange={(e) => setFilters((f) => ({ ...f, crest: e.target.value as YesNoAll }))}
                className="w-full text-sm px-3 py-2 border border-zinc-200 rounded-md bg-white dark:bg-zinc-800 dark:border-zinc-700"
              >
                <option value="ALL">সবাই</option>
                <option value="YES">নিয়েছে</option>
                <option value="NO">নেয়নি</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-zinc-500 mb-1">অতিথি</label>
              <select
                value={filters.guest}
                onChange={(e) => setFilters((f) => ({ ...f, guest: e.target.value as YesNoAll }))}
                className="w-full text-sm px-3 py-2 border border-zinc-200 rounded-md bg-white dark:bg-zinc-800 dark:border-zinc-700"
              >
                <option value="ALL">সবাই</option>
                <option value="YES">আছে</option>
                <option value="NO">নেই</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-zinc-500 mb-1">বুথ</label>
              <select
                value={filters.booth}
                onChange={(e) =>
                  setFilters((f) => ({ ...f, booth: e.target.value === "ALL" ? "ALL" : Number(e.target.value) }))
                }
                className="w-full text-sm px-3 py-2 border border-zinc-200 rounded-md bg-white dark:bg-zinc-800 dark:border-zinc-700"
              >
                <option value="ALL">সবগুলো</option>
                {[1, 2, 3, 4, 5].map((b) => (
                  <option key={b} value={b}>
                    বুথ {b}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="flex items-center justify-between flex-wrap gap-2">
            <p className="text-sm text-zinc-500 dark:text-zinc-400">
              ফলাফল: <span className="font-semibold text-zinc-800 dark:text-zinc-100">{filteredList.length} জন</span>
              {" "}({filterDescription()})
            </p>
            <div className="flex gap-2">
              <button
                onClick={() => setFilters(DEFAULT_FILTERS)}
                className="px-3 py-1.5 text-xs font-semibold rounded-md border border-zinc-200 text-zinc-600 hover:bg-zinc-50 dark:border-zinc-700 dark:text-zinc-300"
              >
                ফিল্টার মুছুন
              </button>
              <button
                onClick={handleExportCustomExcel}
                disabled={filteredList.length === 0}
                className="px-3 py-1.5 text-xs font-semibold rounded-md bg-emerald-600 text-white hover:bg-emerald-700 disabled:opacity-50"
              >
                📊 Excel
              </button>
              <button
                onClick={handleExportCustomPDF}
                disabled={filteredList.length === 0}
                className="px-3 py-1.5 text-xs font-semibold rounded-md bg-zinc-700 text-white hover:bg-zinc-800 disabled:opacity-50"
              >
                📄 PDF
              </button>
            </div>
          </div>

          <div className="border border-zinc-100 dark:border-zinc-800 rounded-lg overflow-hidden">
            <div className="overflow-auto max-h-80">
              <table className="w-full text-sm text-left">
                <thead className="sticky top-0">
                  <tr className="bg-zinc-50 dark:bg-zinc-800/50">
                    {reportColumns.map((col) => (
                      <th key={col} className="px-3 py-2 text-xs font-semibold text-zinc-500 dark:text-zinc-400 whitespace-nowrap">
                        {col}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800">
                  {filteredList.length === 0 ? (
                    <tr>
                      <td colSpan={reportColumns.length} className="px-3 py-8 text-center text-sm text-zinc-400">
                        {fullList === null ? "তালিকা লোড হচ্ছে..." : "কিছু পাওয়া যায়নি"}
                      </td>
                    </tr>
                  ) : (
                    toReportRows(filteredList).map((row, i) => (
                      <tr key={i} className={i % 2 === 1 ? "bg-zinc-50/50 dark:bg-zinc-800/20" : ""}>
                        {row.map((cell, j) => (
                          <td key={j} className="px-3 py-2 whitespace-nowrap text-zinc-700 dark:text-zinc-300">
                            {cell}
                          </td>
                        ))}
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
