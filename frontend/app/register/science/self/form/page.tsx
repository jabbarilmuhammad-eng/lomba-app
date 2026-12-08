"use client";

import Image from "next/image";
import { authHeaders } from "../../../../../lib/registration";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import type {
    ChangeEvent,
    CSSProperties,
    FormEvent,
} from "react";
import HomeNavbar from "@/components/home/HomeNavbar";
import HomeFooter from "@/components/home/HomeFooter";

type Step = 1 | 2 | 3;

const PRICE_PER_STUDENT = 35_000;
const SCIENCE_FIELDS = ["MATEMATIKA", "IPA", "IPS"];
const MAX_FILE_SIZE = 5 * 1024 * 1024;

// ====== PENGATURAN BACKEND (ubah di sini kalau berbeda) ======
const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://localhost:3001";
const REGISTRATION_ENDPOINT = "/registrations/science";
// =============================================================

// Batas waktu request (milidetik). Naikkan kalau koneksi lambat.
const REQUEST_TIMEOUT_MS = 30_000;

const ACCOUNT_NUMBER = "3846-01-045309-53-9";
const ACCOUNT_OWNER = "PANITIA ARMASO 2027 (Rafi Aziz)";

const steps: { number: Step; label: string }[] = [
    { number: 1, label: "DATA PESERTA" },
    { number: 2, label: "PEMBAYARAN" },
    { number: 3, label: "UPLOAD BUKTI" },
];

const formatRupiah = (amount: number) =>
    new Intl.NumberFormat("id-ID", {
        style: "currency",
        currency: "IDR",
        maximumFractionDigits: 0,
    }).format(amount);

const sectionStyle: CSSProperties = {
    border: "1.5px solid #ffb400",
    borderRadius: 14,
    padding: "14px 16px",
    background: "#050505",
    boxSizing: "border-box",
};

const activeSectionStyle: CSSProperties = {
    ...sectionStyle,
    boxShadow: "0 0 18px rgba(255,180,0,.24)",
};

const labelStyle: CSSProperties = {
    display: "block",
    color: "#ffb400",
    fontSize: 11,
    fontWeight: 900,
    marginBottom: 9,
    textTransform: "uppercase",
};

const inputStyle: CSSProperties = {
    width: "100%",
    minWidth: 0,
    boxSizing: "border-box",
    background: "#050505",
    border: "1.5px solid #ffb400",
    borderRadius: 11,
    padding: "12px 14px",
    color: "#fff",
    fontSize: 13,
    outline: "none",
};

const primaryButtonStyle: CSSProperties = {
    width: "100%",
    maxWidth: 440,
    minHeight: 48,
    alignSelf: "center",
    boxSizing: "border-box",
    border: 0,
    borderRadius: 18,
    background: "#ffb400",
    color: "#050505",
    padding: "12px 22px",
    fontSize: 15,
    fontWeight: 900,
    cursor: "pointer",
};

const secondaryButtonStyle: CSSProperties = {
    width: "100%",
    maxWidth: 440,
    minHeight: 48,
    alignSelf: "center",
    boxSizing: "border-box",
    border: "1px solid #ffb400",
    borderRadius: 18,
    background: "#080808",
    color: "#ffb400",
    padding: "12px 22px",
    fontSize: 15,
    fontWeight: 900,
    cursor: "pointer",
};

const linkButtonStyle: CSSProperties = {
    border: "1px solid #ffb400",
    borderRadius: 12,
    background: "#080808",
    color: "#ffb400",
    padding: "8px 12px",
    fontSize: 9,
    fontWeight: 900,
    cursor: "pointer",
    width: "auto",
    minHeight: "unset",
    whiteSpace: "nowrap",
};

const panelStyle: CSSProperties = {
    width: "100%",
    maxWidth: 850,
    alignSelf: "center",
    boxSizing: "border-box",
    color: "#fff",
    background: "rgba(0,0,0,.65)",
    backdropFilter: "blur(4px)",
    WebkitBackdropFilter: "blur(4px)",
    border: "2px solid #ffb400",
    borderRadius: 28,
    padding: "clamp(20px, 3vw, 34px) 24px 40px",
    boxShadow: "0 12px 40px rgba(0,0,0,.3)",
};

// fetch dengan batas waktu supaya tombol tidak "MENGIRIM..." selamanya.
// AbortSignal.timeout otomatis membatalkan request dengan error "TimeoutError"
// (tanpa setTimeout manual, jadi tidak memunculkan overlay "signal is aborted without reason").
const fetchWithTimeout = (
    url: string,
    options: RequestInit,
    ms = REQUEST_TIMEOUT_MS
) => fetch(url, { ...options, signal: AbortSignal.timeout(ms) });

