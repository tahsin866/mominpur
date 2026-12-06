"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useLang } from "@/lib/i18n/LanguageProvider";
import { apiHeaders } from "@/lib/i18n/api";
import { locationEn } from "@/lib/i18n/location-en";
import { LocalizedText } from "@/lib/i18n/LocalizedText";

interface ThanaData {
  id: number;
  thanaName: string;
  thana: string;
}

interface DistrictData {
  desId: number;
  desname: string;
  district: string;
  thanas: ThanaData[];
}

interface DivisionData {
  id: number;
  dname: string;
  division: string;
  districts: DistrictData[];
}

interface BankAccount {
  id: string;
  holderName: string;
  accountType: string;
  bankName: string;
  branch: string;
  accountNumber: string;
  routingNumber: string | null;
}

export default function DonationPage() {
  const { t, fmt, href, locale } = useLang();

  const loc = (level: "division" | "district" | "thana", bn: string) =>
    locale === "en" ? locationEn(level, bn) : bn;

  const [donorName, setDonorName] = useState("");
  const [donorPhone, setDonorPhone] = useState("");
  const [amount, setAmount] = useState("");

  const [form, setForm] = useState({ studyFrom: "", studyTo: "", addressDetails: "" });

  const [divisions, setDivisions] = useState<DivisionData[]>([]);
  const [divisionsLoading, setDivisionsLoading] = useState(true);
  const [divId, setDivId] = useState("");
  const [distId, setDistId] = useState("");
  const [thanaId, setThanaId] = useState("");
  const [isForeign, setIsForeign] = useState(false);
  const [foreignCountry, setForeignCountry] = useState("");
  const [foreignAddressDetails, setForeignAddressDetails] = useState("");

  const [banks, setBanks] = useState<BankAccount[]>([]);
  const [banksLoading, setBanksLoading] = useState(true);
  const [selectedBankId, setSelectedBankId] = useState("");

  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [errorField, setErrorField] = useState("");

  const startYear = 1963;
  const currentYear = 2026;
  const years = Array.from({ length: currentYear - startYear + 1 }, (_, i) => currentYear - i);

  const COUNTRIES = [
    "Afghanistan", "Algeria", "Argentina", "Australia", "Bahrain", "Belgium",
    "Brazil", "Brunei", "Cambodia", "Canada", "China", "Cyprus", "Denmark",
    "Egypt", "Finland", "France", "Germany", "Ghana", "Greece", "Hungary",
    "India", "Indonesia", "Iran", "Iraq", "Ireland", "Italy", "Japan",
    "Jordan", "Kazakhstan", "Kenya", "Kuwait", "Lebanon", "Libya", "Malaysia",
    "Maldives", "Morocco", "Myanmar", "Nepal", "Netherlands", "New Zealand",
    "Nigeria", "Norway", "Oman", "Pakistan", "Palestine", "Philippines", "Poland",
    "Qatar", "Romania", "Russia", "Saudi Arabia", "Singapore", "Somalia", "South Africa",
    "South Korea", "Spain", "Sri Lanka", "Sudan", "Sweden", "Switzerland",
    "Syria", "Taiwan", "Tanzania", "Thailand", "Tunisia", "Turkey", "UAE",
    "Uganda", "United Kingdom", "United States", "Uzbekistan", "Vietnam", "Yemen",
  ];

  useEffect(() => {
    fetch(`/api/location/divisions`, { headers: apiHeaders(locale) })
      .then((r) => {
        if (!r.ok) throw new Error("Failed to load divisions");
        return r.json();
      })
      .then((data) => setDivisions(data))
      .catch((err) => console.error("Failed to load divisions", err))
      .finally(() => setDivisionsLoading(false));
  }, [locale]);

  useEffect(() => {
    fetch(`/api/donations/bank-accounts`, { headers: apiHeaders(locale) })
      .then((r) => {
        if (!r.ok) throw new Error("Failed to load bank accounts");
        return r.json();
      })
      .then((data: BankAccount[]) => setBanks(Array.isArray(data) ? data : []))
      .catch((err) => console.error("Failed to load bank accounts", err))
      .finally(() => setBanksLoading(false));
  }, [locale]);

  const districts = divisions.find((d) => String(d.id) === divId)?.districts || [];
  const thanas = districts.find((d) => String(d.desId) === distId)?.thanas || [];

  const handlePhoneChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    if (value === "" || /^\+?\d*$/.test(value)) {
      setDonorPhone(value);
    }
  };

  const showError = (msg: string, fieldId: string) => {
    setMessage("Error: " + msg);
    setErrorField(fieldId);
    setLoading(false);
    setTimeout(() => {
      document.getElementById("form-message")?.scrollIntoView({ behavior: "smooth", block: "center" });
    }, 100);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setMessage("");
    setErrorField("");

    if (!donorName.trim()) {
      showError(t.donation.errNameRequired, "field-donorName");
      return;
    }
    if (!donorPhone.trim()) {
      showError(t.donation.errPhoneRequired, "field-donorPhone");
      return;
    }
    if (!/^\+?\d{11,}$/.test(donorPhone.trim())) {
      showError(t.donation.errPhoneMinLength, "field-donorPhone");
      return;
    }
    if (form.studyFrom && form.studyTo && Number(form.studyTo) < Number(form.studyFrom)) {
      showError(fmt(t.donation.errStudyRange, { from: form.studyFrom, to: form.studyTo }), "field-studyTo");
      return;
    }
    if (!selectedBankId) {
      showError(t.donation.errBankRequired, "field-bank");
      return;
    }
    if (!amount || Number(amount) <= 0) {
      showError(t.donation.errAmountRequired, "field-amount");
      return;
    }

    const payload = {
      name: donorName.trim(),
      phone: donorPhone.trim(),
      studyFrom: form.studyFrom,
      studyTo: form.studyTo,
      division: isForeign ? "" : divisions.find((d) => String(d.id) === divId)?.division || "",
      district: isForeign ? "" : districts.find((d) => String(d.desId) === distId)?.district || "",
      thana: isForeign ? "" : thanas.find((t) => String(t.id) === thanaId)?.thana || "",
      addressDetails: isForeign ? foreignAddressDetails : form.addressDetails,
      country: isForeign ? foreignCountry : "",
      bankAccountId: selectedBankId,
      paidAmount: Number(amount),
    };

    try {
      const res = await fetch(`/api/donations/submit`, {
        method: "POST",
        headers: { ...apiHeaders(locale), "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const contentType = res.headers.get("content-type");
      let data: string | Record<string, unknown>;
      if (contentType && contentType.includes("application/json")) {
        data = await res.json();
      } else {
        data = await res.text();
      }

      if (!res.ok) {
        const errMsg = typeof data === "string" ? data : t.donation.errGeneric;
        showError(errMsg, "form-message");
        return;
      }

      setMessage(t.donation.success);
      setTimeout(() => {
        document.getElementById("form-message")?.scrollIntoView({ behavior: "smooth", block: "center" });
      }, 100);
      setDonorName("");
      setDonorPhone("");
      setAmount("");
      setForm({ studyFrom: "", studyTo: "", addressDetails: "" });
      setDivId("");
      setDistId("");
      setThanaId("");
      setIsForeign(false);
      setForeignCountry("");
      setForeignAddressDetails("");
      setSelectedBankId("");
    } catch (err) {
      const msg = err instanceof Error && err.message ? err.message : t.donation.errNetwork;
      setMessage("Error: " + msg);
      setTimeout(() => {
        document.getElementById("form-message")?.scrollIntoView({ behavior: "smooth", block: "center" });
      }, 100);
    } finally {
      setLoading(false);
    }
  };

  const inputClass = (fieldId?: string) =>
    "w-full text-base px-3 py-2 border rounded-sm bg-white focus:outline-none focus:ring-1 focus:ring-emerald-500" +
    (fieldId && errorField === fieldId ? " border-red-500 bg-red-50 ring-1 ring-red-500" : "");

  return (
    <div className="flex flex-col min-h-screen font-sans antialiased" style={{ backgroundColor: "#FFFFFF", color: "#064E3B" }}>
      <main className="flex-1 max-w-3xl w-full mx-auto px-4 py-10">
        <div className="p-4 sm:p-6 md:p-10" style={{ backgroundColor: "#FFFFFF", border: "1px solid rgba(10,61,42,0.15)" }}>
          <div className="mb-8">
            <h2 className="text-xl font-bold" style={{ color: "#064E3B" }}>
              {t.donation.title}
            </h2>
            <p className="text-lg mt-1" style={{ color: "#6B7280" }}>
              <LocalizedText text={t.donation.subtitle} />
            </p>
          </div>

          {message && (
            <div
              id="form-message"
              className={`mb-6 p-3 rounded-sm text-lg font-medium ${message.startsWith("Error")
                ? "bg-red-50 text-red-700 border border-red-200"
                : "bg-emerald-50 text-emerald-700 border border-emerald-200"
                }`}
            >
              {message}
            </div>
          )}

          <form className="space-y-6" onSubmit={handleSubmit}>
            {/* 1. Donor Info */}
            <div className="space-y-3">
              <h3 className="text-lg font-bold border-b pb-1" style={{ color: "#0A3D2A", borderColor: "rgba(10,61,42,0.15)" }}>
                <LocalizedText text={t.donation.sectionDonorInfo} />
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm sm:text-base font-semibold uppercase tracking-wider mb-1" style={{ color: "#6B7280" }}>
                    <LocalizedText text={t.donation.labelDonorName} /> *
                  </label>
                  <input
                    id="field-donorName"
                    type="text"
                    value={donorName}
                    onChange={(e) => setDonorName(e.target.value)}
                    placeholder={t.donation.placeholderDonorName}
                    className={inputClass("field-donorName")}
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm sm:text-base font-semibold uppercase tracking-wider mb-1" style={{ color: "#6B7280" }}>
                    <LocalizedText text={t.donation.labelDonorPhone} /> *
                  </label>
                  <input
                    id="field-donorPhone"
                    type="tel"
                    value={donorPhone}
                    onChange={handlePhoneChange}
                    placeholder="01XXXXXXXXX"
                    className={inputClass("field-donorPhone")}
                    required
                  />
                </div>
              </div>
            </div>

            {/* 2. Study Info */}
            <div className="space-y-3">
              <h3 className="text-lg font-bold border-b pb-1" style={{ color: "#0A3D2A", borderColor: "rgba(10,61,42,0.15)" }}>
                <LocalizedText text={t.donation.sectionStudy} />
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm sm:text-base font-semibold uppercase tracking-wider mb-1" style={{ color: "#6B7280" }}>
                    <LocalizedText text={t.donation.labelStudyFrom} /> *
                  </label>
                  <select
                    value={form.studyFrom}
                    onChange={(e) => setForm((prev) => ({ ...prev, studyFrom: e.target.value }))}
                    className={inputClass()}
                    required
                  >
                    <option value="">{t.donation.placeholderStudyFrom}</option>
                    {years.map((y) => (
                      <option key={y} value={y}>{y}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-sm sm:text-base font-semibold uppercase tracking-wider mb-1" style={{ color: "#6B7280" }}>
                    <LocalizedText text={t.donation.labelStudyTo} /> *
                  </label>
                  <select
                    id="field-studyTo"
                    value={form.studyTo}
                    onChange={(e) => setForm((prev) => ({ ...prev, studyTo: e.target.value }))}
                    className={inputClass("field-studyTo")}
                    required
                  >
                    <option value="">{t.donation.placeholderStudyTo}</option>
                    {years.map((y) => (
                      <option key={y} value={y}>{y}</option>
                    ))}
                  </select>
                </div>
              </div>
            </div>

            {/* 3. Address */}
            <div className="space-y-3">
              <div className="flex items-center justify-between border-b pb-1" style={{ borderColor: "rgba(10,61,42,0.15)" }}>
                <h3 className="text-lg font-bold" style={{ color: "#0A3D2A" }}>
                  <LocalizedText text={t.donation.sectionAddress} />
                </h3>
                <label className="flex items-center gap-2 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={isForeign}
                    onChange={(e) => {
                      const checked = e.target.checked;
                      setIsForeign(checked);
                      if (checked) {
                        setDivId("");
                        setDistId("");
                        setThanaId("");
                        setForm((prev) => ({ ...prev, addressDetails: "" }));
                      } else {
                        setForeignCountry("");
                        setForeignAddressDetails("");
                      }
                    }}
                    className="w-4 h-4 accent-emerald-700 rounded"
                  />
                  <span className="text-sm font-medium" style={{ color: "#064E3B" }}>
                    <LocalizedText text={t.donation.labelIsForeign} />
                  </span>
                </label>
              </div>

              {isForeign ? (
                <div className="space-y-4 p-4 rounded-sm" style={{ backgroundColor: "#F0FDF4", border: "1px solid rgba(10,61,42,0.15)" }}>
                  <p className="text-sm font-semibold" style={{ color: "#064E3B" }}>
                    <LocalizedText text={t.donation.labelForeignAddress} />
                  </p>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm sm:text-base font-semibold uppercase tracking-wider mb-1" style={{ color: "#6B7280" }}>
                        <LocalizedText text={t.donation.labelCountry} /> *
                      </label>
                      <select
                        value={foreignCountry}
                        onChange={(e) => setForeignCountry(e.target.value)}
                        className={inputClass()}
                        required
                      >
                        <option value="">{t.donation.selectCountry}</option>
                        {COUNTRIES.map((c) => (
                          <option key={c} value={c}>{c}</option>
                        ))}
                      </select>
                    </div>
                  </div>
                  <div>
                    <label className="block text-sm sm:text-base font-semibold uppercase tracking-wider mb-1" style={{ color: "#6B7280" }}>
                      <LocalizedText text={t.donation.labelForeignAddressDetails} /> *
                    </label>
                    <textarea
                      value={foreignAddressDetails}
                      onChange={(e) => setForeignAddressDetails(e.target.value)}
                      rows={3}
                      placeholder={t.donation.placeholderForeignAddress}
                      className={inputClass()}
                      required
                    ></textarea>
                  </div>
                </div>
              ) : (
                <>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div>
                      <label className="block text-sm sm:text-base font-semibold uppercase tracking-wider mb-1" style={{ color: "#6B7280" }}>
                        <LocalizedText text={t.donation.labelDivision} /> *
                      </label>
                      <select
                        value={divId}
                        onChange={(e) => {
                          setDivId(e.target.value);
                          setDistId("");
                          setThanaId("");
                        }}
                        className={inputClass()}
                        required
                      >
                        <option value="">{divisionsLoading ? t.common.loading : t.donation.selectDivision}</option>
                        {divisions.map((d) => (
                          <option key={d.id} value={d.id}>{loc("division", d.division)}</option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-sm sm:text-base font-semibold uppercase tracking-wider mb-1" style={{ color: "#6B7280" }}>
                        <LocalizedText text={t.donation.labelDistrict} /> *
                      </label>
                      <select
                        value={distId}
                        onChange={(e) => {
                          setDistId(e.target.value);
                          setThanaId("");
                        }}
                        className={inputClass()}
                        disabled={!divId}
                        required
                      >
                        <option value="">{t.donation.selectDistrict}</option>
                        {districts.map((d) => (
                          <option key={d.desId} value={d.desId}>{loc("district", d.district)}</option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-sm sm:text-base font-semibold uppercase tracking-wider mb-1" style={{ color: "#6B7280" }}>
                        <LocalizedText text={t.donation.labelThana} /> *
                      </label>
                      <select
                        value={thanaId}
                        onChange={(e) => setThanaId(e.target.value)}
                        className={inputClass()}
                        disabled={!distId}
                        required
                      >
                        <option value="">{t.donation.selectThana}</option>
                        {thanas.map((t) => (
                          <option key={t.id} value={t.id}>{loc("thana", t.thana)}</option>
                        ))}
                      </select>
                    </div>
                  </div>
                  <div>
                    <label className="block text-sm sm:text-base font-semibold uppercase tracking-wider mb-1" style={{ color: "#6B7280" }}>
                      <LocalizedText text={t.donation.labelAddressDetails} /> *
                    </label>
                    <textarea
                      value={form.addressDetails}
                      onChange={(e) => setForm((prev) => ({ ...prev, addressDetails: e.target.value }))}
                      rows={2}
                      placeholder={t.donation.placeholderAddressDetails}
                      className={inputClass()}
                      required
                    ></textarea>
                  </div>
                </>
              )}
            </div>

            {/* 4. Bank selection + amount */}
            <div className="space-y-3">
              <h3 className="text-lg font-bold border-b pb-1" style={{ color: "#0A3D2A", borderColor: "rgba(10,61,42,0.15)" }}>
                <LocalizedText text={t.donation.sectionBank} />
              </h3>
              <div className="p-4 rounded-sm" style={{ backgroundColor: "#F0FDF4", border: "1px solid rgba(10,61,42,0.15)" }}>
                <p className="text-sm sm:text-base font-semibold mb-3" style={{ color: "#064E3B" }}>
                  <LocalizedText text={t.donation.bankInstruction} />
                </p>

                {banksLoading ? (
                  <p className="text-sm" style={{ color: "#6B7280" }}>{t.common.loading}</p>
                ) : banks.length === 0 ? (
                  <p className="text-sm text-red-600">{t.donation.errBanksLoadFailed}</p>
                ) : (
                  <div id="field-bank" className="space-y-2 mb-4">
                    {banks.map((b) => {
                      const selected = selectedBankId === b.id;
                      return (
                        <label
                          key={b.id}
                          className="flex items-start gap-3 p-3 rounded-sm cursor-pointer transition"
                          style={{
                            backgroundColor: "#FFFFFF",
                            border: selected ? "2px solid #0A3D2A" : "1px solid rgba(10,61,42,0.2)",
                          }}
                        >
                          <input
                            type="radio"
                            name="bankAccountId"
                            checked={selected}
                            onChange={() => setSelectedBankId(b.id)}
                            className="mt-1 w-4 h-4 accent-emerald-700 shrink-0"
                          />
                          <div className="min-w-0 text-sm sm:text-base">
                            <p className="font-bold" style={{ color: "#0A3D2A" }}>
                              {b.holderName} — {b.accountType === "CURRENT" ? t.donation.currentAccount : t.donation.savingsAccount}
                            </p>
                            <p style={{ color: "#6B7280" }}>
                              {t.donation.labelBankName}: <span style={{ color: "#064E3B" }}>{b.bankName}</span>
                              {" · "}
                              {t.donation.labelBranch}: <span style={{ color: "#064E3B" }}>{b.branch}</span>
                            </p>
                            <p style={{ color: "#6B7280" }}>
                              {t.donation.labelAccountNumber}: <span className="font-semibold" style={{ color: "#064E3B" }}>{b.accountNumber}</span>
                              {b.routingNumber && (
                                <>
                                  {" · "}
                                  {t.donation.labelRoutingNumber}: <span className="font-semibold" style={{ color: "#064E3B" }}>{b.routingNumber}</span>
                                </>
                              )}
                            </p>
                          </div>
                        </label>
                      );
                    })}
                  </div>
                )}

                <div>
                  <label className="block text-sm sm:text-base font-semibold uppercase tracking-wider mb-1" style={{ color: "#6B7280" }}>
                    <LocalizedText text={t.donation.labelAmount} /> *
                  </label>
                  <input
                    id="field-amount"
                    type="number"
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    placeholder={t.donation.placeholderAmount}
                    className={inputClass("field-amount")}
                    min="1"
                    required
                  />
                </div>
              </div>
            </div>

            <div className="pt-4 flex flex-col-reverse sm:flex-row justify-end gap-3">
              <Link
                href={href("/")}
                className="text-base font-semibold py-2.5 px-5 rounded-sm transition text-center"
                style={{ color: "#064E3B", backgroundColor: "#F3F4F6" }}
                onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = "#E5E7EB")}
                onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = "#F3F4F6")}
              >
                {t.donation.cancel}
              </Link>
              <button
                type="submit"
                disabled={loading}
                className="text-white text-base font-semibold py-2.5 px-6 rounded-sm hover:opacity-90 transition disabled:opacity-50"
                style={{ backgroundColor: "#0A3D2A" }}
              >
                {loading ? t.donation.submitting : t.donation.submit}
              </button>
            </div>
          </form>
        </div>
      </main>

      <footer className="py-6 text-center text-sm sm:text-base" style={{ borderTop: "1px solid rgba(10,61,42,0.15)", backgroundColor: "#FFFFFF", color: "#6B7280" }}>
        <p><LocalizedText text={t.donation.footer} /></p>
      </footer>
    </div>
  );
}
