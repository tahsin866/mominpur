"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import DonationReceipt from "./receipt";

interface Donation {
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
  status: string;
  submittedAt: string;
  approvedAt?: string;
}

type FilterStatus = "" | "PENDING" | "APPROVED" | "REJECTED";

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

const STATUS: Record<string, { label: string; badge: string }> = {
  APPROVED: { label: "Approved", badge: "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-400" },
  PENDING: { label: "Pending", badge: "bg-amber-50 text-amber-700 dark:bg-amber-950/40 dark:text-amber-400" },
  REJECTED: { label: "Rejected", badge: "bg-red-50 text-red-600 dark:bg-red-950/40 dark:text-red-400" },
};

export default function DonationsPage() {
  const router = useRouter();
  const [authorized, setAuthorized] = useState(false);
  const [donations, setDonations] = useState<Donation[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [filterStatus, setFilterStatus] = useState<FilterStatus>("");
  const [busyId, setBusyId] = useState<number | null>(null);
  const [receiptDonation, setReceiptDonation] = useState<Donation | null>(null);

  useEffect(() => {
    const token = getToken();
    if (!token) {
      router.push("/login");
      return;
    }
    setAuthorized(true);

    fetch("/api/donations/all", { headers: authHeaders() })
      .then((r) => {
        if (!r.ok) throw new Error("Failed to load donations");
        return r.json();
      })
      .then((data: Donation[]) => {
        setDonations(Array.isArray(data) ? data : []);
      })
      .catch((err: unknown) => setError(err instanceof Error ? err.message : "Failed to load data"))
      .finally(() => setLoading(false));
  }, [router]);

  const filtered = useMemo(
    () => (filterStatus ? donations.filter((d) => d.status === filterStatus) : donations),
    [donations, filterStatus]
  );

  const summary = useMemo(() => {
    const approved = donations.filter((d) => d.status === "APPROVED");
    const pending = donations.filter((d) => d.status === "PENDING");
    return {
      totalApproved: approved.reduce((s, d) => s + (d.paidAmount ?? 0), 0),
      approvedCount: approved.length,
      pendingCount: pending.length,
      totalCount: donations.length,
    };
  }, [donations]);

  const handleStatus = async (id: number, status: "APPROVED" | "REJECTED") => {
    setBusyId(id);
    try {
      const res = await fetch(`/api/donations/${id}/status?status=${status}`, {
        method: "PATCH",
        headers: authHeaders(),
      });
      if (!res.ok) throw new Error("Status update failed");
      setDonations((prev) => prev.map((d) => (d.id === id ? { ...d, status } : d)));
    } catch (err: unknown) {
      alert(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setBusyId(null);
    }
  };

  if (!authorized || loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="flex flex-col items-center gap-3">
          <div className="w-8 h-8 border-2 border-emerald-200 border-t-emerald-600 rounded-full animate-spin" />
          <p className="text-sm text-zinc-400 dark:text-zinc-500">Loading donations...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-4 text-sm text-red-600 bg-red-50 border border-red-200 rounded-xl dark:bg-red-950/30 dark:border-red-900/50 dark:text-red-400">
        {error}
      </div>
    );
  }

  const filters: { key: FilterStatus; label: string }[] = [
    { key: "", label: "All" },
    { key: "PENDING", label: "Pending" },
    { key: "APPROVED", label: "Approved" },
    { key: "REJECTED", label: "Rejected" },
  ];

  return (
    <div className="space-y-5">
      {/* Header */}
      <div>
        <h1 className="text-xl font-bold text-zinc-900 dark:text-zinc-100">Donations</h1>
        <p className="text-sm text-zinc-400 dark:text-zinc-500 mt-0.5">
          Extra donations submitted by students, alumni, and well-wishers
        </p>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="relative overflow-hidden rounded-xl bg-gradient-to-br from-emerald-500 to-emerald-600 p-4 text-white shadow-sm">
          <p className="text-xs font-medium text-white/80 uppercase tracking-wider">Total Approved Donations</p>
          <p className="text-2xl font-bold mt-1">{summary.totalApproved.toLocaleString()} <span className="text-sm font-normal">BDT</span></p>
          <div className="absolute -right-3 -bottom-3 w-16 h-16 rounded-full bg-white/10" />
        </div>
        <div className="relative overflow-hidden rounded-xl bg-gradient-to-br from-teal-500 to-cyan-500 p-4 text-white shadow-sm">
          <p className="text-xs font-medium text-white/80 uppercase tracking-wider">Approved Count</p>
          <p className="text-2xl font-bold mt-1">{summary.approvedCount.toLocaleString()}</p>
          <div className="absolute -right-3 -bottom-3 w-16 h-16 rounded-full bg-white/10" />
        </div>
        <div className="relative overflow-hidden rounded-xl bg-gradient-to-br from-amber-500 to-orange-500 p-4 text-white shadow-sm">
          <p className="text-xs font-medium text-white/80 uppercase tracking-wider">Pending Review</p>
          <p className="text-2xl font-bold mt-1">{summary.pendingCount.toLocaleString()}</p>
          <div className="absolute -right-3 -bottom-3 w-16 h-16 rounded-full bg-white/10" />
        </div>
        <div className="relative overflow-hidden rounded-xl bg-gradient-to-br from-blue-500 to-blue-600 p-4 text-white shadow-sm">
          <p className="text-xs font-medium text-white/80 uppercase tracking-wider">Total Submissions</p>
          <p className="text-2xl font-bold mt-1">{summary.totalCount.toLocaleString()}</p>
          <div className="absolute -right-3 -bottom-3 w-16 h-16 rounded-full bg-white/10" />
        </div>
      </div>

      {/* Filter tabs */}
      <div className="flex gap-2">
        {filters.map((f) => (
          <button
            key={f.key}
            onClick={() => setFilterStatus(f.key)}
            className={`px-3 py-1.5 text-xs font-semibold rounded-full border transition-colors ${
              filterStatus === f.key
                ? "bg-emerald-100 border-emerald-300 text-emerald-700 dark:bg-emerald-950/40 dark:border-emerald-800 dark:text-emerald-400"
                : "bg-white border-zinc-200 text-zinc-600 hover:bg-zinc-50 dark:bg-zinc-800 dark:border-zinc-700 dark:text-zinc-300"
            }`}
          >
            {f.label}
          </button>
        ))}
      </div>

      {/* Table */}
      <div className="bg-white rounded-xl border border-zinc-100 overflow-hidden shadow-sm dark:bg-zinc-900 dark:border-zinc-800">
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead>
              <tr className="bg-zinc-50 dark:bg-zinc-800/50">
                {["Donor Name", "Phone", "Study Period", "Bank Account", "Amount", "Status", "Action"].map((col) => (
                  <th key={col} className="px-4 py-3 text-xs font-semibold text-zinc-500 dark:text-zinc-400 whitespace-nowrap">
                    {col}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-12 text-center text-sm text-zinc-400 dark:text-zinc-500">
                    No donations found
                  </td>
                </tr>
              ) : (
                filtered.map((d, i) => {
                  const meta = STATUS[d.status] || STATUS.PENDING;
                  return (
                    <tr key={d.id} className={i % 2 === 1 ? "bg-zinc-50/50 dark:bg-zinc-800/20" : ""}>
                      <td className="px-4 py-3 whitespace-nowrap text-zinc-700 dark:text-zinc-300">{d.name || "-"}</td>
                      <td className="px-4 py-3 whitespace-nowrap text-zinc-700 dark:text-zinc-300">{d.phone || "-"}</td>
                      <td className="px-4 py-3 whitespace-nowrap text-zinc-700 dark:text-zinc-300">
                        {d.studyFrom || "-"} - {d.studyTo || "-"}
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap text-zinc-700 dark:text-zinc-300">
                        {d.bankHolderName ? `${d.bankHolderName} (${d.bankName})` : "-"}
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap font-semibold text-zinc-800 dark:text-zinc-100">
                        {d.paidAmount != null ? `${d.paidAmount.toLocaleString()} BDT` : "-"}
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold ${meta.badge}`}>
                          {meta.label}
                        </span>
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        {d.status === "PENDING" ? (
                          <div className="flex gap-2">
                            <button
                              onClick={() => handleStatus(d.id, "APPROVED")}
                              disabled={busyId === d.id}
                              className="px-2.5 py-1 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-md transition-colors disabled:opacity-50"
                            >
                              Approve
                            </button>
                            <button
                              onClick={() => handleStatus(d.id, "REJECTED")}
                              disabled={busyId === d.id}
                              className="px-2.5 py-1 text-xs font-semibold text-white bg-red-600 hover:bg-red-700 rounded-md transition-colors disabled:opacity-50"
                            >
                              Reject
                            </button>
                          </div>
                        ) : d.status === "APPROVED" ? (
                          <button
                            onClick={() => setReceiptDonation(d)}
                            className="px-2.5 py-1 text-xs font-semibold text-white bg-zinc-700 hover:bg-zinc-800 rounded-md transition-colors"
                          >
                            রশিদ
                          </button>
                        ) : (
                          <span className="text-xs text-zinc-400">-</span>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {receiptDonation && (
        <DonationReceipt donation={receiptDonation} onClose={() => setReceiptDonation(null)} />
      )}
    </div>
  );
}
