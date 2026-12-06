"use client";

const getToken = (): string => {
  try {
    const raw = sessionStorage.getItem("user") || localStorage.getItem("user");
    return JSON.parse(raw || "{}").token || "";
  } catch {
    return "";
  }
};

const authHeaders = (headers: Record<string, string> = {}): HeadersInit => {
  const token = getToken();
  if (token) headers.Authorization = `Bearer ${token}`;
  return headers;
};

const jsonHeaders = (): HeadersInit => authHeaders({ "Content-Type": "application/json" });

const isAuthenticated = (): boolean => Boolean(getToken());

export interface CurrentUser {
  id: number;
  name: string;
  email: string;
  role: string;
  token: string;
}

/** sessionStorage/localStorage-এ login-এর সময় সেভ হওয়া "user" ব্লব পড়ে — role-ভিত্তিক UI দেখানোর জন্য। */
const getCurrentUser = (): CurrentUser | null => {
  try {
    const raw = sessionStorage.getItem("user") || localStorage.getItem("user");
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return parsed?.token ? parsed : null;
  } catch {
    return null;
  }
};

export { getToken, authHeaders, jsonHeaders, isAuthenticated, getCurrentUser };
