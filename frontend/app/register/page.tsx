import Link from "next/link";

// Halaman pilih lomba. Halaman ini dikunci oleh app/register/layout.tsx (wajib login).
const options = [
  {
    href: "/register/olimpiade",
    tag: "Olimpiade",
    title: "Olimpiade Sains",
    desc: "Matematika, IPA, dan IPS. Daftar sebagai peserta individu atau kolektif dari satu sekolah.",
  },
  {
    href: "/register/futsal",
    tag: "Olahraga",
    title: "Futsal Competition",
    desc: "Daftarkan tim futsal sekolahmu dan lanjutkan dengan upload bukti pembayaran.",
  },
];

export default function RegisterChooserPage() {
  return (
    <main className="relative flex min-h-screen items-center justify-center overflow-hidden bg-[#1c0a00] px-6 py-12 text-white">
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="absolute -left-40 -top-40 h-[500px] w-[500px] rounded-full bg-[#ffb206]/[0.06] blur-[120px]" />
        <div className="absolute -bottom-40 -right-40 h-[500px] w-[500px] rounded-full bg-[#ff6d00]/[0.06] blur-[120px]" />
      </div>

      <div className="relative z-10 w-full max-w-3xl">
        <div className="mb-10 text-center">
          <div className="mb-5 flex items-center justify-center gap-3">
            <div className="h-px w-8 bg-[#ffb206]" />
            <span className="font-poppins text-xs font-semibold uppercase tracking-[0.3em] text-[#ffb206]">
              ARMASO 2027
            </span>
            <div className="h-px w-8 bg-[#ffb206]" />
          </div>
          <h1 className="font-poppins text-3xl font-black tracking-tight sm:text-4xl">
            Pilih <span className="text-[#ffb206]">Lomba.</span>
          </h1>
          <p className="mx-auto mt-3 max-w-md font-poppins text-sm leading-7 text-[#bda58c]">
            Pilih lomba yang ingin kamu ikuti, lalu isi formulir pendaftaran.
          </p>
        </div>

        <div className="grid gap-6 sm:grid-cols-2">
          {options.map((o) => (
            <Link
              key={o.href}
              href={o.href}
              className="group rounded-2xl border border-[#ffb206]/20 bg-[#2b1205] p-7 transition duration-300 hover:-translate-y-1 hover:border-[#ffb206]/60 hover:shadow-[0_8px_30px_rgba(255,178,6,0.12)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#ffd16b]"
            >
              <span className="font-poppins text-xs font-semibold uppercase tracking-[0.25em] text-[#ffb206]">
                {o.tag}
              </span>
              <h2 className="mt-3 font-poppins text-2xl font-black">{o.title}</h2>
              <p className="mt-3 font-poppins text-sm leading-7 text-[#d8c2a8]">
                {o.desc}
              </p>
              <span className="mt-6 inline-block font-poppins text-sm font-bold text-[#ffb206] transition group-hover:translate-x-1">
                Daftar sekarang →
              </span>
            </Link>
          ))}
        </div>

        <div className="mt-10 text-center">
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
