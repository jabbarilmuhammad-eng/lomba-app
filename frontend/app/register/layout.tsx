"use client";

import { useEffect, useState } from "react";

// Semua halaman /register/... hanya bisa dibuka setelah login.
// Kalau belum login, dilempar ke /login?next=<halaman tujuan>.
export default function RegisterLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let token: string | null = null;
    try {
      token = localStorage.getItem("token");
    } catch {
      // localStorage bisa diblokir (mode privat, dll.)
    }

    if (!token) {
      const next = window.location.pathname + window.location.search;
      window.location.replace(`/login?next=${encodeURIComponent(next)}`);
      return;
    }

    setReady(true);
  }, []);

  if (!ready) {
    return (
      <div style={{ padding: 40, textAlign: "center", color: "#fff" }}>
        Memeriksa login...
      </div>
    );
  }

  return <>{children}</>;
}