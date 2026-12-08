/**
 * Cara menambah/menghapus sponsor:
 * 1. Simpan file logo di frontend/public/images/sponsors/.
 * 2. Tambahkan/hapus satu objek pada array `sponsors` di bawah.
 * 3. `logo` memakai path dari folder public, misalnya `/images/sponsors/contoh.png`.
 * 4. `tier` harus salah satu dari `egyptian`, `diamond`, atau `gold`.
 * 5. `link` opsional; isi hanya jika sponsor memberikan URL resmi yang benar.
 *
 * Urutan tampilan kategori: Egyptian → Diamond → Gold.
 * Jangan mengisi data sponsor contoh sebelum nama/logo/tautannya dikonfirmasi.
 */

export type SponsorTier = "egyptian" | "diamond" | "gold";

export interface Sponsor {
  name: string;
  logo: string;
  tier: SponsorTier;
  link?: string;
  /** Alamat dan nomor telepon/WA sponsor, tampil di bawah logo (opsional). */
  address?: string;
  phone?: string;
}

export const SPONSOR_TIERS: {
  id: SponsorTier;
  label: string;
}[] = [
  { id: "egyptian", label: "Egyptian Sponsors" },
  { id: "diamond", label: "Diamond Sponsors" },
  { id: "gold", label: "Gold Sponsors" },
];

export const sponsors: Sponsor[] = [
  // ===== EGYPTIAN =====
  {
    name: "Warung Om Cemploex",
    logo: "/images/sponsors/om-cemploex.png",
    tier: "egyptian",
    address: "Jl. Poros Dsn. Kepet, Ds. Tunah, Tuban",
    phone: "0815-5884-1376",
    link: "https://www.instagram.com/warung_omcemploex/",
    // link: "", // TODO: isi link lokasi (Google Maps) kalau sudah ada
  },

  // ===== DIAMOND =====
  {
    name: "Griya Khitan Modern",
    logo: "/images/sponsors/griya-khitan-modern.png",
    tier: "diamond",
    address:
      "Jl. Basuki Rahmad, Maibit Wetan, Maibit, Kec. Rengel, Kabupaten Tuban, Jawa Timur 62371",
    phone: "0813-5795-9791",
  },
  {
    name: "UD. Ubin Anda",
    logo: "/images/sponsors/ubin-anda.png",
    tier: "diamond",
    address: "Jl. KH. R. Moh. Rosyid No.2, Sumbertlaseh, Kec. Dander, Bojonegoro, Jawa Timur 62171",
    phone: "0812-3236-896",
    // link: "", // TODO
  },
  {
    name: "PT. Bojonegoro Bangun Sarana",
    logo: "/images/sponsors/bbs.png",
    tier: "diamond",
    address: "Jl. Diponegoro No. 38, Bojonegoro 62115, Jawa Timur.",
    phone:"(0353) 891861",
    link: "https://bbs-bumd-bjn.com/",
    // link: "", // TODO
  },

  // ===== GOLD =====
  {
    name: "PT. BPR Bank Daerah Bojonegoro (Perseroda)",
    logo: "/images/sponsors/bpr-bank-daerah-bojonegoro.png",
    tier: "gold",
    link: "https://bankdaerahbojonegoro.com/",
    address:
      "Jl. Veteran RT 20 RW 02, Kelurahan Ngrowo, Kabupaten Bojonegoro, Jawa Timur",
  },
  {
    name: "Angsana Printing",
    logo: "/images/sponsors/angsana.png",
    tier: "gold",
    address: "Jl. Patimura No.234, Ledok Kulon Dua, Ledok Kulon, Kec. Bojonegoro, Kabupaten Bojonegoro, Jawa Timur 62115",
    phone: "0822-4415-7073",
    // link: "", // TODO
  },
  {
    name: "RSUD Dr. R. Sosodoro Djatikoesoemo",
    logo: "/images/sponsors/rsu-bojonegoro.png",
    tier: "gold",
    address: "Jl. Veteran No.36, Jambean, Sukorejo, Kec. Bojonegoro, Kabupaten Bojonegoro, Jawa Timur 62111",
    phone: "0811-3224-972",
    link: "https://rsudsosodoro.bojonegorokab.go.id/",
    // link: "", // TODO
  },
  {
    name: "Andika Pupuk & Pestisida",
    logo: "/images/sponsors/andika.png",
    tier: "gold",
    address:" Jl. Permai No.II No.16, Mejasem, Bakung, Kec. Kanor, Kabupaten Bojonegoro, Jawa Timur 62193",
    phone: "0821-3992-0649"
    // link: "", // TODO
  },
];