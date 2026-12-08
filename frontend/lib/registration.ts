// Data dashboard peserta + helper token. Memakai endpoint Laravel: GET /me/registrations
const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://localhost:3001";

// Batas cabang Science perorangan per akun (samakan dengan config/armaso.php di backend)
export const MAX_SCIENCE_PER_ACCOUNT = 2;

export type PaymentStatus = "pending" | "verified" | "rejected";

export type RegistrationKind = "SELF" | "COLLECTIVE" | "FUTSAL";

// Satu item = satu pendaftaran (satu cabang). Satu akun bisa punya beberapa.
export type Registration = {
  id: number;
  code: string; // contoh: ARM-0063
  kind: RegistrationKind;
  category: string; // contoh: "Sains IPA" atau "Futsal"
  ownerName: string; // nama peserta / nama tim futsal
  school: string;
  whatsapp: string;
  members: string[]; // SELF: 1 nama, COLLECTIVE: banyak nama, FUTSAL: nama tim
  fields: string[]; // kode cabang mentah: MATEMATIKA / IPA / IPS
  payment: {
    status: PaymentStatus;
    rejection_reason: string | null;
    proof_url: string | null;
  };
};

export class UnauthorizedError extends Error {
  constructor() {
    super("Sesi login berakhir.");
    this.name = "UnauthorizedError";
  }
}

function getToken(): string | null {
  try {
    return localStorage.getItem("token");
  } catch {
    return null;
  }
}

// Sisipkan di header request pendaftaran supaya pendaftaran terhubung ke akun (kalau login)
export function authHeaders(): Record<string, string> {
  const t = getToken();
  return t
    ? { Accept: "application/json", Authorization: `Bearer ${t}` }
    : { Accept: "application/json" };
}

// Dipanggil saat API membalas 401 (token hilang / kedaluwarsa):
// hapus token lama, lalu lempar ke login dan kembali ke halaman ini setelah masuk.
export function redirectToLogin(): void {
  try {
    localStorage.removeItem("token");
  } catch {
    // abaikan
  }
  const next = window.location.pathname + window.location.search;
  window.location.replace(`/login?next=${encodeURIComponent(next)}`);
}

type ApiRegistration = {
  registrationId: number;
  type: string;
  name?: string | null;
  school?: string | null;
  whatsapp?: string;
  participants?: { fullName: string; school: string; field: string }[];
  payment?: { status: string; proofUrl?: string | null } | null;
};

const FIELD: Record<string, string> = {
  MATEMATIKA: "Matematika",
  IPA: "IPA",
  IPS: "IPS",
};

// Ambil SEMUA pendaftaran milik akun yang login (terbaru di atas)
export async function getMyRegistrations(): Promise<Registration[]> {
  const token = getToken();
  if (!token) throw new UnauthorizedError();

  const res = await fetch(`${API_BASE_URL}/me/registrations`, {
    headers: { Accept: "application/json", Authorization: `Bearer ${token}` },
  });
  if (res.status === 401) throw new UnauthorizedError();
  if (!res.ok) throw new Error(`Server menjawab ${res.status}.`);

  const list = (await res.json()) as ApiRegistration[];

  return list.map((r): Registration => {
    const ps = r.participants ?? [];
    const futsal = r.type === "FUTSAL";
    const kind: RegistrationKind = futsal
      ? "FUTSAL"
      : r.type === "COLLECTIVE"
        ? "COLLECTIVE"
        : "SELF";
    const fieldLabels = Array.from(
      new Set(ps.map((p) => FIELD[p.field] ?? p.field)),
    );
    const raw = (r.payment?.status ?? "PENDING").toUpperCase();

    return {
      id: r.registrationId,
      code: `ARM-${String(r.registrationId).padStart(4, "0")}`,
      kind,
      category: futsal ? "Futsal" : `Sains ${fieldLabels.join(", ")}`.trim(),
      ownerName: futsal ? (r.name ?? "-") : (ps[0]?.fullName ?? r.name ?? "Peserta"),
      school: r.school ?? ps[0]?.school ?? "-",
      whatsapp: r.whatsapp ?? "",
      members: futsal ? [r.name ?? "-"] : ps.map((p) => p.fullName),
      fields: ps.map((p) => p.field),
      payment: {
        status:
          raw === "VERIFIED"
            ? "verified"
            : raw === "REJECTED"
              ? "rejected"
              : "pending",
        rejection_reason: null,
        proof_url: r.payment?.proofUrl ?? null,
      },
    };
  });
}

// Boleh tambah cabang Science lagi?
// Pendaftaran yang pembayarannya ditolak tidak dihitung (sama seperti backend).
export function canAddScience(list: Registration[]): boolean {
  const active = list.filter(
    (r) => r.kind !== "FUTSAL" && r.payment.status !== "rejected",
  );
  if (active.some((r) => r.kind === "COLLECTIVE")) return false;
  return active.length < MAX_SCIENCE_PER_ACCOUNT;
}