export default function IndividualRegistrationPage() {
    const router = useRouter();
    const fileInputRef = useRef<HTMLInputElement>(null);

    const [step, setStep] = useState<Step>(1);

    const [participantName, setParticipantName] = useState("");
    const [school, setSchool] = useState("");
    const [participantPhone, setParticipantPhone] = useState("");

    const [paymentProof, setPaymentProof] = useState<File | null>(null);

    const [isSubmitting, setIsSubmitting] = useState(false);
    const [submitError, setSubmitError] = useState("");

    // Pemeriksaan pendaftaran sebelumnya milik akun yang sedang login.
    const [isCheckingAccount, setIsCheckingAccount] = useState(true);
    const [accountCheckError, setAccountCheckError] = useState("");
    const [registrationBlockReason, setRegistrationBlockReason] = useState("");
    const [hasPreviousSelfRegistration, setHasPreviousSelfRegistration] = useState(false);

    const totalPayment = PRICE_PER_STUDENT;

    useEffect(() => {
        let cancelled = false;

        const checkPreviousRegistrations = async () => {
            setIsCheckingAccount(true);
            setAccountCheckError("");
            setRegistrationBlockReason("");

            try {
                const response = await fetchWithTimeout(`${API_BASE_URL}/me/registrations`, {
                    method: "GET",
                    headers: { ...authHeaders() },
                    cache: "no-store",
                });

                if (!response.ok) {
                    const errorData = await response.json().catch(() => ({}));
                    throw new Error(errorData.message || "Gagal memeriksa data pendaftaran akun.");
                }

                const result = await response.json();
                const registrations = Array.isArray(result)
                    ? result
                    : Array.isArray(result?.data)
                        ? result.data
                        : [];

                if (cancelled) return;

                // REJECTED tidak memakai slot dan tidak menghalangi pendaftaran ulang.
                const activeRegistrations = registrations.filter((registration: any) =>
                    registration?.payment?.status?.toUpperCase() !== "REJECTED"
                );
                const activeScience = activeRegistrations.filter((registration: any) =>
                    ["SELF", "COLLECTIVE"].includes(String(registration?.type ?? "").toUpperCase())
                );
                const activeSelf = activeScience.filter((registration: any) =>
                    String(registration?.type ?? "").toUpperCase() === "SELF"
                );
                const hasCollective = activeScience.some((registration: any) =>
                    String(registration?.type ?? "").toUpperCase() === "COLLECTIVE"
                );

                // Isi biodata dari pendaftaran SELF sebelumnya, termasuk jika sebelumnya ditolak.
                const previousSelf = registrations.find((registration: any) =>
                    String(registration?.type ?? "").toUpperCase() === "SELF"
                );
                const previousParticipant = previousSelf?.participants?.[0];

                if (previousSelf) {
                    setParticipantName(previousParticipant?.fullName ?? previousSelf?.name ?? "");
                    setSchool(previousParticipant?.school ?? previousSelf?.school ?? "");
                    setParticipantPhone(previousSelf?.whatsapp ?? "");
                }

                setHasPreviousSelfRegistration(activeSelf.length > 0);

                const selectedField = (
                    new URLSearchParams(window.location.search).get("mapel") ?? ""
                ).toUpperCase();

                if (hasCollective) {
                    setRegistrationBlockReason("Akun ini sudah terdaftar secara kolektif. Akun kolektif tidak dapat menambah pendaftaran mandiri.");
                } else if (activeSelf.length >= 2) {
                    setRegistrationBlockReason("Akun ini sudah mencapai batas maksimal 2 cabang Olimpiade Sains.");
                } else if (activeSelf.some((registration: any) =>
                    registration?.participants?.some((participant: any) =>
                        String(participant?.field ?? "").toUpperCase() === selectedField
                    )
                )) {
                    setRegistrationBlockReason("Kamu sudah terdaftar pada cabang yang dipilih. Silakan pilih cabang lain.");
                }
            } catch (error) {
                if (!cancelled) {
                    setAccountCheckError(
                        error instanceof Error
                            ? error.message
                            : "Tidak dapat memeriksa pendaftaran sebelumnya."
                    );
                }
            } finally {
                if (!cancelled) setIsCheckingAccount(false);
            }
        };

        checkPreviousRegistrations();
        return () => { cancelled = true; };
    }, []);

    const scrollToTop = () => {
        window.scrollTo({ top: 0, behavior: "smooth" });
    };

    const changeStep = (nextStep: Step) => {
        setStep(nextStep);
        setSubmitError("");
        scrollToTop();
    };

    const goToPayment = () => {
        if (isCheckingAccount) {
            alert("Sedang memeriksa data pendaftaran akun. Tunggu sebentar.");
            return;
        }

        if (accountCheckError) {
            alert("Data pendaftaran akun belum berhasil diperiksa. Muat ulang halaman atau coba lagi.");
            return;
        }

        if (registrationBlockReason) {
            alert(registrationBlockReason);
            return;
        }

        if (
            !participantName.trim() ||
            !school.trim() ||
            !participantPhone.trim()
        ) {
            alert("Lengkapi nama lengkap, asal sekolah, dan nomor WhatsApp.");
            return;
        }

        changeStep(2);
    };

    const handleFileChange = (
        event: ChangeEvent<HTMLInputElement>
    ) => {
        const file = event.target.files?.[0];

        if (!file) return;

        const allowedTypes = [
            "image/jpeg",
            "image/png",
            "image/webp",
        ];

        if (!allowedTypes.includes(file.type)) {
            alert("Format file harus JPG, PNG, atau WEBP.");
            event.target.value = "";
            setPaymentProof(null);
            return;
        }

        if (file.size > MAX_FILE_SIZE) {
            alert("Ukuran file maksimal 5 MB.");
            event.target.value = "";
            setPaymentProof(null);
            return;
        }

        setSubmitError("");
        setPaymentProof(file);
    };

    const removeFile = () => {
        setPaymentProof(null);

        if (fileInputRef.current) {
            fileInputRef.current.value = "";
        }
    };

    const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();

        if (isSubmitting) return;

        if (isCheckingAccount || accountCheckError || registrationBlockReason) {
            setSubmitError(registrationBlockReason || accountCheckError || "Tunggu pemeriksaan akun selesai.");
            return;
        }

        if (!paymentProof) {
            setSubmitError("Unggah bukti pembayaran terlebih dahulu.");
            return;
        }

        setIsSubmitting(true);
        setSubmitError("");

        let stage = "mengirim data pendaftaran";

        try {
            const field = (
                new URLSearchParams(window.location.search).get("mapel") ?? ""
            ).toUpperCase();

            if (!SCIENCE_FIELDS.includes(field)) {
                throw new Error(
                    "Mata pelajaran tidak valid. Buka form dari halaman pilihan mapel."
                );
            }

            // 1) Kirim data pendaftaran (JSON) sesuai CreateScienceRegistrationDto
            const response = await fetchWithTimeout(
                `${API_BASE_URL}${REGISTRATION_ENDPOINT}`,
                {
                    method: "POST",
                    headers: { "Content-Type": "application/json", ...authHeaders() },
                    body: JSON.stringify({
                        type: "SELF",
                        whatsapp: participantPhone.trim(),
                        participants: [
                            {
                                fullName: participantName.trim(),
                                school: school.trim(),
                                field,
                            },
                        ],
                    }),
                }
            );

            const data = await response.json().catch(() => ({}));

            if (!response.ok || !data.registrationId) {
                throw new Error(data.message || "Pendaftaran gagal dikirim!");
            }

            // 2) Upload bukti pembayaran (FormData)
            stage = "mengunggah bukti pembayaran";
            const payment = new FormData();
            payment.append("amount", String(totalPayment));
            payment.append("registrationId", String(data.registrationId));
            payment.append("whatsapp", participantPhone.trim()); // wajib, harus sama dengan data pendaftaran
            payment.append("proof", paymentProof);

            const paymentResponse = await fetchWithTimeout(`${API_BASE_URL}/payments`, {
                method: "POST",
                body: payment, // jangan set Content-Type manual
            });

            const id = encodeURIComponent(String(data.registrationId));

            if (!paymentResponse.ok) {
                alert(
                    "Data pendaftaran berhasil disimpan, tetapi bukti pembayaran gagal diunggah. Silakan coba kembali dari halaman pembayaran."
                );
                router.push(`/payment?registrationId=${id}&success=false`);
                return;
            }

            router.push("/dashboard?baru=1");
        } catch (err) {
            // Timeout/abort sudah ditangani dengan pesan di layar, jadi tidak
            // dikirim ke console.error supaya overlay error Next.js tidak muncul.
            const isTimeout =
                err instanceof DOMException &&
                (err.name === "TimeoutError" || err.name === "AbortError");

            if (!isTimeout) {
                console.error(err);
            }

            if (isTimeout) {
                setSubmitError(
                    `Server tidak merespons saat ${stage} (lebih dari ${
                        REQUEST_TIMEOUT_MS / 1000
                    } detik). Cek koneksi internet dan pastikan backend berjalan di ${API_BASE_URL}.`
                );
            } else if (err instanceof TypeError) {
                setSubmitError(
                    `Backend tidak bisa dihubungi saat ${stage}. Pastikan backend jalan di ${API_BASE_URL}.`
                );
            } else {
                setSubmitError(
                    err instanceof Error
                        ? err.message
                        : "Terjadi kesalahan saat mengirim pendaftaran."
                );
            }
        } finally {
            setIsSubmitting(false);
        }
    };

    return (
        
        <main
            className="relative z-0"
            style={{
                minHeight: "100vh",
                isolation: "isolate",
                paddingTop: "clamp(90px, 10vw, 125px)",
            }}
        >
            {/* BACKGROUND */}
            <Image
                src="/images/home/bg-form-olim-individu.png"
                alt=""
                fill
                priority
                sizes="100vw"
                style={{
                    objectFit: "cover",
                    objectPosition: "center top",
                    zIndex: -2,
                }}
            />

            {/* OVERLAY */}
            <div
                aria-hidden="true"
                style={{
                    position: "absolute",
                    inset: 0,
                    zIndex: -1,
                    pointerEvents: "none",
                    background:
                        "linear-gradient(to bottom, rgba(0,0,0,.04), rgba(0,0,0,.35) 42%, #000 100%)",
                }}
            />

            <div
                style={{
                    width: "calc(100% - 32px)",
                    maxWidth: 850,
                    margin: "0 auto",
                    display: "flex",
                    flexDirection: "column",
                    gap: 14,
                    boxSizing: "border-box",
                    paddingBottom: 24,
                }}
            >
                {/* TITLE */}
                <div
                    style={{
                        width: "min(100%, 580px)",
                        alignSelf: "center",
                        textAlign: "center",
                        background: "#160800",
                        border: "2px solid #ffb400",
                        borderRadius: 28,
                        padding: "17px 20px",
                        color: "#ffb400",
                        fontSize: "clamp(14px, 1.7vw, 20px)",
                        fontWeight: 900,
                        textTransform: "uppercase",
                    }}
                >
                    PENDAFTARAN OLIMPIADE SAINS MANDIRI
                </div>

                {/* STATUS PEMERIKSAAN AKUN */}
                {(isCheckingAccount || accountCheckError || registrationBlockReason || hasPreviousSelfRegistration) && (
                    <div
                        role="status"
                        style={{
                            width: "min(100%, 700px)",
                            alignSelf: "center",
                            boxSizing: "border-box",
                            background: "#080808",
                            border: `1.5px solid ${registrationBlockReason || accountCheckError ? "#ff5555" : "#ffb400"}`,
                            borderRadius: 16,
                            padding: "12px 16px",
                            color: registrationBlockReason || accountCheckError ? "#ff7777" : "#ffb400",
                            fontSize: 12,
                            lineHeight: 1.6,
                        }}
                    >
                        {isCheckingAccount && "Memeriksa pendaftaran akun..."}
                        {!isCheckingAccount && accountCheckError && accountCheckError}
                        {!isCheckingAccount && registrationBlockReason && registrationBlockReason}
                        {!isCheckingAccount && !accountCheckError && !registrationBlockReason && hasPreviousSelfRegistration &&
                            "Biodata diisi otomatis dari pendaftaran sebelumnya. Kamu hanya perlu memilih cabang yang berbeda."}
                    </div>
                )}

                {/* INFORMATION BANNER */}
                <div
                    style={{
                        width: "min(100%, 700px)",
                        alignSelf: "center",
                        background: "#000",
                        border: "1.5px solid #ffb400",
                        borderRadius: 22,
                        padding: "16px 18px",
                        display: "flex",
                        alignItems: "center",
                        flexWrap: "wrap",
                        gap: 12,
                    }}
                >
                    <span
                        aria-hidden="true"
                        style={{
                            color: "#ffb400",
                            border: "1.5px solid #ffb400",
                            width: 22,
                            height: 22,
                            borderRadius: "50%",
                            display: "inline-flex",
                            alignItems: "center",
                            justifyContent: "center",
                            fontWeight: 900,
                            flexShrink: 0,
                            fontSize: 12,
                        }}
                    >
                        !
                    </span>

                    <strong
                        style={{
                            color: "#ffb400",
                            fontSize: 10,
                            flex: "1 1 180px",
                        }}
                    >
                        Pastikan data yang kamu isi sudah sesuai
                    </strong>

                    <a
                        href="https://drive.google.com/file/d/1cxJI8nhiXqghEnz0aob28ZAhwfbAI6sy/view?usp=sharing"
                        target="_blank"
                        rel="noopener noreferrer"
                        title="Guidebook"
                        style={{
                            ...linkButtonStyle,
                            textDecoration: "none",
                        }}
                    >
                        Lihat guidebook ↗
                    </a>

                    <a
                        href="https://drive.google.com/file/d/1Tflq9U9gp-oV8W5cLw-aCiIpknxXmKPS/view?usp=drive_link"
                        target="_blank"
                        rel="noopener noreferrer"
                        title="Twibbon"
                        style={{
                            ...linkButtonStyle,
                            textDecoration: "none",
                        }}
                    >
                        Lihat twibbon ↗
                    </a>
                </div>

                {/* MAIN PANEL */}
                <section style={panelStyle}>
                    {/* PROGRESS */}
                    <nav
                        aria-label="Progress pendaftaran"
                        style={{
                            display: "flex",
                            alignItems: "flex-start",
                            justifyContent: "center",
                            maxWidth: 500,
                            width: "100%",
                            margin: "4px auto 14px",
                        }}
                    >
                        {steps.map((item, index) => (
                            <div
                                key={item.number}
                                style={{
                                    display: "flex",
                                    alignItems: "center",
                                    flex: index < steps.length - 1 ? 1 : "0 0 auto",
                                    minWidth: 0,
                                }}
                            >
                                <div
                                    style={{
                                        display: "flex",
                                        flexDirection: "column",
                                        alignItems: "center",
                                        gap: 8,
                                    }}
                                >
                                    <div
                                        aria-current={
                                            step === item.number ? "step" : undefined
                                        }
                                        style={{
                                            width: "clamp(40px, 5vw, 56px)",
                                            height: "clamp(46px, 6vw, 62px)",
                                            border: "2px solid #ffb400",
                                            borderRadius: 17,
                                            display: "flex",
                                            alignItems: "center",
                                            justifyContent: "center",
                                            background:
                                                step === item.number ? "#ffb400" : "#000",
                                            color:
                                                step === item.number ? "#000" : "#ffb400",
                                            fontSize: 14,
                                            fontWeight: 900,
                                            transition: "all .3s ease",
                                        }}
                                    >
                                        {item.number}
                                    </div>

                                    <span
                                        style={{
                                            border: "1.5px solid #ffb400",
                                            color: "#ffb400",
                                            background: "#000",
                                            borderRadius: 14,
                                            padding: "5px 7px",
                                            fontSize: "clamp(6px, .75vw, 9px)",
                                            fontWeight: 900,
                                            whiteSpace: "nowrap",
                                            textAlign: "center",
                                        }}
                                    >
                                        {item.label}
                                    </span>
                                </div>

                                {index < steps.length - 1 && (
                                    <div
                                        aria-hidden="true"
                                        style={{
                                            height: 1,
                                            background: "#ffb400",
                                            flex: 1,
                                            minWidth: 8,
                                            margin: "0 5px 28px",
                                        }}
                                    />
                                )}
                            </div>
                        ))}
                    </nav>

                    {/* STEP 1 */}
                    {step === 1 && (
                        <form
                            onSubmit={(event) => {
                                event.preventDefault();
                                goToPayment();
                            }}
                            style={{
                                display: "flex",
                                flexDirection: "column",
                                gap: 9,
                                padding: "12px 4px 0",
                            }}
                        >
                            <div
                                style={{
                                    display: "flex",
                                    flexDirection: "column",
                                    gap: 7,
                                }}
                            >
                                <label htmlFor="participantName" style={labelStyle}>
                                    NAMA LENGKAP*
                                </label>

                                <input
                                    id="participantName"
                                    value={participantName}
                                    onChange={(event) =>
                                        setParticipantName(event.target.value)
                                    }
                                    readOnly={hasPreviousSelfRegistration}
                                    autoComplete="name"
                                    maxLength={100}
                                    required
                                    style={inputStyle}
                                />

                                <small
                                    style={{
                                        display: "block",
                                        color: "#ddd",
                                        fontSize: 9,
                                    }}
                                >
                                    Isi sesuai dengan nama yang tercantum pada rapor atau kartu pelajar.
                                </small>
                            </div>

                            <div
                                style={{
                                    display: "flex",
                                    flexDirection: "column",
                                    gap: 7,
                                }}
                            >
                                <label htmlFor="school" style={labelStyle}>
                                    ASAL SEKOLAH*
                                </label>

                                <input
                                    id="school"
                                    value={school}
                                    onChange={(event) => setSchool(event.target.value)}
                                    readOnly={hasPreviousSelfRegistration}
                                    placeholder=""
                                    autoComplete="organization"
                                    maxLength={150}
                                    required
                                    style={inputStyle}
                                />

                                <small
                                    style={{
                                        display: "block",
                                        color: "#ddd",
                                        fontSize: 9,
                                    }}
                                >
                                    Isi dengan nama sekolah peserta.
                                </small>
                            </div>

                            <div
                                style={{
                                    display: "flex",
                                    flexDirection: "column",
                                    gap: 7,
                                }}
                            >
                                <label htmlFor="participantPhone" style={labelStyle}>
                                    NOMOR WHATSAPP*
                                </label>

                                <input
                                    id="participantPhone"
                                    type="tel"
                                    value={participantPhone}
                                    onChange={(event) =>
                                        setParticipantPhone(event.target.value)
                                    }
                                    readOnly={hasPreviousSelfRegistration}
                                    autoComplete="tel"
                                    placeholder="081234567890"
                                    required
                                    style={inputStyle}
                                />

                                <small
                                    style={{
                                        display: "block",
                                        color: "#ddd",
                                        fontSize: 9,
                                    }}
                                >
                                    Isi dengan nomor whatsapp peserta.
                                </small>
                            </div>

                            <div
                                style={{
                                    borderTop: "1px solid #b98200",
                                    marginTop: 70,
                                    paddingTop: 13,
                                    display: "flex",
                                    flexDirection: "column",
                                    gap: 12,
                                }}
                            >
                                <button
                                    type="submit"
                                    disabled={isCheckingAccount || Boolean(accountCheckError) || Boolean(registrationBlockReason)}
                                    className="futsal-btn-primary"
                                    style={{
                                        ...primaryButtonStyle,
                                        opacity: isCheckingAccount || accountCheckError || registrationBlockReason ? 0.55 : 1,
                                        cursor: isCheckingAccount || accountCheckError || registrationBlockReason ? "not-allowed" : "pointer",
                                    }}
                                >
                                    {isCheckingAccount ? "MEMERIKSA AKUN..." : "LANJUT"}
                                </button>
                            </div>
                        </form>
                    )}

                    {/* STEP 2 */}
                    {step === 2 && (
                        <div
                            style={{
                                display: "flex",
                                flexDirection: "column",
                                gap: 14,
                                maxWidth: 700,
                                margin: "0 auto",
                            }}
                        >
                            {/* ACCOUNT INFORMATION */}
                            <section style={activeSectionStyle}>
                                <div
                                    style={{
                                        display: "flex",
                                        justifyContent: "space-between",
                                        alignItems: "center",
                                        flexWrap: "wrap",
                                        gap: 10,
                                    }}
                                >
                                    <strong
                                        style={{
                                            color: "#ffb400",
                                            fontSize: 12,
                                        }}
                                    >
                                        REKENING RESMI PANITIA ARMASO:
                                    </strong>

                                    <strong
                                        style={{
                                            color: "#ffb400",
                                            fontSize: 12,
                                        }}
                                    >
                                        Rp 35.000 (1 Peserta)
                                    </strong>
                                </div>

                                <div
                                    style={{
                                        display: "flex",
                                        justifyContent: "space-between",
                                        alignItems: "center",
                                        flexWrap: "wrap",
                                        gap: 8,
                                        color: "#ddd",
                                        fontSize: 10,
                                        marginTop: 10,
                                    }}
                                >
                                    <span>Bank Rakyat Indonesia (BRI): {ACCOUNT_NUMBER}</span>
                                    <strong>{ACCOUNT_OWNER}</strong>
                                </div>
                            </section>

                            {/* PAYMENT SUMMARY */}
                            <section style={activeSectionStyle}>
                                <div
                                    style={{
                                        display: "flex",
                                        alignItems: "center",
                                        gap: 10,
                                        marginBottom: 16,
                                    }}
                                >
                                    <span
                                        aria-hidden="true"
                                        style={{
                                            color: "#ffb400",
                                            fontSize: 24,
                                            lineHeight: 1,
                                        }}
                                    >
                                        ♙
                                    </span>

                                    <strong
                                        style={{
                                            color: "#ffb400",
                                            fontSize: 11,
                                        }}
                                    >
                                        JUMLAH PESERTA
                                    </strong>
                                </div>

                                <div
                                    style={{
                                        display: "grid",
                                        gridTemplateColumns: "minmax(0, 1fr) auto",
                                        gap: 12,
                                    }}
                                >
                                    <div
                                        style={{
                                            border: "1px solid #ffb400",
                                            borderRadius: 11,
                                            padding: 9,
                                        }}
                                    >
                                        <small
                                            style={{
                                                display: "block",
                                                color: "#ffb400",
                                                fontSize: 9,
                                                fontWeight: 900,
                                            }}
                                        >
                                            TOTAL PESERTA
                                        </small>

                                        <strong
                                            style={{
                                                display: "block",
                                                marginTop: 6,
                                                fontSize: 10,
                                            }}
                                        >
                                            1 PESERTA
                                        </strong>
                                    </div>

                                    <div
                                        style={{
                                            border: "1px solid #ffb400",
                                            borderRadius: 11,
                                            padding: 9,
                                            minWidth: 95,
                                        }}
                                    >
                                        <small
                                            style={{
                                                display: "block",
                                                color: "#ffb400",
                                                fontSize: 8,
                                                fontWeight: 900,
                                            }}
                                        >
                                            TARIF PER PESERTA
                                        </small>

                                        <strong
                                            style={{
                                                display: "block",
                                                marginTop: 6,
                                                fontSize: 12,
                                            }}
                                        >
                                            {formatRupiah(PRICE_PER_STUDENT)}
                                        </strong>
                                    </div>
                                </div>

                                <div
                                    style={{
                                        border: "1px solid #ffb400",
                                        borderRadius: 11,
                                        padding: 11,
                                        marginTop: 16,
                                        display: "flex",
                                        justifyContent: "space-between",
                                        alignItems: "center",
                                        flexWrap: "wrap",
                                        gap: 10,
                                    }}
                                >
                                    <div>
                                        <strong
                                            style={{
                                                color: "#ffb400",
                                                fontSize: 11,
                                            }}
                                        >
                                            TOTAL PEMBAYARAN KESELURUHAN
                                        </strong>

                                        <small
                                            style={{
                                                display: "block",
                                                color: "#ddd",
                                                marginTop: 6,
                                                fontSize: 9,
                                            }}
                                        >
                                            1 peserta × Rp 35.000
                                        </small>
                                    </div>

                                    <strong
                                        style={{
                                            color: "#ffb400",
                                            fontSize: 14,
                                        }}
                                    >
                                        {formatRupiah(totalPayment)}
                                    </strong>
                                </div>
                            </section>

                            {/* BUTTONS */}
                            <div
                                style={{
                                    borderTop: "1px solid #b98200",
                                    paddingTop: 13,
                                    display: "flex",
                                    flexDirection: "column",
                                    gap: 12,
                                }}
                            >
                                <button
                                    type="button"
                                    onClick={() => changeStep(3)}
                                    className="futsal-btn-primary"
                                    style={primaryButtonStyle}
                                >
                                    LANJUT
                                </button>

                                <button
                                    type="button"
                                    onClick={() => changeStep(1)}
                                    className="futsal-btn-secondary"
                                    style={secondaryButtonStyle}
                                >
                                    KEMBALI
                                </button>
                            </div>
                        </div>
                    )}

                    {/* STEP 3 */}
                    {step === 3 && (
                        <form
                            onSubmit={handleSubmit}
                            style={{
                                display: "flex",
                                flexDirection: "column",
                                gap: 16,
                                maxWidth: 700,
                                margin: "0 auto",
                            }}
                        >
                            {/* ACCOUNT INFORMATION */}
                            <section style={activeSectionStyle}>
                                <div
                                    style={{
                                        display: "flex",
                                        justifyContent: "space-between",
                                        alignItems: "center",
                                        flexWrap: "wrap",
                                        gap: 10,
                                    }}
                                >
                                    <strong
                                        style={{
                                            color: "#ffb400",
                                            fontSize: 11,
                                        }}
                                    >
                                        REKENING RESMI PANITIA ARMASO:
                                    </strong>

                                    <strong
                                        style={{
                                            color: "#ffb400",
                                            fontSize: 11,
                                        }}
                                    >
                                        Rp 35.000 (1 Peserta)
                                    </strong>
                                </div>

                                <div
                                    style={{
                                        color: "#ddd",
                                        fontSize: 10,
                                        marginTop: 10,
                                        lineHeight: 1.7,
                                    }}
                                >
                                    Bank Rakyat Indonesia (BRI): {ACCOUNT_NUMBER}
                                </div>

                                <strong
                                    style={{
                                        display: "block",
                                        color: "#ddd",
                                        fontSize: 10,
                                        marginTop: 6,
                                    }}
                                >
                                    {ACCOUNT_OWNER}
                                </strong>
                            </section>

                            {/* UPLOAD */}
                            <section>
                                <input
                                    ref={fileInputRef}
                                    id="paymentProof"
                                    type="file"
                                    accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
                                    onChange={handleFileChange}
                                    style={{ display: "none" }}
                                />

                                {!paymentProof ? (
                                    <label
                                        htmlFor="paymentProof"
                                        style={{
                                            minHeight: 190,
                                            border: "1.5px dashed #ffb400",
                                            borderRadius: 16,
                                            background: "rgba(90,31,0,.92)",
                                            display: "flex",
                                            flexDirection: "column",
                                            alignItems: "center",
                                            justifyContent: "center",
                                            textAlign: "center",
                                            gap: 13,
                                            padding: 22,
                                            cursor: "pointer",
                                            boxSizing: "border-box",
                                        }}
                                    >
                                        <span
                                            aria-hidden="true"
                                            style={{
                                                fontSize: 38,
                                                color: "#ffb400",
                                            }}
                                        >
                                            ▤
                                        </span>

                                        <strong
                                            style={{
                                                color: "#ffb400",
                                                fontSize: 13,
                                            }}
                                        >
                                            KLIK UNTUK UNGGAH BUKTI TRANSFER
                                        </strong>

                                        <small
                                            style={{
                                                color: "#ddd",
                                                fontSize: 9,
                                            }}
                                        >
                                            Format JPG, PNG, atau WEBP (Ukuran Maksimal 5MB)
                                        </small>
                                    </label>
                                ) : (
                                    <div
                                        style={{
                                            border: "1.5px solid #ffb400",
                                            borderRadius: 16,
                                            background: "rgba(0,0,0,.9)",
                                            padding: 18,
                                            display: "flex",
                                            alignItems: "center",
                                            justifyContent: "space-between",
                                            gap: 14,
                                            flexWrap: "wrap",
                                        }}
                                    >
                                        <div style={{ minWidth: 0 }}>
                                            <strong
                                                style={{
                                                    overflowWrap: "anywhere",
                                                    fontSize: 12,
                                                }}
                                            >
                                                {paymentProof.name}
                                            </strong>

                                            <small
                                                style={{
                                                    display: "block",
                                                    color: "#ffb400",
                                                    marginTop: 7,
                                                }}
                                            >
                                                {(paymentProof.size / 1024).toFixed(1)} KB ·
                                                Siap diunggah
                                            </small>
                                        </div>

                                        <button
                                            type="button"
                                            onClick={removeFile}
                                            disabled={isSubmitting}
                                            style={secondaryButtonStyle}
                                        >
                                            HAPUS FILE
                                        </button>
                                    </div>
                                )}
                            </section>

                            {/* ERROR MESSAGE */}
                            {submitError && (
                                <p
                                    role="alert"
                                    style={{
                                        color: "#ff6b6b",
                                        fontSize: 12,
                                        textAlign: "center",
                                        margin: 0,
                                    }}
                                >
                                    {submitError}
                                </p>
                            )}

                            {/* BUTTONS */}
                            <div
                                style={{
                                    borderTop: "1px solid #b98200",
                                    paddingTop: 13,
                                    display: "flex",
                                    flexDirection: "column",
                                    gap: 12,
                                }}
                            >
                                <button
                                    type="submit"
                                    disabled={isSubmitting}
                                    className="futsal-btn-primary"
                                    style={{
                                        ...primaryButtonStyle,
                                        opacity: isSubmitting ? 0.6 : 1,
                                        cursor: isSubmitting
                                            ? "not-allowed"
                                            : "pointer",
                                    }}
                                >
                                    {isSubmitting
                                        ? "MENGIRIM..."
                                        : "KIRIM PENDAFTARAN"}
                                </button>

                                <button
                                    type="button"
                                    onClick={() => changeStep(2)}
                                    disabled={isSubmitting}
                                    className="futsal-btn-secondary"
                                    style={secondaryButtonStyle}
                                >
                                    KEMBALI
                                </button>
                            </div>
                        </form>
                    )}

                    {/* PANEL FOOTER */}
                    <footer
                        style={{
                            borderTop: "1px solid rgba(255,180,0,.35)",
                            marginTop: 24,
                            paddingTop: 16,
                            color: "#ddd",
                            textAlign: "center",
                            fontSize: 11,
                            lineHeight: 1.6,
                        }}
                    >
                        Data pendaftaran dan bukti transfer akan diverifikasi oleh
                        panitia pelaksana ARMASO 2027.
                    </  footer>
                </section>
            </div>
        </main>
    );
}