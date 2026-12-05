"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

interface Staff {
  id: number;
  name: string;
  email: string;
  role: string;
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

export default function StaffPage() {
  const router = useRouter();
  const [authorized, setAuthorized] = useState(false);
  const [staff, setStaff] = useState<Staff[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState("VOLUNTEER");
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState("");
  const [busyId, setBusyId] = useState<number | null>(null);

  const loadStaff = () => {
    fetch("/api/auth/staff", { headers: authHeaders() })
      .then((r) => {
        if (!r.ok) throw new Error("Failed to load staff list");
        return r.json();
      })
      .then((data: Staff[]) => setStaff(Array.isArray(data) ? data : []))
      .catch((err: unknown) => setError(err instanceof Error ? err.message : "Failed to load data"))
      .finally(() => setLoading(false));
  };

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
    loadStaff();
  }, [router]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError("");
    setSubmitting(true);
    try {
      const res = await fetch("/api/auth/staff", {
        method: "POST",
        headers: { ...authHeaders(), "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, password, role }),
      });
      const text = await res.text();
      if (!res.ok) throw new Error(text || "তৈরি করা যায়নি");
      setName("");
      setEmail("");
      setPassword("");
      setRole("VOLUNTEER");
      loadStaff();
    } catch (err: unknown) {
      setFormError(err instanceof Error ? err.message : "সমস্যা হয়েছে");
    } finally {
      setSubmitting(false);
    }
  };

  const handleRoleChange = async (id: number, newRole: string) => {
    setBusyId(id);
    try {
      const res = await fetch(`/api/auth/staff/${id}`, {
        method: "PATCH",
        headers: { ...authHeaders(), "Content-Type": "application/json" },
        body: JSON.stringify({ role: newRole }),
      });
      if (!res.ok) throw new Error("Role update failed");
      setStaff((prev) => prev.map((s) => (s.id === id ? { ...s, role: newRole } : s)));
    } catch (err: unknown) {
      alert(err instanceof Error ? err.message : "সমস্যা হয়েছে");
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async (id: number) => {
    if (!confirm("এই অ্যাকাউন্টটি মুছে ফেলতে চান?")) return;
    setBusyId(id);
    try {
      const res = await fetch(`/api/auth/staff/${id}`, { method: "DELETE", headers: authHeaders() });
      if (!res.ok) throw new Error("Delete failed");
      setStaff((prev) => prev.filter((s) => s.id !== id));
    } catch (err: unknown) {
      alert(err instanceof Error ? err.message : "সমস্যা হয়েছে");
    } finally {
      setBusyId(null);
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

  if (error) {
    return (
      <div className="p-4 text-sm text-red-600 bg-red-50 border border-red-200 rounded-xl dark:bg-red-950/30 dark:border-red-900/50 dark:text-red-400">
        {error}
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl font-bold text-zinc-900 dark:text-zinc-100">স্টাফ ব্যবস্থাপনা</h1>
        <p className="text-sm text-zinc-400 dark:text-zinc-500 mt-0.5">
          Admin ও Volunteer (বুথ পরিচালনাকারী) অ্যাকাউন্ট তৈরি ও পরিচালনা করুন
        </p>
      </div>

      {/* Create form */}
      <form
        onSubmit={handleCreate}
        className="bg-white rounded-xl border border-zinc-100 p-4 shadow-sm dark:bg-zinc-900 dark:border-zinc-800 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 items-end"
      >
        <div>
          <label className="block text-xs font-semibold text-zinc-500 mb-1">নাম</label>
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
            className="w-full text-sm px-3 py-2 border border-zinc-200 rounded-md bg-white dark:bg-zinc-800 dark:border-zinc-700"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-zinc-500 mb-1">ইউজারনেম/ইমেইল</label>
          <input
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            className="w-full text-sm px-3 py-2 border border-zinc-200 rounded-md bg-white dark:bg-zinc-800 dark:border-zinc-700"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-zinc-500 mb-1">পাসওয়ার্ড</label>
          <input
            type="text"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            className="w-full text-sm px-3 py-2 border border-zinc-200 rounded-md bg-white dark:bg-zinc-800 dark:border-zinc-700"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-zinc-500 mb-1">Role</label>
          <select
            value={role}
            onChange={(e) => setRole(e.target.value)}
            className="w-full text-sm px-3 py-2 border border-zinc-200 rounded-md bg-white dark:bg-zinc-800 dark:border-zinc-700"
          >
            <option value="VOLUNTEER">VOLUNTEER</option>
            <option value="ADMIN">ADMIN</option>
          </select>
        </div>
        <button
          type="submit"
          disabled={submitting}
          className="py-2 text-sm font-semibold rounded-md bg-emerald-600 text-white hover:bg-emerald-700 disabled:opacity-50"
        >
          {submitting ? "তৈরি হচ্ছে..." : "অ্যাকাউন্ট তৈরি করুন"}
        </button>
        {formError && (
          <p className="sm:col-span-2 lg:col-span-5 text-sm text-red-600">{formError}</p>
        )}
      </form>

      {/* List */}
      <div className="bg-white rounded-xl border border-zinc-100 overflow-hidden shadow-sm dark:bg-zinc-900 dark:border-zinc-800">
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead>
              <tr className="bg-zinc-50 dark:bg-zinc-800/50">
                {["নাম", "ইউজারনেম/ইমেইল", "Role", "Action"].map((col) => (
                  <th key={col} className="px-4 py-3 text-xs font-semibold text-zinc-500 dark:text-zinc-400 whitespace-nowrap">
                    {col}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800">
              {staff.map((s, i) => (
                <tr key={s.id} className={i % 2 === 1 ? "bg-zinc-50/50 dark:bg-zinc-800/20" : ""}>
                  <td className="px-4 py-3 whitespace-nowrap text-zinc-700 dark:text-zinc-300">{s.name}</td>
                  <td className="px-4 py-3 whitespace-nowrap text-zinc-700 dark:text-zinc-300">{s.email}</td>
                  <td className="px-4 py-3 whitespace-nowrap">
                    <select
                      value={s.role}
                      disabled={busyId === s.id}
                      onChange={(e) => handleRoleChange(s.id, e.target.value)}
                      className="text-xs px-2 py-1 border border-zinc-200 rounded-md bg-white dark:bg-zinc-800 dark:border-zinc-700"
                    >
                      <option value="VOLUNTEER">VOLUNTEER</option>
                      <option value="ADMIN">ADMIN</option>
                      <option value="USER">USER</option>
                    </select>
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap">
                    <button
                      onClick={() => handleDelete(s.id)}
                      disabled={busyId === s.id}
                      className="px-2.5 py-1 text-xs font-semibold text-white bg-red-600 hover:bg-red-700 rounded-md transition-colors disabled:opacity-50"
                    >
                      মুছুন
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
