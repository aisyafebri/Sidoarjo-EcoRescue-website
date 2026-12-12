import {
  AlertTriangle,
  Copy,
  Database,
  Download,
  Plus,
  ShieldAlert,
  Trash2,
  UserPlus,
  Users,
} from "lucide-react";
import React, { useMemo, useState } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { ReportDetailModal } from "../components/ReportDetailModal";
import { useApp } from "../context/AppContext";
import { LARAVEL_API_ENDPOINTS, MYSQL_SCHEMA_SQL } from "../data/laravelBlueprint";
import { DISTRICTS } from "../data/sidoarjoSeed";
import {
  DataSourceType,
  FloodAlertLevel,
  Report,
  UserRole,
} from "../types";
import {
  DATA_SOURCE_LABELS,
  exportReportsToCsv,
  formatIndonesianDate,
  getAlertLevelStyle,
  getStatusColorClass,
  getUrgencyColorClass,
  ROLE_LABELS,
  STATUS_LABELS,
  URGENCY_LABELS,
} from "../utils/formatters";

export function AdminAnalyticsPage() {
  const {
    reports,
    users,
    officers,
    alerts,
    toggleUserStatus,
    updateUserRole,
    createOfficerAccount,
    upsertFloodAlert,
    deleteFloodAlert,
    showToast,
  } = useApp();

  const [activeTab, setActiveTab] = useState<
    "analitik" | "pengguna" | "peringatan" | "arsitektur"
  >("analitik");
  const [selectedReport, setSelectedReport] = useState<Report | null>(null);

  // Analytics filters
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [districtFilter, setDistrictFilter] = useState("all");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");

  // New officer form
  const [offName, setOffName] = useState("");
  const [offEmail, setOffEmail] = useState("");
  const [offPass, setOffPass] = useState("petugas123");
  const [offPhone, setOffPhone] = useState("");
  const [offDistrict, setOffDistrict] = useState(DISTRICTS[0].id);
  const [offUnit, setOffUnit] = useState("");
  const [offBadge, setOffBadge] = useState("");

  // New flood alert form
  const [alertTitle, setAlertTitle] = useState("");
  const [alertDistrictId, setAlertDistrictId] = useState(DISTRICTS[0].id);
  const [alertLevel, setAlertLevel] = useState<FloodAlertLevel>("Waspada");
  const [alertCondition, setAlertCondition] = useState("");
  const [alertSafety, setAlertSafety] = useState("");
  const [alertSource, setAlertSource] = useState<DataSourceType>("otoritas_daerah");

  const filteredReports = useMemo(() => {
    return reports.filter((r) => {
      if (districtFilter !== "all" && r.districtId !== districtFilter) return false;
      if (categoryFilter !== "all" && r.category !== categoryFilter) return false;
      if (statusFilter !== "all" && r.status !== statusFilter) return false;
      if (dateFrom && r.createdAt.slice(0, 10) < dateFrom) return false;
      if (dateTo && r.createdAt.slice(0, 10) > dateTo) return false;
      return true;
    });
  }, [reports, districtFilter, categoryFilter, statusFilter, dateFrom, dateTo]);

  const metrics = useMemo(() => {
    const activeOfficersCount = users.filter(
      (u) => u.role === "petugas" && u.isActive
    ).length;

    const byDistrict = DISTRICTS.map((d) => {
      const items = filteredReports.filter((r) => r.districtId === d.id);
      return {
        name: d.name.replace("Kecamatan ", ""),
        sampah: items.filter((i) => i.category === "sampah").length,
        banjir: items.filter((i) => i.category === "banjir").length,
      };
    });

    const monthlyMap: Record<
      string,
      { month: string; sampah: number; banjir: number }
    > = {};
    filteredReports.forEach((r) => {
      const d = new Date(r.createdAt);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
      const label = new Intl.DateTimeFormat("id-ID", {
        month: "short",
        year: "numeric",
      }).format(d);
      if (!monthlyMap[key]) {
        monthlyMap[key] = { month: label, sampah: 0, banjir: 0 };
      }
      if (r.category === "sampah") monthlyMap[key].sampah += 1;
      else monthlyMap[key].banjir += 1;
    });

    const monthlyData = Object.entries(monthlyMap)
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([, v]) => v);

    const priorityReports = filteredReports.filter(
      (r) =>
        (r.urgency === "darurat" || r.urgency === "tinggi") &&
        r.status !== "selesai" &&
        r.status !== "ditolak"
    );

    const unhandledReports = filteredReports.filter(
      (r) =>
        r.status === "menunggu_verifikasi" || r.status === "menunggu_petugas"
    );

    const officerStats = users
      .filter((u) => u.role === "petugas")
      .map((u) => {
        const assigned = reports.filter((r) => r.assignedOfficerId === u.id);
        const profile = officers.find((o) => o.userId === u.id);
        return {
          id: u.id,
          name: u.name,
          badge: profile?.badgeNumber || "-",
          unit: profile?.unitName || "Tim Lapangan",
          total: assigned.length,
          inProgress: assigned.filter((a) => a.status === "sedang_ditangani").length,
          completed: assigned.filter((a) => a.status === "selesai").length,
        };
      });

    return {
      total: filteredReports.length,
      waste: filteredReports.filter((r) => r.category === "sampah").length,
      flood: filteredReports.filter((r) => r.category === "banjir").length,
      activeOfficersCount,
      byDistrict,
      monthlyData,
      priorityReports,
      unhandledReports,
      officerStats,
    };
  }, [filteredReports, reports, users, officers]);

  const handleCreateOfficer = (e: React.FormEvent) => {
    e.preventDefault();
    const res = createOfficerAccount({
      name: offName,
      email: offEmail,
      password: offPass,
      phone: offPhone,
      districtId: offDistrict,
      unitName: offUnit,
      badgeNumber: offBadge,
    });
    if (!res.ok && res.error) {
      showToast(res.error, "error");
      return;
    }
    setOffName("");
    setOffEmail("");
    setOffPhone("");
    setOffUnit("");
    setOffBadge("");
  };

  const handleCreateAlert = (e: React.FormEvent) => {
    e.preventDefault();
    const res = upsertFloodAlert({
      title: alertTitle,
      districtId: alertDistrictId,
      level: alertLevel,
      waterCondition: alertCondition,
      safetyRecommendation: alertSafety,
      sourceType: alertSource,
      isActive: true,
    });
    if (!res.ok && res.error) {
      showToast(res.error, "error");
      return;
    }
    setAlertTitle("");
    setAlertCondition("");
    setAlertSafety("");
  };

  const handleCopySql = () => {
    navigator.clipboard.writeText(MYSQL_SCHEMA_SQL);
    showToast("Skema SQL MySQL berhasil disalin.", "success");
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            Analitik &amp; Kendali Administrator
          </h1>
          <p className="text-sm text-slate-600 mt-0.5">
            Verifikasi laporan, pantau kinerja petugas, kelola peringatan banjir, dan ekspor data.
          </p>
        </div>

        <div className="inline-flex flex-wrap items-center gap-1 p-1 bg-slate-200/70 rounded-lg self-start sm:self-auto">
          {(
            [
              { id: "analitik", label: "Analitik & Laporan" },
              { id: "pengguna", label: "Pengguna & Petugas" },
              { id: "peringatan", label: "Kelola Peringatan" },
              { id: "arsitektur", label: "API & Database" },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`px-3 py-2 text-xs font-semibold rounded-md cursor-pointer whitespace-nowrap ${
                activeTab === tab.id
                  ? "bg-white text-slate-900 shadow-sm"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {activeTab === "analitik" && (
        <div className="space-y-6">
          {/* Filter + Export Bar */}
          <div className="p-4 rounded-xl bg-white border border-slate-200 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3 items-end">
            <div>
              <label className="block text-[11px] font-medium text-slate-600 mb-1">
                Dari Tanggal
              </label>
              <input
                type="date"
                value={dateFrom}
                onChange={(e) => setDateFrom(e.target.value)}
                className="w-full px-2.5 py-2 text-xs rounded-lg border border-slate-200"
              />
            </div>
            <div>
              <label className="block text-[11px] font-medium text-slate-600 mb-1">
                Sampai Tanggal
              </label>
              <input
                type="date"
                value={dateTo}
                onChange={(e) => setDateTo(e.target.value)}
                className="w-full px-2.5 py-2 text-xs rounded-lg border border-slate-200"
              />
            </div>
            <div>
              <label className="block text-[11px] font-medium text-slate-600 mb-1">
                Kecamatan
              </label>
              <select
                value={districtFilter}
                onChange={(e) => setDistrictFilter(e.target.value)}
                className="w-full px-2.5 py-2 text-xs rounded-lg border border-slate-200 bg-white"
              >
                <option value="all">Semua Kecamatan</option>
                {DISTRICTS.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[11px] font-medium text-slate-600 mb-1">
                Kategori
              </label>
              <select
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
                className="w-full px-2.5 py-2 text-xs rounded-lg border border-slate-200 bg-white"
              >
                <option value="all">Semua</option>
                <option value="sampah">Sampah</option>
                <option value="banjir">Banjir</option>
              </select>
            </div>
            <div>
              <label className="block text-[11px] font-medium text-slate-600 mb-1">
                Status
              </label>
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="w-full px-2.5 py-2 text-xs rounded-lg border border-slate-200 bg-white"
              >
                <option value="all">Semua Status</option>
                {Object.entries(STATUS_LABELS).map(([k, v]) => (
                  <option key={k} value={k}>
                    {v}
                  </option>
                ))}
              </select>
            </div>
            <button
              type="button"
              onClick={() => exportReportsToCsv(filteredReports)}
              className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              Export CSV
            </button>
          </div>

          {/* 4 KPIs */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="p-5 rounded-xl bg-white border border-slate-200">
              <p className="text-xs text-slate-500">Total Laporan Terfilter</p>
              <p className="text-3xl font-bold text-slate-900 mt-1 font-mono tabular-nums">
                {metrics.total}
              </p>
            </div>
            <div className="p-5 rounded-xl bg-white border border-slate-200">
              <p className="text-xs text-slate-500">Kategori Sampah / Banjir</p>
              <p className="text-2xl font-bold text-slate-900 mt-1 font-mono tabular-nums">
                {metrics.waste} / {metrics.flood}
              </p>
            </div>
            <div className="p-5 rounded-xl bg-white border border-slate-200">
              <p className="text-xs text-slate-500">Petugas Lapangan Aktif</p>
              <p className="text-3xl font-bold text-emerald-700 mt-1 font-mono tabular-nums">
                {metrics.activeOfficersCount}
              </p>
            </div>
            <div className="p-5 rounded-xl bg-white border border-slate-200">
              <p className="text-xs text-slate-500">Belum Ditangani</p>
              <p className="text-3xl font-bold text-rose-600 mt-1 font-mono tabular-nums">
                {metrics.unhandledReports.length}
              </p>
            </div>
          </div>

          {/* District & Monthly Charts */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="p-5 rounded-xl bg-white border border-slate-200 space-y-3">
              <h2 className="text-sm font-bold text-slate-900">
                Laporan Berdasarkan Kecamatan
              </h2>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={metrics.byDistrict}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                    <XAxis dataKey="name" tick={{ fontSize: 10 }} />
                    <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                    <Tooltip />
                    <Legend wrapperStyle={{ fontSize: 11 }} />
                    <Bar dataKey="sampah" name="Sampah" fill="#059669" radius={[3, 3, 0, 0]} />
                    <Bar dataKey="banjir" name="Banjir" fill="#0284C7" radius={[3, 3, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="p-5 rounded-xl bg-white border border-slate-200 space-y-3">
              <h2 className="text-sm font-bold text-slate-900">
                Laporan Bulanan Aplikasi
              </h2>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={metrics.monthlyData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                    <XAxis dataKey="month" tick={{ fontSize: 11 }} />
                    <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                    <Tooltip />
                    <Legend wrapperStyle={{ fontSize: 11 }} />
                    <Bar dataKey="sampah" name="Sampah" fill="#059669" radius={[3, 3, 0, 0]} />
                    <Bar dataKey="banjir" name="Banjir" fill="#0284C7" radius={[3, 3, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>

          {/* Priority & Unhandled Reports */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="p-5 rounded-xl bg-white border border-slate-200 space-y-3">
              <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-orange-600" />
                Daftar Laporan Prioritas ({metrics.priorityReports.length})
              </h2>
              <div className="divide-y divide-slate-100 max-h-72 overflow-y-auto">
                {metrics.priorityReports.length === 0 ? (
                  <p className="text-xs text-slate-500 py-4">
                    Tidak ada laporan prioritas tinggi/darurat yang aktif.
                  </p>
                ) : (
                  metrics.priorityReports.map((r) => (
                    <div
                      key={r.id}
                      onClick={() => setSelectedReport(r)}
                      className="py-3 cursor-pointer hover:bg-slate-50 px-2 rounded flex items-center justify-between gap-2"
                    >
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-slate-900 truncate">
                          {r.title}
                        </p>
                        <p className="text-[11px] text-slate-500">
                          {r.ticketNumber} · {r.districtName}
                        </p>
                      </div>
                      <span
                        className={`px-2 py-0.5 rounded border text-[11px] font-medium shrink-0 ${getUrgencyColorClass(
                          r.urgency
                        )}`}
                      >
                        {URGENCY_LABELS[r.urgency]}
                      </span>
                    </div>
                  ))
                )}
              </div>
            </div>

            <div className="p-5 rounded-xl bg-white border border-slate-200 space-y-3">
              <h2 className="text-sm font-bold text-slate-900">
                Laporan Belum Ditangani ({metrics.unhandledReports.length})
              </h2>
              <div className="divide-y divide-slate-100 max-h-72 overflow-y-auto">
                {metrics.unhandledReports.length === 0 ? (
                  <p className="text-xs text-slate-500 py-4">
                    Seluruh laporan telah ditugaskan atau diselesaikan.
                  </p>
                ) : (
                  metrics.unhandledReports.map((r) => (
                    <div
                      key={r.id}
                      onClick={() => setSelectedReport(r)}
                      className="py-3 cursor-pointer hover:bg-slate-50 px-2 rounded flex items-center justify-between gap-2"
                    >
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-slate-900 truncate">
                          {r.title}
                        </p>
                        <p className="text-[11px] text-slate-500">
                          {r.ticketNumber} · {r.districtName}
                        </p>
                      </div>
                      <span
                        className={`px-2 py-0.5 rounded border text-[11px] font-medium shrink-0 ${getStatusColorClass(
                          r.status
                        )}`}
                      >
                        {STATUS_LABELS[r.status]}
                      </span>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>

          {/* Officer Completion Performance */}
          <div className="rounded-xl bg-white border border-slate-200 overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200">
              <h2 className="text-sm font-bold text-slate-900">
                Statistik Penyelesaian Tugas Petugas
              </h2>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 font-semibold">
                    <th className="py-3 px-4">Nama Petugas</th>
                    <th className="py-3 px-4">NRP / Kode</th>
                    <th className="py-3 px-4">Unit</th>
                    <th className="py-3 px-4 text-right">Total Tugas</th>
                    <th className="py-3 px-4 text-right">Sedang Dikerjakan</th>
                    <th className="py-3 px-4 text-right">Selesai</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {metrics.officerStats.map((o) => (
                    <tr key={o.id}>
                      <td className="py-3 px-4 font-semibold text-slate-900">{o.name}</td>
                      <td className="py-3 px-4 font-mono text-slate-600">{o.badge}</td>
                      <td className="py-3 px-4 text-slate-600">{o.unit}</td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums">{o.total}</td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums text-amber-700">
                        {o.inProgress}
                      </td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums font-bold text-emerald-700">
                        {o.completed}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {activeTab === "pengguna" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-8 rounded-xl bg-white border border-slate-200 overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200 flex items-center gap-2">
              <Users className="w-4 h-4 text-slate-700" />
              <h2 className="text-sm font-bold text-slate-900">
                Daftar Pengguna &amp; Petugas ({users.length})
              </h2>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 font-semibold">
                    <th className="py-3 px-4">Nama &amp; Email</th>
                    <th className="py-3 px-4">Peran</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4 text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {users.map((u) => (
                    <tr key={u.id}>
                      <td className="py-3 px-4">
                        <p className="font-semibold text-slate-900">{u.name}</p>
                        <p className="text-slate-500">{u.email}</p>
                      </td>
                      <td className="py-3 px-4">
                        <select
                          value={u.role}
                          onChange={(e) =>
                            updateUserRole(u.id, e.target.value as UserRole)
                          }
                          className="px-2 py-1 rounded border border-slate-200 bg-white text-xs"
                        >
                          <option value="masyarakat">{ROLE_LABELS.masyarakat}</option>
                          <option value="petugas">{ROLE_LABELS.petugas}</option>
                          <option value="admin">{ROLE_LABELS.admin}</option>
                        </select>
                      </td>
                      <td className="py-3 px-4">
                        <span
                          className={`text-xs font-medium ${
                            u.isActive ? "text-emerald-700" : "text-rose-600"
                          }`}
                        >
                          {u.isActive ? "Aktif" : "Nonaktif"}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right">
                        <button
                          type="button"
                          onClick={() => toggleUserStatus(u.id)}
                          className="px-2.5 py-1 rounded border border-slate-200 hover:bg-slate-50 text-xs font-medium cursor-pointer"
                        >
                          {u.isActive ? "Nonaktifkan" : "Aktifkan"}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <form
            onSubmit={handleCreateOfficer}
            className="lg:col-span-4 p-5 rounded-xl bg-white border border-slate-200 space-y-3 h-fit"
          >
            <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
              <UserPlus className="w-4 h-4 text-emerald-600" />
              Tambah Petugas Lapangan
            </div>
            <input
              type="text"
              value={offName}
              onChange={(e) => setOffName(e.target.value)}
              placeholder="Nama lengkap petugas"
              required
              className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200"
            />
            <input
              type="email"
              value={offEmail}
              onChange={(e) => setOffEmail(e.target.value)}
              placeholder="Email dinas (@ecorescue.id)"
              required
              className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200"
            />
            <input
              type="password"
              value={offPass}
              onChange={(e) => setOffPass(e.target.value)}
              placeholder="Kata sandi awal"
              required
              className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200"
            />
            <input
              type="tel"
              value={offPhone}
              onChange={(e) => setOffPhone(e.target.value)}
              placeholder="No. Telepon"
              required
              className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200"
            />
            <select
              value={offDistrict}
              onChange={(e) => setOffDistrict(e.target.value)}
              className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 bg-white"
            >
              {DISTRICTS.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name}
                </option>
              ))}
            </select>
            <input
              type="text"
              value={offBadge}
              onChange={(e) => setOffBadge(e.target.value)}
              placeholder="Kode Petugas (misal DLH-SDA-032)"
              className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200"
            />
            <input
              type="text"
              value={offUnit}
              onChange={(e) => setOffUnit(e.target.value)}
              placeholder="Nama Unit / Regu"
              className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200"
            />
            <button
              type="submit"
              className="w-full py-2.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold cursor-pointer"
            >
              Simpan Akun Petugas
            </button>
          </form>
        </div>
      )}

      {activeTab === "peringatan" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-7 space-y-3">
            {alerts.map((a) => {
              const style = getAlertLevelStyle(a.level);
              return (
                <div
                  key={a.id}
                  className="p-4 rounded-xl bg-white border border-slate-200 flex items-start justify-between gap-4"
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span
                        className={`px-2 py-0.5 rounded text-[11px] font-bold border ${style.bg} ${style.text} ${style.border}`}
                      >
                        {a.level}
                      </span>
                      <span className="text-xs font-semibold text-slate-700">
                        {a.districtName}
                      </span>
                      <span className="text-[11px] font-mono text-slate-400">
                        {DATA_SOURCE_LABELS[a.sourceType]}
                      </span>
                    </div>
                    <h3 className="text-sm font-bold text-slate-900">{a.title}</h3>
                    <p className="text-xs text-slate-600">{a.waterCondition}</p>
                    <p className="text-[11px] text-slate-400 tabular-nums">
                      Diperbarui: {formatIndonesianDate(a.updatedAt)}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => deleteFloodAlert(a.id)}
                    aria-label="Hapus peringatan"
                    className="p-2 rounded-lg text-rose-600 hover:bg-rose-50 cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              );
            })}
          </div>

          <form
            onSubmit={handleCreateAlert}
            className="lg:col-span-5 p-5 rounded-xl bg-white border border-slate-200 space-y-3 h-fit"
          >
            <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
              <ShieldAlert className="w-4 h-4 text-orange-600" />
              Terbitkan Peringatan Banjir Baru
            </div>
            <input
              type="text"
              value={alertTitle}
              onChange={(e) => setAlertTitle(e.target.value)}
              placeholder="Judul peringatan wilayah"
              required
              className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200"
            />
            <div className="grid grid-cols-2 gap-3">
              <select
                value={alertDistrictId}
                onChange={(e) => setAlertDistrictId(e.target.value)}
                className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 bg-white"
              >
                {DISTRICTS.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.name}
                  </option>
                ))}
              </select>
              <select
                value={alertLevel}
                onChange={(e) => setAlertLevel(e.target.value as FloodAlertLevel)}
                className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 bg-white"
              >
                <option value="Normal">Normal</option>
                <option value="Waspada">Waspada</option>
                <option value="Siaga">Siaga</option>
                <option value="Darurat">Darurat</option>
              </select>
            </div>
            <select
              value={alertSource}
              onChange={(e) => setAlertSource(e.target.value as DataSourceType)}
              className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 bg-white"
            >
              <option value="otoritas_daerah">Pembaruan Admin Daerah</option>
              <option value="laporan_warga">Laporan Masyarakat</option>
              <option value="simulasi">Data Simulasi</option>
            </select>
            <textarea
              rows={2}
              value={alertCondition}
              onChange={(e) => setAlertCondition(e.target.value)}
              placeholder="Informasi kondisi air saat ini..."
              required
              className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200"
            />
            <textarea
              rows={2}
              value={alertSafety}
              onChange={(e) => setAlertSafety(e.target.value)}
              placeholder="Rekomendasi keselamatan masyarakat..."
              required
              className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200"
            />
            <button
              type="submit"
              className="w-full inline-flex items-center justify-center gap-1.5 py-2.5 rounded-lg bg-orange-600 hover:bg-orange-700 text-white text-xs font-semibold cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              Publikasikan Peringatan
            </button>
          </form>
        </div>
      )}

      {activeTab === "arsitektur" && (
        <div className="space-y-6">
          <div className="p-5 rounded-xl bg-white border border-slate-200 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Database className="w-4 h-4 text-emerald-600" />
                <h2 className="text-sm font-bold text-slate-900">
                  Skema Database Relasional MySQL (10 Tabel Siap Produksi)
                </h2>
              </div>
              <button
                type="button"
                onClick={handleCopySql}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 text-xs font-medium cursor-pointer"
              >
                <Copy className="w-3.5 h-3.5" />
                Salin DDL SQL
              </button>
            </div>
            <pre className="p-4 rounded-xl bg-slate-900 text-slate-100 text-[11px] font-mono overflow-x-auto max-h-96 leading-relaxed">
              {MYSQL_SCHEMA_SQL}
            </pre>
          </div>

          <div className="rounded-xl bg-white border border-slate-200 overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200">
              <h2 className="text-sm font-bold text-slate-900">
                Spesifikasi Endpoint REST API Laravel (v1)
              </h2>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 font-semibold">
                    <th className="py-3 px-4">Method</th>
                    <th className="py-3 px-4">Endpoint</th>
                    <th className="py-3 px-4">Hak Akses</th>
                    <th className="py-3 px-4">Deskripsi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {LARAVEL_API_ENDPOINTS.map((ep) => (
                    <tr key={ep.path + ep.method}>
                      <td className="py-3 px-4 font-mono font-bold text-emerald-700 whitespace-nowrap">
                        {ep.method}
                      </td>
                      <td className="py-3 px-4 font-mono text-slate-900 whitespace-nowrap">
                        {ep.path}
                      </td>
                      <td className="py-3 px-4 text-slate-600 whitespace-nowrap">{ep.role}</td>
                      <td className="py-3 px-4 text-slate-600">{ep.description}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      <ReportDetailModal
        report={selectedReport}
        onClose={() => setSelectedReport(null)}
      />
    </div>
  );
}
