"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  canAddScience,
  getMyRegistrations,
  MAX_SCIENCE_PER_ACCOUNT,
  UnauthorizedError,
  type PaymentStatus,
  type Registration,
} from "../../lib/registration";

const STATUS_UI: Record<
  PaymentStatus,
  { label: string; hint: string; text: string }
> = {
  pending: {
    label: "Menunggu verifikasi",
    hint: "Bukti pembayaranmu sudah kami terima dan sedang dicek panitia.",
    text: "text-yellow-300",
  },
  verified: {
    label: "Terverifikasi",
    hint: "Pembayaran diterima. Datamu sudah diverifikasi.",
    text: "text-green-300",
  },
  rejected: {
    label: "Ditolak",
    hint: "Pembayaran belum bisa diterima. Hubungi panitia untuk mengirim ulang bukti.",
    text: "text-red-300",
  },
};

const CARD = "rounded-3xl border-2 border-amber-400 bg-[#061f20]/85 p-5";

export default function DashboardPage() {
  const router = useRouter();
  const [data, setData] = useState<Registration[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [justRegistered, setJustRegistered] = useState(false);

  // Muncul sekali setelah peserta selesai mendaftar dan upload bukti bayar
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get("baru") === "1") {
      setJustRegistered(true);
      window.history.replaceState(null, "", "/dashboard");
    }
  }, []);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setData(await getMyRegistrations());
    } catch (e) {
      if (e instanceof UnauthorizedError) {
        try {
          localStorage.removeItem("token");
        } catch { }
        router.replace("/login");
        return;
      }
      setError(e instanceof Error ? e.message : "Terjadi kesalahan.");
    } finally {
      setLoading(false);
    }
  }, [router]);

  useEffect(() => {
    load();
  }, [load]);

  function logout() {
    try {
      localStorage.removeItem("token");
    } catch { }
    // Kalau backend punya endpoint logout / blacklist token, panggil di sini.
    router.push("/login");
  }

  const hasData = !!data && data.length > 0;
  const firstName = hasData ? data[0].ownerName.split(" ")[0] : undefined;
  const canAdd = hasData && canAddScience(data);
  const scienceCount = hasData
    ? data.filter((r) => r.kind !== "FUTSAL" && r.payment.status !== "rejected")
      .length
    : 0;

  return (
    <div
      className="min-h-screen bg-[#173737] bg-cover bg-bottom bg-no-repeat text-white md:bg-fixed"
      style={{ backgroundImage: "url('/images/home/bg-1.png')" }}
    >
      {/* Sidebar */}
      <aside className="flex items-center justify-between gap-3 border-amber-400/30 bg-[#04181a] p-4 md:border-r md:fixed md:inset-y-0 md:left-0 md:w-40 md:flex-col md:justify-start md:py-8">
        <div className="text-center md:mt-auto md:mb-auto">
          <p className="font-bold">{firstName ?? "Peserta"}</p>
          <div
            className="mt-3 w-full rounded bg-amber-400 px-4 py-1.5 text-xs font-bold text-[#1a0a02]"
            aria-current="page"
          >
            Beranda
          </div>
          {canAdd && (
            <Link
              href="/register/olimpiade"
              className="mt-2 block w-full rounded border border-amber-400/40 px-4 py-1.5 text-center text-xs font-bold text-amber-300 hover:bg-amber-400/10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2"
            >
              Daftar Cabang
            </Link>
          )}
          <a
            href="/dashboard/password"
            className="mt-2 block w-full rounded border border-amber-400/40 px-4 py-1.5 text-center text-xs font-bold text-amber-300 hover:bg-amber-400/10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2"
          >
            Ganti Password
          </a>
        </div>
        <button
          onClick={logout}
          className="rounded bg-red-700 px-4 py-1.5 text-xs font-bold hover:bg-red-500 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 md:w-full"
        >
          Keluar
        </button>
      </aside>

      {/* Konten */}
      <main className="p-6 sm:p-10 md:ml-40">
        <div className="mx-auto max-w-3xl">
          {justRegistered && (
            <div
              role="status"
              className="mb-6 rounded border border-emerald-400/50 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-100"
            >
              <p className="font-bold">Pendaftaran berhasil dikirim.</p>
              <p className="mt-1">
                Bukti pembayaranmu sudah kami terima dan sedang menunggu
                verifikasi panitia. Pantau statusnya di halaman ini.
              </p>
            </div>
          )}
          <div className="flex justify-end">
            <button
              onClick={load}
              disabled={loading}
              className="rounded bg-amber-400 px-3 py-1.5 text-xs font-bold text-[#1a0a02] hover:bg-amber-300 disabled:opacity-60 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2"
            >
              {loading ? "Memperbarui..." : "Perbarui data"}
            </button>
          </div>

          {/* Skeleton hanya saat pertama kali memuat */}
          {loading && !data && <Skeleton />}

          {/* Akun baru yang belum mendaftar lomba */}
          {data && data.length === 0 && (
            <div
              role="status"
              className="mt-6 rounded-xl border-2 border-amber-400/60 bg-amber-400/10 p-5"
            >
              <p className="text-lg font-bold text-amber-300">
                Kamu belum mendaftar lomba
              </p>
              <p className="mt-1 text-sm text-white/80">
                Akunmu sudah siap. Pilih lomba dan isi formulir pendaftaran,
                lalu data dan status pembayaranmu akan muncul di sini.
              </p>
              <a
                href="/#kompetisi"
                className="mt-4 inline-block rounded bg-amber-400 px-5 py-2 text-sm font-bold text-[#1a0a02] hover:bg-amber-300 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2"
              >
                Daftar Lomba Sekarang
              </a>
            </div>
          )}

          {error && (
            <div
              role="alert"
              className="mt-6 rounded-xl border-2 border-red-400/60 bg-red-500/10 p-4"
            >
              <p className="font-bold text-red-300">Data belum bisa dimuat</p>
              <p className="mt-1 text-sm text-white/70">{error}</p>
              <button
                onClick={load}
                className="mt-3 rounded border border-white/40 px-3 py-1.5 text-sm hover:bg-white/10"
              >
                Coba lagi
              </button>
            </div>
          )}

          {/* Data lama tetap tampil saat refresh */}
          {hasData && (
            <div className={loading ? "opacity-70 transition-opacity" : ""}>
              <p className="mt-2 text-sm font-semibold">Selamat datang di Beranda</p>
              <h1 className="mt-1 text-5xl font-bold text-amber-400">
                Halo, {firstName}!
              </h1>

              <h2 className="mt-10 text-2xl font-bold">Berkas pendaftaran</h2>

              {data.map((reg) => (
                <section key={reg.id} className="mt-6">
                  <h3 className="text-lg font-bold">
                    {reg.category}{" "}
                    <span className="text-sm font-normal text-white/80">
                      · {reg.code}
                    </span>
                  </h3>
                  <div className="mt-3 grid gap-4 sm:grid-cols-2">
                    <ProfileCard reg={reg} />
                    <PaymentCard payment={reg.payment} />
                  </div>
                </section>
              ))}

              {canAdd && (
                <Link
                  href="/register/olimpiade"
                  className="mt-8 block rounded-3xl border-2 border-dashed border-amber-400/70 bg-[#061f20]/60 p-6 text-center hover:bg-amber-400/10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2"
                >
                  <p className="text-xl font-bold text-amber-300">
                    + Daftar cabang lain
                  </p>
                  <p className="mt-1 text-sm text-white/80">
                    Kamu bisa mengikuti sampai {MAX_SCIENCE_PER_ACCOUNT} cabang
                    ({scienceCount} sudah terdaftar). Tiap cabang punya nomor
                    registrasi dan pembayaran sendiri.
                  </p>
                </Link>
              )}
            </div>
          )}
        </div>
      </main>
    </div>
  );
}

