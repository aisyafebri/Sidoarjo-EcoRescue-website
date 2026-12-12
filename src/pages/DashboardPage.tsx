import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Clock,
  Droplets,
  Recycle,
  ShieldAlert,
} from "lucide-react";
import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { LeafletMap } from "../components/LeafletMap";
import { ReportDetailModal } from "../components/ReportDetailModal";
import { useApp } from "../context/AppContext";
import { Report } from "../types";
import {
  DATA_SOURCE_LABELS,
  formatIndonesianDate,
  getAlertLevelStyle,
  getStatusColorClass,
  STATUS_LABELS,
} from "../utils/formatters";

const STATUS_PIE_COLORS: Record<string, string> = {
  selesai: "#059669",
  sedang_ditangani: "#D97706",
  menunggu_petugas: "#0284C7",
  terverifikasi: "#0EA5E9",
  menunggu_verifikasi: "#DC2626",
  ditolak: "#64748B",
};

export function DashboardPage() {
  const { reports, alerts, currentUser } = useApp();
  const [selectedReport, setSelectedReport] = useState<Report | null>(null);
  const [listScope, setListScope] = useState<"semua" | "saya">("semua");

  const summary = useMemo(() => {
    const totalWaste = reports.filter((r) => r.category === "sampah").length;
    const totalFlood = reports.filter((r) => r.category === "banjir").length;
    const resolved = reports.filter((r) => r.status === "selesai").length;
    const needsAction = reports.filter(
      (r) => r.status !== "selesai" && r.status !== "ditolak"
    ).length;
    return { totalWaste, totalFlood, resolved, needsAction };
  }, [reports]);

  // Weekly chart data derived dynamically from report createdAt dates (last 7 days)
  const weeklyData = useMemo(() => {
    const days: Array<{ key: string; label: string; sampah: number; banjir: number }> = [];
    const today = new Date();
    for (let i = 6; i >= 0; i--) {
      const d = new Date(today);
      d.setDate(today.getDate() - i);
      const key = d.toISOString().slice(0, 10);
      const label = new Intl.DateTimeFormat("id-ID", {
        weekday: "short",
        day: "numeric",
      }).format(d);
      days.push({ key, label, sampah: 0, banjir: 0 });
    }

    reports.forEach((r) => {
      const dateKey = r.createdAt.slice(0, 10);
      const bucket = days.find((d) => d.key === dateKey);
      if (bucket) {
        if (r.category === "sampah") bucket.sampah += 1;
        else bucket.banjir += 1;
      }
    });

    return days;
  }, [reports]);

  // Status distribution derived dynamically
  const statusChartData = useMemo(() => {
    const counts: Record<string, number> = {};
    reports.forEach((r) => {
      counts[r.status] = (counts[r.status] || 0) + 1;
    });
    return Object.entries(counts).map(([status, value]) => ({
      status,
      name: STATUS_LABELS[status as keyof typeof STATUS_LABELS] || status,
      value,
      color: STATUS_PIE_COLORS[status] || "#64748B",
    }));
  }, [reports]);

  const activeAlerts = useMemo(() => alerts.filter((a) => a.isActive), [alerts]);

  const displayedRecentReports = useMemo(() => {
    const base =
      listScope === "saya" && currentUser
        ? reports.filter((r) => r.reporterId === currentUser.id)
        : reports;
    return base.slice(0, 6);
  }, [reports, listScope, currentUser]);

  return (
    <div className="space-y-6">
      {/* Page Title & Quick Action */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            Smart City Environment Monitoring
          </h1>
          <p className="text-sm text-slate-600 mt-0.5">
            Pantauan terpadu laporan sampah, genangan banjir, dan status penanganan Kabupaten Sidoarjo.
          </p>
        </div>
        <Link
          to="/app/lapor"
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold transition-colors whitespace-nowrap shrink-0"
        >
          Buat Laporan Baru
          <ArrowRight className="w-4 h-4" />
        </Link>
      </div>

      {/* 4 Dynamic Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="p-5 rounded-xl bg-white border border-slate-200 flex items-start justify-between">
          <div>
            <p className="text-xs font-medium text-slate-500">Total Laporan Sampah</p>
            <p className="text-3xl font-bold text-slate-900 mt-1 font-mono tabular-nums">
              {summary.totalWaste}
            </p>
            <p className="text-[11px] text-slate-500 mt-1">Modul Manajemen Sampah</p>
          </div>
          <div className="p-2.5 rounded-lg bg-emerald-50 text-emerald-600">
            <Recycle className="w-5 h-5" />
          </div>
        </div>

        <div className="p-5 rounded-xl bg-white border border-slate-200 flex items-start justify-between">
          <div>
            <p className="text-xs font-medium text-slate-500">Total Laporan Banjir</p>
            <p className="text-3xl font-bold text-sky-700 mt-1 font-mono tabular-nums">
              {summary.totalFlood}
            </p>
            <p className="text-[11px] text-slate-500 mt-1">Modul FloodWatch</p>
          </div>
          <div className="p-2.5 rounded-lg bg-sky-50 text-sky-600">
            <Droplets className="w-5 h-5" />
          </div>
        </div>

        <div className="p-5 rounded-xl bg-white border border-slate-200 flex items-start justify-between">
          <div>
            <p className="text-xs font-medium text-slate-500">Laporan Diselesaikan</p>
            <p className="text-3xl font-bold text-emerald-700 mt-1 font-mono tabular-nums">
              {summary.resolved}
            </p>
            <p className="text-[11px] text-slate-500 mt-1">Terverifikasi tuntas</p>
          </div>
          <div className="p-2.5 rounded-lg bg-emerald-50 text-emerald-600">
            <CheckCircle2 className="w-5 h-5" />
          </div>
        </div>

        <div className="p-5 rounded-xl bg-white border border-slate-200 flex items-start justify-between">
          <div>
            <p className="text-xs font-medium text-slate-500">Membutuhkan Penanganan</p>
            <p className="text-3xl font-bold text-orange-600 mt-1 font-mono tabular-nums">
              {summary.needsAction}
            </p>
            <p className="text-[11px] text-slate-500 mt-1">Aktif dalam antrean / proses</p>
          </div>
          <div className="p-2.5 rounded-lg bg-orange-50 text-orange-600">
            <Clock className="w-5 h-5" />
          </div>
        </div>
      </div>

      {/* Charts Row: Weekly Waste, Weekly Flood, Handling Status */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="p-5 rounded-xl bg-white border border-slate-200 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-slate-900">Laporan Sampah (7 Hari)</h2>
            <span className="text-[11px] font-mono text-slate-400">DATA APLIKASI</span>
          </div>
          <div className="h-52">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={weeklyData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis dataKey="label" tick={{ fontSize: 11, fill: "#64748B" }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: "#64748B" }} />
                <Tooltip />
                <Bar dataKey="sampah" name="Laporan Sampah" fill="#059669" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="p-5 rounded-xl bg-white border border-slate-200 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-slate-900">Laporan Banjir (7 Hari)</h2>
            <span className="text-[11px] font-mono text-slate-400">DATA APLIKASI</span>
          </div>
          <div className="h-52">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={weeklyData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis dataKey="label" tick={{ fontSize: 11, fill: "#64748B" }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: "#64748B" }} />
                <Tooltip />
                <Bar dataKey="banjir" name="Laporan Banjir" fill="#0284C7" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="p-5 rounded-xl bg-white border border-slate-200 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-slate-900">Status Penanganan</h2>
            <span className="text-[11px] font-mono text-slate-400 tabular-nums">
              {reports.length} Total
            </span>
          </div>
          <div className="h-52 flex items-center">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={statusChartData}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  innerRadius={42}
                  outerRadius={72}
                  paddingAngle={2}
                >
                  {statusChartData.map((entry) => (
                    <Cell key={entry.status} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="flex flex-wrap gap-x-3 gap-y-1 text-[11px] text-slate-600">
            {statusChartData.map((s) => (
              <span key={s.status} className="inline-flex items-center gap-1.5">
                <span
                  className="w-2 h-2 rounded-full shrink-0"
                  style={{ backgroundColor: s.color }}
                />
                {s.name} ({s.value})
              </span>
            ))}
          </div>
        </div>
      </div>

      {/* Map + Environmental Alerts */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        <div className="xl:col-span-7 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-slate-900">
              Peta Persebaran Laporan
            </h2>
            <Link
              to="/app/peta"
              className="text-xs font-semibold text-emerald-700 hover:underline"
            >
              Buka Peta Penuh
            </Link>
          </div>
          <LeafletMap
            reports={reports}
            mode="all"
            heightClass="h-[380px]"
            onSelectReport={setSelectedReport}
          />
        </div>

        <div className="xl:col-span-5 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <ShieldAlert className="w-4 h-4 text-orange-600" />
              Peringatan Lingkungan &amp; Banjir
            </h2>
            <Link
              to="/app/banjir"
              className="text-xs font-semibold text-sky-700 hover:underline"
            >
              Lihat FloodWatch
            </Link>
          </div>

          <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900 flex items-start gap-2">
            <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
            <span>
              Informasi peringatan bersumber dari laporan masyarakat, simulasi sistem, atau pembaruan
              admin. Aplikasi belum terhubung ke sensor tinggi air otomatis maupun umpan real-time BMKG.
            </span>
          </div>

          <div className="space-y-3 max-h-[320px] overflow-y-auto pr-1">
            {activeAlerts.map((alert) => {
              const style = getAlertLevelStyle(alert.level);
              return (
                <div
                  key={alert.id}
                  className="p-4 rounded-xl bg-white border border-slate-200 space-y-2"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`px-2 py-0.5 rounded text-[11px] font-semibold border ${style.bg} ${style.text} ${style.border}`}
                    >
                      {alert.level}
                    </span>
                    <span className="text-[11px] font-mono text-slate-500">
                      {DATA_SOURCE_LABELS[alert.sourceType]}
                    </span>
                  </div>
                  <h3 className="text-sm font-bold text-slate-900">{alert.title}</h3>
                  <p className="text-xs text-slate-600">{alert.waterCondition}</p>
                  <div className="text-[11px] text-slate-500 pt-1 border-t border-slate-100 flex items-center justify-between">
                    <span>{alert.districtName}</span>
                    <span className="tabular-nums">{formatIndonesianDate(alert.updatedAt)}</span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Latest Reports Table */}
      <div className="rounded-xl bg-white border border-slate-200 overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-bold text-slate-900">Daftar Laporan Terbaru</h2>
            <p className="text-xs text-slate-500">
              Klik baris laporan untuk melihat detail foto, koordinat, dan riwayat status.
            </p>
          </div>
          <div className="inline-flex items-center gap-1 p-1 bg-slate-100 rounded-lg border border-slate-200 self-start sm:self-auto">
            <button
              type="button"
              onClick={() => setListScope("semua")}
              className={`px-3 py-1.5 text-xs font-medium rounded-md cursor-pointer ${
                listScope === "semua"
                  ? "bg-white text-slate-900 shadow-sm"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              Semua Wilayah
            </button>
            <button
              type="button"
              onClick={() => setListScope("saya")}
              className={`px-3 py-1.5 text-xs font-medium rounded-md cursor-pointer ${
                listScope === "saya"
                  ? "bg-white text-slate-900 shadow-sm"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              Laporan Saya
            </button>
          </div>
        </div>

        {displayedRecentReports.length === 0 ? (
          <div className="p-8 text-center text-sm text-slate-500">
            Belum ada laporan pada tampilan ini.{" "}
            <Link to="/app/lapor" className="text-emerald-700 font-semibold hover:underline">
              Buat laporan pertama Anda
            </Link>
            .
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 font-semibold">
                  <th className="py-3 px-4">Tiket</th>
                  <th className="py-3 px-4">Judul Laporan</th>
                  <th className="py-3 px-4">Kategori</th>
                  <th className="py-3 px-4">Kecamatan</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4">Waktu</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {displayedRecentReports.map((r) => (
                  <tr
                    key={r.id}
                    onClick={() => setSelectedReport(r)}
                    className="hover:bg-slate-50 cursor-pointer transition-colors"
                  >
                    <td className="py-3 px-4 font-mono font-semibold text-slate-800 whitespace-nowrap">
                      {r.ticketNumber}
                    </td>
                    <td className="py-3 px-4 text-slate-900 font-medium max-w-xs truncate">
                      {r.title}
                      {r.isSimulated && (
                        <span className="ml-2 text-[10px] font-mono text-slate-400">
                          [DATA SIMULASI]
                        </span>
                      )}
                    </td>
                    <td className="py-3 px-4 text-slate-600 whitespace-nowrap">
                      {r.category === "sampah" ? "Sampah" : "Banjir"}
                    </td>
                    <td className="py-3 px-4 text-slate-600 whitespace-nowrap">
                      {r.districtName}
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      <span
                        className={`inline-flex px-2 py-0.5 rounded border text-[11px] font-medium ${getStatusColorClass(
                          r.status
                        )}`}
                      >
                        {STATUS_LABELS[r.status]}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-slate-500 font-mono tabular-nums whitespace-nowrap">
                      {formatIndonesianDate(r.createdAt)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <ReportDetailModal report={selectedReport} onClose={() => setSelectedReport(null)} />
    </div>
  );
}
