import Image from "next/image";
import Link from "next/link";
import {
  SPONSOR_TIERS,
  sponsors,
  type Sponsor,
} from "@/components/home/data/sponsors";

// Lebar satu kartu. Baris dengan 4 sponsor atau lebih dibuat 4 kolom di layar besar,
// baris lainnya 3 kolom. Atur di sini kalau mau mengubah ukuran kartu.
const WIDTH_BASE = "w-full sm:w-[calc(50%_-_0.5rem)]";
const WIDTH_3_COL = `${WIDTH_BASE} lg:w-[calc(33.333%_-_0.667rem)]`;
const WIDTH_4_COL = `${WIDTH_BASE} lg:w-[calc(25%_-_0.75rem)]`;
const LOGO_SIZE = "h-28 sm:h-32 lg:h-36";

function SponsorLogo({
  sponsor,
  widthClass,
}: {
  sponsor: Sponsor;
  widthClass: string;
}) {
  const content = (
    <div
      className={[
        "flex w-full flex-col items-center justify-center gap-3 text-center",
        "rounded-2xl border border-[#70501f]",
        "bg-[#2b190e] p-4 sm:p-5",
        "min-h-32 sm:min-h-36",
        "transition duration-300 ease-out",
        "hover:-translate-y-1",
        "hover:border-[#ffb206]",
        "hover:shadow-[0_0_22px_rgba(255,178,6,0.3)]",
        "motion-reduce:transform-none motion-reduce:transition-none",
      ].join(" ")}
    >
      <Image
        src={sponsor.logo}
        alt={`Logo ${sponsor.name}`}
        width={800}
        height={400}
        sizes="(max-width: 640px) 90vw, (max-width: 1024px) 45vw, 30vw"
        className={`max-w-full ${LOGO_SIZE} object-contain`}
      />

      {(sponsor.address || sponsor.phone) && (
        <div className="space-y-1 font-[var(--font-home-poppins)] text-[#d8c2a8]">
          <p className="text-sm font-semibold text-[#ffb206] sm:text-base">
            {sponsor.name}
          </p>
          {sponsor.address && (
            <p className="text-xs leading-relaxed sm:text-sm">
              {sponsor.address}
            </p>
          )}
          {sponsor.phone && (
            <p className="text-xs font-semibold sm:text-sm">
              Telp/WA: {sponsor.phone}
            </p>
          )}
        </div>
      )}
    </div>
  );

  if (sponsor.link) {
    return (
      <Link
        href={sponsor.link}
        target="_blank"
        rel="noopener noreferrer"
        aria-label={`Kunjungi situs ${sponsor.name}`}
        className={`block rounded-2xl outline-none focus-visible:ring-2 focus-visible:ring-[#ffb206] ${widthClass}`}
      >
        {content}
      </Link>
    );
  }

  return (
    <div aria-label={sponsor.name} className={widthClass}>
      {content}
    </div>
  );
}

export default function HomeSponsors() {
  // Urutan baris mengikuti SPONSOR_TIERS (Egyptian → Diamond → Gold).
  // Kategori yang belum ada sponsornya dilewati begitu saja.
  const rows = SPONSOR_TIERS.map((tier) => ({
    id: tier.id,
    items: sponsors.filter((sponsor) => sponsor.tier === tier.id),
  })).filter((row) => row.items.length > 0);

  return (
    <section
      id="sponsors"
      aria-labelledby="home-sponsors-title"
      className="bg-black px-4 py-8 text-white sm:px-6 sm:py-10 lg:px-10"
    >
      <div className="mx-auto max-w-7xl space-y-4 sm:space-y-5">
        {/* JUDUL SPONSOR */}
        <header className="home-reveal flex min-h-[72px] items-center justify-center rounded-full border-[3px] border-[#b68a2e] bg-[#1c0a00] px-4 py-4 text-center sm:min-h-[88px]">
          <h2
            id="home-sponsors-title"
            className="font-[var(--font-home-poppins)] text-2xl font-bold text-[#ffb206] sm:text-3xl"
          >
            Our Sponsors
          </h2>
        </header>

        {/* KONTAINER UTAMA: satu kotak, tanpa judul kategori */}
        <div className="home-reveal space-y-4 rounded-[2rem] border-[3px] border-[#b68a2e] bg-[#1c0a00] p-4 sm:space-y-5 sm:p-6 lg:p-8">
          {rows.map((row, index) => {
            const staggerClass = [
              "home-reveal-stagger-1",
              "home-reveal-stagger-2",
              "home-reveal-stagger-3",
            ][index] ?? "";
            const widthClass =
              row.items.length >= 4 ? WIDTH_4_COL : WIDTH_3_COL;

            return (
              <div
                key={row.id}
                className={`home-reveal ${staggerClass} flex flex-wrap justify-center gap-3 sm:gap-4`}
              >
                {row.items.map((sponsor) => (
                  <SponsorLogo
                    key={`${sponsor.tier}-${sponsor.name}`}
                    sponsor={sponsor}
                    widthClass={widthClass}
                  />
                ))}
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}