function ProfileCard({ reg }: { reg: Registration }) {
  const isTeam = reg.kind === "FUTSAL";
  const single = reg.kind === "SELF";
  return (
    <section className={CARD}>
      <h3 className="text-xl font-bold">
        {isTeam ? "Profil tim" : "Profil peserta"}
      </h3>
      <p className="mt-1 text-xs text-white/70">Cabang {reg.category}</p>
      <ul className="mt-4 space-y-2">
        {reg.members.map((m, i) => (
          <li
            key={`${m}-${i}`}
            className={`rounded-lg p-3 ${i === 0 ? "border border-amber-400/60 bg-amber-500/25" : "border border-amber-400/20 bg-[#0b2e2f]"}`}
          >
            <p className="text-[11px] font-semibold text-white/80">
              {isTeam
                ? "Nama tim"
                : single || i === 0
                  ? "Nama peserta"
                  : `Peserta ${i + 1}`}
            </p>
            <p className="text-sm font-bold">{m}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}

function PaymentCard({ payment }: { payment: Registration["payment"] }) {
  const ui = STATUS_UI[payment.status];
  return (
    <section className={CARD}>
      <h3 className="text-xl font-bold">Bukti pembayaran</h3>
      <div className="mt-4 rounded-lg border border-amber-400/20 bg-[#0b2e2f] p-3">
        <p className="text-[11px] font-semibold text-white/80">Status</p>
        <p className={`text-sm font-bold ${ui.text}`}>{ui.label}</p>
      </div>
      <p className="mt-3 text-sm text-white/80">{ui.hint}</p>

      {payment.status === "rejected" && payment.rejection_reason && (
        <p className="mt-3 rounded-lg bg-red-500/15 p-3 text-sm text-red-200">
          Alasan: {payment.rejection_reason}
        </p>
      )}

      {payment.proof_url && (
        <a
          href={payment.proof_url}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-3 inline-block text-sm text-amber-300 underline underline-offset-4 hover:text-amber-200"
        >
          Lihat bukti pembayaran
        </a>
      )}
    </section>
  );
}

function Skeleton() {
  return (
    <div className="mt-8 space-y-4" aria-busy="true" aria-label="Memuat data">
      <div className="h-12 w-64 animate-pulse rounded bg-white/10" />
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="h-64 animate-pulse rounded-xl bg-white/10" />
        <div className="h-64 animate-pulse rounded-xl bg-white/10" />
      </div>
    </div>
  );
}