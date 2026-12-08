"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

const API_URL = process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://localhost:3001";

const inputClass =
  "w-full rounded-xl border border-[#ffb206]/20 bg-[#2b1205] px-5 py-4 font-poppins text-sm text-white outline-none transition placeholder:text-[#8e735a] hover:border-[#ffb206]/40 focus:border-[#ffb206] focus:ring-2 focus:ring-[#ffb206]/10";
const labelClass = "mb-3 block font-poppins text-sm font-semibold text-[#f3dfc5]";

type ApiError = { message?: string; errors?: Record<string, string[]> };

export default function ChangePasswordPage() {
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [confirm, setConfirm] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  // Hanya untuk peserta yang sudah login
  useEffect(() => {
    let token: string | null = null;
    try {
      token = localStorage.getItem("token");
    } catch {
      // localStorage bisa diblokir
    }
    if (!token) window.location.replace("/login?next=%2Fdashboard%2Fpassword");
  }, []);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (loading) return;
    setError(null);

    if (next.length < 6) return setError("Password baru minimal 6 karakter.");
    if (next !== confirm) return setError("Konfirmasi password tidak sama.");

    let token: string | null = null;
    try {
      token = localStorage.getItem("token");
    } catch {
      // abaikan
    }
    if (!token) {
      window.location.replace("/login?next=%2Fdashboard%2Fpassword");
      return;
    }

    setLoading(true);
    try {
      const res = await fetch(`${API_URL}/me/password`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ currentPassword: current, newPassword: next }),
      });

      let data: ApiError | null = null;
      try {
        data = await res.json();
      } catch {
        data = null;
      }

      if (res.status === 401) {
        window.location.replace("/login?next=%2Fdashboard%2Fpassword");
        return;
      }
      if (!res.ok) {
        const detail = data?.errors ? Object.values(data.errors)[0]?.[0] : undefined;
        setError(detail ?? data?.message ?? "Gagal mengganti password.");
        return;
      }

      setDone(true);
      setCurrent("");
      setNext("");
      setConfirm("");
    } catch {
      setError("Tidak bisa terhubung ke server. Periksa koneksi internetmu.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="relative flex min-h-screen items-center justify-center overflow-hidden bg-[#1c0a00] px-6 py-10 text-white">
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="absolute -left-40 -top-40 h-[500px] w-[500px] rounded-full bg-[#ffb206]/[0.06] blur-[120px]" />
        <div className="absolute -bottom-40 -right-40 h-[500px] w-[500px] rounded-full bg-[#ff6d00]/[0.06] blur-[120px]" />
      </div>

      <div className="relative z-10 w-full max-w-md">
        <div className="mb-10">
          <div className="mb-5 flex items-center gap-3">
            <div className="h-px w-8 bg-[#ffb206]" />
            <span className="font-poppins text-xs font-semibold uppercase tracking-[0.3em] text-[#ffb206]">
              Participant Portal
            </span>
          </div>
          <h1 className="font-poppins text-3xl font-black tracking-tight sm:text-4xl">
            Ganti <span className="text-[#ffb206]">Password.</span>
          </h1>
          <p className="mt-3 font-poppins text-sm leading-7 text-[#bda58c]">
            Kalau kamu baru menerima password sementara dari panitia, ganti
            dengan password milikmu sendiri di sini.
          </p>
        </div>

        <form onSubmit={submit} className="space-y-6">
          {error && (
            <div
              role="alert"
              className="rounded-xl border border-red-400/40 bg-red-500/10 px-5 py-3 font-poppins text-sm text-red-200"
            >
              {error}
            </div>
          )}
          {done && (
            <div
              role="status"
              className="rounded-xl border border-emerald-400/40 bg-emerald-500/10 px-5 py-3 font-poppins text-sm text-emerald-200"
            >
              Password berhasil diganti. Perangkat lain otomatis keluar.
            </div>
          )}

          <div>
            <label htmlFor="cur" className={labelClass}>
              Password saat ini
            </label>
            <input
              id="cur"
              type="password"
              value={current}
              onChange={(e) => setCurrent(e.target.value)}
              required
              autoComplete="current-password"
              className={inputClass}
            />
          </div>
          <div>
            <label htmlFor="new" className={labelClass}>
              Password baru
            </label>
            <input
              id="new"
              type="password"
              placeholder="Minimal 6 karakter"
              value={next}
              onChange={(e) => setNext(e.target.value)}
              required
              minLength={6}
              autoComplete="new-password"
              className={inputClass}
            />
          </div>
          <div>
            <label htmlFor="conf" className={labelClass}>
              Ulangi password baru
            </label>
            <input
              id="conf"
              type="password"
              value={confirm}
              onChange={(e) => setConfirm(e.target.value)}
              required
              autoComplete="new-password"
              className={inputClass}
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-xl bg-[#ffb206] px-6 py-4 font-poppins text-sm font-black uppercase tracking-[0.15em] text-[#1c0a00] transition duration-300 hover:-translate-y-1 hover:bg-[#ffc43d] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#ffd16b] disabled:cursor-not-allowed disabled:opacity-60"
          >
            {loading ? "Memproses..." : "Simpan Password"}
          </button>
        </form>

        <div className="mt-9 border-t border-[#ffb206]/15 pt-7 text-center">
          <Link
            href="/dashboard"
            className="font-poppins text-xs font-medium text-[#9e8062] transition hover:text-[#ffb206]"
          >
            ← Kembali ke Dashboard
          </Link>
        </div>
      </div>
    </main>
  );
}
