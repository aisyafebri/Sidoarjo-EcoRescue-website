import {
  ArrowRight,
  Camera,
  CheckCircle2,
  Droplets,
  MapPin,
  Recycle,
  ShieldAlert,
  Sparkles,
  Users,
} from "lucide-react";
import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { LeafletMap } from "../components/LeafletMap";
import { ReportDetailModal } from "../components/ReportDetailModal";
import { useApp } from "../context/AppContext";
import { DISTRICTS } from "../data/sidoarjoSeed";
import { Report } from "../types";

export function LandingPage() {
  const { reports, alerts, currentUser } = useApp();
  const [mapFilter, setMapFilter] = useState<"all" | "sampah" | "banjir">("all");
  const [selectedReport, setSelectedReport] = useState<Report | null>(null);

  const stats = useMemo(() => {
    const wasteCount = reports.filter((r) => r.category === "sampah").length;
    const floodCount = reports.filter((r) => r.category === "banjir").length;
    const resolvedCount = reports.filter((r) => r.status === "selesai").length;
    const activeAlerts = alerts.filter((a) => a.isActive && a.level !== "Normal").length;
    return {
      total: reports.length,
      wasteCount,
      floodCount,
      resolvedCount,
      activeAlerts,
      districtCount: DISTRICTS.length,
    };
  }, [reports, alerts]);

  const publicMapReports = useMemo(() => {
    if (mapFilter === "all") return reports;
    return reports.filter((r) => r.category === mapFilter);
  }, [reports, mapFilter]);

  return (
    <div className="min-h-screen bg-white text-slate-900">
      {/* Top Bar Contract: Zone 1 (Wordmark) - Zone 2 (4-5 Links) - Zone 3 (1 Primary Action) */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between gap-8">
          <Link
            to="/"
            className="text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0"
          >
            Sidoarjo EcoRescue
          </Link>

          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-600">
            <a
              href="#tentang"
              className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0"
            >
              Tentang
            </a>
            <a
              href="#fitur"
              className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0"
            >
              Fitur Utama
            </a>
            <a
              href="#cara-kerja"
              className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0"
            >
              Cara Kerja
            </a>
            <a
              href="#peta-publik"
              className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0"
            >
              Peta Lingkungan
            </a>
          </nav>

          <div className="shrink-0">
            <Link
              to={currentUser ? "/app" : "/login"}
              className="inline-flex items-center justify-center px-4 py-2 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg transition-colors whitespace-nowrap shrink-0"
            >
              {currentUser ? "Buka Dashboard" : "Masuk Platform"}
            </Link>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="max-w-7xl mx-auto px-6 pt-12 pb-16 lg:pt-16 lg:pb-20">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-stretch">
          <div className="lg:col-span-6 flex flex-col justify-center space-y-6">
            <p className="text-xs font-medium text-emerald-700 tracking-wide">
              Kabupaten Sidoarjo, Jawa Timur · Peduli Lingkungan, Cegah Bencana, Selamatkan Sidoarjo
            </p>
            <h1 className="text-4xl sm:text-5xl font-extrabold tracking-tight text-slate-950 leading-[1.12] max-w-2xl">
              Together, We Build a Cleaner and Safer Sidoarjo.
            </h1>
            <p className="text-base sm:text-lg text-slate-600 leading-relaxed max-w-xl">
              Platform digital terpadu untuk melaporkan sampah, memantau banjir, dan membangun
              lingkungan Sidoarjo yang lebih bersih dan tangguh.
            </p>
            <div className="flex flex-wrap items-center gap-3 pt-2">
              <Link
                to={currentUser ? "/app/lapor" : "/login"}
                className="inline-flex items-center gap-2 px-5 py-3 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold transition-colors whitespace-nowrap"
              >
                Mulai Melapor
                <ArrowRight className="w-4 h-4" />
              </Link>
              <a
                href="#peta-publik"
                className="inline-flex items-center gap-2 px-5 py-3 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-800 text-sm font-semibold transition-colors whitespace-nowrap"
              >
                <MapPin className="w-4 h-4 text-sky-600" />
                Pantau Peta Lingkungan
              </a>
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="relative h-72 sm:h-96 lg:h-full min-h-[340px] rounded-2xl overflow-hidden border border-slate-200 bg-slate-100">
              <img
                src="/src/assets/images/hero_sidoarjo_city_1797058633684.jpg"
                alt="Infrastruktur kanal hijau dan tata kota tangguh banjir Kabupaten Sidoarjo"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-slate-950/75 via-slate-950/20 to-transparent flex items-end p-6">
                <div className="text-white space-y-1">
                  <p className="text-xs font-medium text-emerald-300">
                    Pemantauan Terpadu 8 Kecamatan
                  </p>
                  <p className="text-sm font-semibold">
                    Integrasi Pelaporan Warga, Petugas Lapangan, dan Analitik Pemerintah Daerah
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Full-Width Demo Statistics Strip */}
        <div className="mt-12 pt-8 border-t border-slate-200">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
              Ringkasan Kondisi Terpantau
            </h2>
            <span className="text-xs font-mono text-slate-500">
              DATA SIMULASI · {stats.districtCount} Kecamatan
            </span>
          </div>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="p-5 rounded-xl border border-slate-200 bg-slate-50/70">
              <p className="text-xs text-slate-500">Laporan Sampah Tercatat</p>
              <p className="text-3xl font-bold text-slate-900 mt-1 font-mono tabular-nums">
                {stats.wasteCount}
              </p>
            </div>
            <div className="p-5 rounded-xl border border-slate-200 bg-slate-50/70">
              <p className="text-xs text-slate-500">Laporan Banjir &amp; Genangan</p>
              <p className="text-3xl font-bold text-sky-700 mt-1 font-mono tabular-nums">
                {stats.floodCount}
              </p>
            </div>
            <div className="p-5 rounded-xl border border-slate-200 bg-slate-50/70">
              <p className="text-xs text-slate-500">Penanganan Selesai</p>
              <p className="text-3xl font-bold text-emerald-700 mt-1 font-mono tabular-nums">
                {stats.resolvedCount}
              </p>
            </div>
            <div className="p-5 rounded-xl border border-slate-200 bg-slate-50/70">
              <p className="text-xs text-slate-500">Peringatan Wilayah Aktif</p>
              <p className="text-3xl font-bold text-orange-600 mt-1 font-mono tabular-nums">
                {stats.activeAlerts}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* About & Problem Section */}
      <section id="tentang" className="bg-slate-50 border-y border-slate-200 py-16">
        <div className="max-w-7xl mx-auto px-6">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
            <div className="lg:col-span-5 space-y-4">
              <p className="text-xs font-semibold text-emerald-700">Tentang Aplikasi</p>
              <h2 className="text-2xl sm:text-3xl font-bold text-slate-900">
                Menjawab Dua Tantangan Lingkungan Utama di Kabupaten Sidoarjo
              </h2>
              <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
                Sidoarjo EcoRescue menghubungkan partisipasi aktif masyarakat dengan kecepatan
                respons petugas lapangan dan ketepatan keputusan pemerintah daerah melalui satu
                sistem informasi geospasial.
              </p>
            </div>

            <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-6">
              <div className="p-6 rounded-xl bg-white border border-slate-200 space-y-3">
                <div className="w-10 h-10 rounded-lg bg-emerald-50 text-emerald-700 flex items-center justify-center">
                  <Recycle className="w-5 h-5" />
                </div>
                <h3 className="text-base font-bold text-slate-900">
                  01. Penumpukan &amp; Sampah Liar
                </h3>
                <p className="text-sm text-slate-600 leading-relaxed">
                  Titik tumpukan sampah di bahu jalan, pasar, dan saluran sungai sering terlambat
                  terdeteksi sehingga menurunkan kebersihan lingkungan dan memicu penyumbatan
                  saluran air.
                </p>
              </div>

              <div className="p-6 rounded-xl bg-white border border-slate-200 space-y-3">
                <div className="w-10 h-10 rounded-lg bg-sky-50 text-sky-700 flex items-center justify-center">
                  <Droplets className="w-5 h-5" />
                </div>
                <h3 className="text-base font-bold text-slate-900">
                  02. Genangan &amp; Risiko Banjir
                </h3>
                <p className="text-sm text-slate-600 leading-relaxed">
                  Curah hujan tinggi dan drainase tersumbat memerlukan pemetaan genangan yang cepat
                  agar akses jalan yang aman serta tindakan penyedotan dapat diprioritaskan tepat
                  sasaran.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Main Features Bento Grid */}
      <section id="fitur" className="max-w-7xl mx-auto px-6 py-16">
        <div className="max-w-2xl mb-10 space-y-2">
          <p className="text-xs font-semibold text-sky-700">Fitur Utama Platform</p>
          <h2 className="text-2xl sm:text-3xl font-bold text-slate-900">
            Satu Ekosistem untuk Warga, Petugas, dan Pemerintah
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="md:col-span-2 p-6 rounded-2xl border border-slate-200 bg-white flex flex-col justify-between gap-6">
            <div className="space-y-2">
              <div className="inline-flex items-center gap-2 text-xs font-semibold text-emerald-700">
                <Sparkles className="w-4 h-4" />
                Manajemen Sampah &amp; Klasifikasi AI
              </div>
              <h3 className="text-xl font-bold text-slate-900">
                Pelaporan Sampah Terpandu Koordinat GPS &amp; Analisis Foto Otomatis
              </h3>
              <p className="text-sm text-slate-600 leading-relaxed">
                Unggah foto kondisi sampah dan sistem AI membantu mengidentifikasi jenis limbah
                (plastik, organik, kertas, logam, atau campuran), mendeteksi laporan duplikat,
                serta memetakan status penanganan secara terbuka.
              </p>
            </div>
            <div className="grid grid-cols-2 gap-4 pt-2">
              <img
                src="/src/assets/images/waste_river_cleanup_1797058631959.jpg"
                alt="Dokumentasi pembersihan sampah saluran air"
                referrerPolicy="no-referrer"
                className="w-full h-36 object-cover rounded-xl border border-slate-200"
              />
              <img
                src="/src/assets/images/waste_illegal_dump_1797058634461.jpg"
                alt="Dokumentasi tumpukan sampah liar di tepi jalan"
                referrerPolicy="no-referrer"
                className="w-full h-36 object-cover rounded-xl border border-slate-200"
              />
            </div>
          </div>

          <div className="p-6 rounded-2xl border border-slate-200 bg-slate-900 text-white flex flex-col justify-between gap-6">
            <div className="space-y-3">
              <div className="inline-flex items-center gap-2 text-xs font-semibold text-sky-400">
                <ShieldAlert className="w-4 h-4" />
                FloodWatch Sidoarjo
              </div>
              <h3 className="text-xl font-bold">
                Pemantauan Genangan &amp; Peringatan Keselamatan
              </h3>
              <p className="text-sm text-slate-300 leading-relaxed">
                Catat ketinggian air (cm), kondisi akses jalan, dan lihat peringatan kategori Normal
                hingga Darurat yang dibedakan jelas antara data simulasi, laporan warga, dan pembaruan
                resmi admin.
              </p>
            </div>
            <img
              src="/src/assets/images/flood_street_sidoarjo_1797058634824.jpg"
              alt="Dokumentasi genangan air di permukiman Sidoarjo"
              referrerPolicy="no-referrer"
              className="w-full h-40 object-cover rounded-xl border border-slate-700"
            />
          </div>

          <div className="p-6 rounded-2xl border border-slate-200 bg-white space-y-3">
            <Camera className="w-5 h-5 text-emerald-600" />
            <h3 className="text-base font-bold text-slate-900">
              Bukti Penanganan Sebelum &amp; Sesudah
            </h3>
            <p className="text-sm text-slate-600 leading-relaxed">
              Petugas lapangan mengambil tugas, mencatat progres, dan mengunggah dokumentasi foto
              sebelum serta sesudah tindakan agar warga dapat memverifikasi penyelesaian.
            </p>
          </div>

          <div className="p-6 rounded-2xl border border-slate-200 bg-white space-y-3">
            <Users className="w-5 h-5 text-sky-600" />
            <h3 className="text-base font-bold text-slate-900">
              Pelacakan Tiket Real-Time
            </h3>
            <p className="text-sm text-slate-600 leading-relaxed">
              Setiap laporan memperoleh nomor tiket unik (ECO-YYYY-XXXX) lengkap dengan riwayat
              perubahan status dari Menunggu Verifikasi hingga Selesai.
            </p>
          </div>

          <div className="p-6 rounded-2xl border border-slate-200 bg-white space-y-3">
            <CheckCircle2 className="w-5 h-5 text-emerald-600" />
            <h3 className="text-base font-bold text-slate-900">
              Analitik Wilayah &amp; Ekspor CSV
            </h3>
            <p className="text-sm text-slate-600 leading-relaxed">
              Administrator memantau beban laporan per kecamatan, performa penyelesaian tugas
              petugas, serta mengunduh laporan terfilter dalam format CSV.
            </p>
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section id="cara-kerja" className="bg-slate-50 border-y border-slate-200 py-16">
        <div className="max-w-7xl mx-auto px-6">
          <div className="max-w-2xl mb-10 space-y-2">
            <p className="text-xs font-semibold text-emerald-700">Alur Penanganan</p>
            <h2 className="text-2xl sm:text-3xl font-bold text-slate-900">
              Cara Kerja Sidoarjo EcoRescue
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {[
              {
                num: "01. Lapor & Tandai Lokasi",
                desc: "Warga mengirim laporan sampah atau banjir disertai foto dan koordinat GPS otomatis.",
              },
              {
                num: "02. Analisis AI & Verifikasi",
                desc: "AI mengklasifikasi jenis sampah/risiko, mendeteksi duplikat, dan Admin memverifikasi prioritas.",
              },
              {
                num: "03. Penugasan Petugas",
                desc: "Petugas lapangan mengambil tugas terdekat dan memperbarui progres penanganan.",
              },
              {
                num: "04. Selesai & Terpantau",
                desc: "Bukti foto sesudah diunggah, status berubah menjadi Selesai, dan warga menerima notifikasi.",
              },
            ].map((step) => (
              <div
                key={step.num}
                className="p-6 rounded-xl bg-white border border-slate-200 space-y-2"
              >
                <h3 className="text-sm font-bold text-slate-900">{step.num}</h3>
                <p className="text-sm text-slate-600 leading-relaxed">{step.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Public Interactive Map Section */}
      <section id="peta-publik" className="max-w-7xl mx-auto px-6 py-16 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div className="space-y-1.5">
            <p className="text-xs font-semibold text-sky-700">
              Peta Persebaran Laporan Aplikasi · DATA SIMULASI
            </p>
            <h2 className="text-2xl sm:text-3xl font-bold text-slate-900">
              Peta Lingkungan Kabupaten Sidoarjo
            </h2>
            <p className="text-sm text-slate-600">
              Klik marker pada peta untuk melihat detail laporan sampah dan genangan yang tercatat di
              dalam aplikasi.
            </p>
          </div>

          <div className="inline-flex items-center gap-1 p-1 bg-slate-100 rounded-lg border border-slate-200 self-start sm:self-auto">
            {(
              [
                { id: "all", label: "Semua Laporan" },
                { id: "sampah", label: "Sampah" },
                { id: "banjir", label: "Banjir" },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setMapFilter(tab.id)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                  mapFilter === tab.id
                    ? "bg-white text-slate-900 shadow-sm"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        <LeafletMap
          reports={publicMapReports}
          mode="all"
          heightClass="h-[460px]"
          onSelectReport={setSelectedReport}
        />
      </section>

      {/* Footer */}
      <footer className="bg-slate-900 text-slate-300 border-t border-slate-800">
        <div className="max-w-7xl mx-auto px-6 py-12 grid grid-cols-1 md:grid-cols-3 gap-8">
          <div className="space-y-2">
            <p className="text-base font-bold text-white">Sidoarjo EcoRescue</p>
            <p className="text-xs text-slate-400">
              "Peduli Lingkungan, Cegah Bencana, Selamatkan Sidoarjo."
            </p>
          </div>
          <div className="space-y-2 text-xs">
            <p className="font-semibold text-white">Navigasi Cepat</p>
            <div className="flex flex-wrap gap-4">
              <Link to="/login" className="hover:text-white">
                Masuk Akun
              </Link>
              <Link to="/register" className="hover:text-white">
                Daftar Warga
              </Link>
              <a href="#peta-publik" className="hover:text-white">
                Peta Lingkungan
              </a>
            </div>
          </div>
          <div className="space-y-1 text-xs text-slate-400">
            <p className="font-semibold text-white">Cakupan Demonstrasi</p>
            <p>
              Kabupaten Sidoarjo (Sidoarjo, Taman, Waru, Candi, Tulangan, Sukodono, Sedati, Krian).
            </p>
            <p className="text-slate-500 pt-1">
              Data bawaan ditandai DATA SIMULASI dan bukan pembacaan sensor BMKG real-time.
            </p>
          </div>
        </div>
      </footer>

      <ReportDetailModal report={selectedReport} onClose={() => setSelectedReport(null)} />
    </div>
  );
}
