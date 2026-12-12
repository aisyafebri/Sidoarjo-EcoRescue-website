import { ArrowLeft, KeyRound, ShieldCheck, UserPlus } from "lucide-react";
import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useApp } from "../context/AppContext";
import { DISTRICTS } from "../data/sidoarjoSeed";

interface AuthPageProps {
  initialMode?: "login" | "register";
}

export function AuthPage({ initialMode = "login" }: AuthPageProps) {
  const navigate = useNavigate();
  const { login, register } = useApp();

  const [mode, setMode] = useState<"login" | "register">(initialMode);
  const [error, setError] = useState<string | null>(null);

  // Login form state
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  // Register form state
  const [regName, setRegName] = useState("");
  const [regEmail, setRegEmail] = useState("");
  const [regPassword, setRegPassword] = useState("");
  const [regPhone, setRegPhone] = useState("");
  const [regDistrictId, setRegDistrictId] = useState(DISTRICTS[0].id);

  const handleLoginSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!email.trim() || !password) {
      setError("Email dan kata sandi wajib diisi.");
      return;
    }
    const res = login(email, password);
    if (!res.ok) {
      setError(res.error || "Gagal masuk.");
      return;
    }
    navigate("/app");
  };

  const handleDemoLogin = (demoEmail: string, demoPassword: string) => {
    setError(null);
    const res = login(demoEmail, demoPassword);
    if (res.ok) {
      navigate("/app");
    } else {
      setError(res.error || "Gagal masuk akun demo.");
    }
  };

  const handleRegisterSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (regName.trim().length < 3) {
      setError("Nama lengkap minimal 3 karakter.");
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(regEmail.trim())) {
      setError("Format alamat email tidak valid.");
      return;
    }
    if (regPassword.length < 6) {
      setError("Kata sandi minimal 6 karakter.");
      return;
    }
    if (regPhone.trim().length < 8) {
      setError("Nomor telepon wajib diisi dengan benar.");
      return;
    }

    const res = register({
      name: regName,
      email: regEmail,
      password: regPassword,
      phone: regPhone,
      districtId: regDistrictId,
    });
    if (!res.ok) {
      setError(res.error || "Pendaftaran gagal.");
      return;
    }
    navigate("/app");
  };

  return (
    <div className="min-h-screen bg-slate-50 grid grid-cols-1 lg:grid-cols-12">
      {/* Dark Command Left Panel */}
      <div className="lg:col-span-5 bg-slate-900 text-white p-8 lg:p-12 flex flex-col justify-between gap-8">
        <div className="space-y-6">
          <Link
            to="/"
            className="inline-flex items-center gap-2 text-xs font-medium text-slate-300 hover:text-white"
          >
            <ArrowLeft className="w-4 h-4" />
            Kembali ke Beranda
          </Link>
          <div className="space-y-3">
            <p className="text-xs font-semibold text-emerald-400">
              Kabupaten Sidoarjo · Pusat Kendali Lingkungan
            </p>
            <h1 className="text-3xl font-extrabold tracking-tight">Sidoarjo EcoRescue</h1>
            <p className="text-sm text-slate-300 leading-relaxed">
              "Peduli Lingkungan, Cegah Bencana, Selamatkan Sidoarjo." Masuk sesuai peran Anda untuk
              melaporkan kondisi lapangan, menangani tugas, atau mengelola analitik wilayah.
            </p>
          </div>
        </div>

        {/* Demo Accounts Box */}
        <div className="p-5 rounded-xl bg-slate-800/80 border border-slate-700 space-y-3">
          <div className="flex items-center gap-2 text-xs font-semibold text-emerald-400">
            <ShieldCheck className="w-4 h-4" />
            Akun Pengujian Cepat (Mode Demo Lokal)
          </div>
          <p className="text-xs text-slate-300">
            Klik salah satu akun di bawah untuk masuk langsung dan menguji hak akses masing-masing
            peran:
          </p>
          <div className="space-y-2">
            {[
              {
                role: "Administrator",
                email: "admin@ecorescue.id",
                pass: "admin123",
                desc: "Verifikasi laporan, kelola user & peringatan banjir, ekspor CSV",
              },
              {
                role: "Petugas Lapangan",
                email: "petugas@ecorescue.id",
                pass: "petugas123",
                desc: "Ambil tugas, update status penanganan, unggah foto sebelum/sesudah",
              },
              {
                role: "Masyarakat",
                email: "warga@ecorescue.id",
                pass: "warga123",
                desc: "Kirim laporan sampah/banjir, lacak tiket, pantau peta & peringatan",
              },
            ].map((acc) => (
              <button
                key={acc.email}
                type="button"
                onClick={() => handleDemoLogin(acc.email, acc.pass)}
                className="w-full text-left p-3 rounded-lg bg-slate-900/90 hover:bg-slate-950 border border-slate-700 transition-colors cursor-pointer"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-white">{acc.role}</span>
                  <span className="text-[11px] font-mono text-emerald-400">
                    {acc.email} / {acc.pass}
                  </span>
                </div>
                <p className="text-[11px] text-slate-400 mt-1">{acc.desc}</p>
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Form Right Panel */}
      <div className="lg:col-span-7 flex items-center justify-center p-6 sm:p-12">
        <div className="w-full max-w-md bg-white rounded-2xl border border-slate-200 p-6 sm:p-8 space-y-6">
          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg border border-slate-200">
            <button
              type="button"
              onClick={() => {
                setMode("login");
                setError(null);
              }}
              className={`flex-1 py-2 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                mode === "login"
                  ? "bg-white text-slate-900 shadow-sm"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              Masuk Akun
            </button>
            <button
              type="button"
              onClick={() => {
                setMode("register");
                setError(null);
              }}
              className={`flex-1 py-2 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                mode === "register"
                  ? "bg-white text-slate-900 shadow-sm"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              Daftar Masyarakat
            </button>
          </div>

          {error && (
            <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-xs text-rose-700">
              {error}
            </div>
          )}

          {mode === "login" ? (
            <form onSubmit={handleLoginSubmit} className="space-y-4">
              <div>
                <h2 className="text-xl font-bold text-slate-900">Masuk ke Sidoarjo EcoRescue</h2>
                <p className="text-xs text-slate-500 mt-1">
                  Gunakan email dan kata sandi terdaftar atau pilih akun pengujian di samping.
                </p>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Alamat Email
                </label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="nama@ecorescue.id"
                  required
                  className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-600"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Kata Sandi</label>
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Masukkan kata sandi"
                  required
                  className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-600"
                />
              </div>

              <button
                type="submit"
                className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold transition-colors cursor-pointer"
              >
                <KeyRound className="w-4 h-4" />
                Masuk Sekarang
              </button>
            </form>
          ) : (
            <form onSubmit={handleRegisterSubmit} className="space-y-4">
              <div>
                <h2 className="text-xl font-bold text-slate-900">Registrasi Akun Warga</h2>
                <p className="text-xs text-slate-500 mt-1">
                  Akun baru otomatis terdaftar dengan peran Masyarakat untuk melaporkan kondisi
                  lingkungan Sidoarjo.
                </p>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Nama Lengkap
                </label>
                <input
                  type="text"
                  value={regName}
                  onChange={(e) => setRegName(e.target.value)}
                  placeholder="Contoh: Ahmad Fauzi"
                  required
                  className="w-full px-3.5 py-2 text-sm rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-600"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Email</label>
                  <input
                    type="email"
                    value={regEmail}
                    onChange={(e) => setRegEmail(e.target.value)}
                    placeholder="warga@email.id"
                    required
                    className="w-full px-3.5 py-2 text-sm rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-600"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    No. Telepon / WA
                  </label>
                  <input
                    type="tel"
                    value={regPhone}
                    onChange={(e) => setRegPhone(e.target.value)}
                    placeholder="0812xxxxxxxx"
                    required
                    className="w-full px-3.5 py-2 text-sm rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-600"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Kecamatan Domisili
                </label>
                <select
                  value={regDistrictId}
                  onChange={(e) => setRegDistrictId(e.target.value)}
                  className="w-full px-3.5 py-2 text-sm rounded-lg border border-slate-200 bg-white focus:outline-none focus:ring-2 focus:ring-emerald-600"
                >
                  {DISTRICTS.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Kata Sandi (min. 6 karakter)
                </label>
                <input
                  type="password"
                  value={regPassword}
                  onChange={(e) => setRegPassword(e.target.value)}
                  placeholder="Buat kata sandi"
                  required
                  className="w-full px-3.5 py-2 text-sm rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-600"
                />
              </div>

              <button
                type="submit"
                className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold transition-colors cursor-pointer"
              >
                <UserPlus className="w-4 h-4" />
                Daftar &amp; Masuk
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
