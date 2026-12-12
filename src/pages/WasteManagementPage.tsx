import { BarChart3, LayoutGrid, List, Map, PlusCircle, Table } from "lucide-react";
import { useMemo, useState } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { LeafletMap } from "../components/LeafletMap";
import { ReportDetailModal } from "../components/ReportDetailModal";
import { UnifiedReportForm } from "../components/UnifiedReportForm";
import { useApp } from "../context/AppContext";
import { DISTRICTS, WASTE_CATEGORIES } from "../data/sidoarjoSeed";
import { Report } from "../types";
import {
  formatIndonesianDate,
  getStatusColorClass,
  getUrgencyColorClass,
  STATUS_LABELS,
  URGENCY_LABELS,
  WASTE_TYPE_LABELS,
} from "../utils/formatters";

export function WasteManagementPage() {
  const { reports } = useApp();
  const [activeTab, setActiveTab] = useState<"daftar" | "peta" | "lapor" | "statistik">(
    "daftar"
  );
  const [viewMode, setViewMode] = useState<"table" | "card">("table");
  const [statusFilter, setStatusFilter] = useState("all");
  const [districtFilter, setDistrictFilter] = useState("all");
  const [selectedReport, setSelectedReport] = useState<Report | null>(null);

  const wasteReports = useMemo(
    () => reports.filter((r) => r.category === "sampah"),
    [reports]
  );

  const filteredWaste = useMemo(() => {
    return wasteReports.filter((r) => {
      if (statusFilter !== "all" && r.status !== statusFilter) return false;
      if (districtFilter !== "all" && r.districtId !== districtFilter) return false;
      return true;
    });
  }, [wasteReports, statusFilter, districtFilter]);

  const wasteStats = useMemo(() => {
    const resolved = wasteReports.filter((r) => r.status === "selesai").length;

    const byType: Record<string, number> = {};
    const byDistrict: Record<string, number> = {};

    wasteReports.forEach((r) => {
      const t = r.wasteType || "lainnya";
      byType[t] = (byType[t] || 0) + 1;
      byDistrict[r.districtName] = (byDistrict[r.districtName] || 0) + 1;
    });

    const topTypeEntry = Object.entries(byType).sort((a, b) => b[1] - a[1])[0];
    const topDistrictEntry = Object.entries(byDistrict).sort((a, b) => b[1] - a[1])[0];

    const typeChart = WASTE_CATEGORIES.map((c) => ({
      name: c.label.replace("Sampah ", ""),
      jumlah: byType[c.id] || 0,
    }));

    const districtChart = DISTRICTS.map((d) => ({
      name: d.name.replace("Kecamatan ", ""),
      jumlah: byDistrict[d.name] || 0,
    }));

    return {
      total: wasteReports.length,
      resolved,
      topType: topTypeEntry
        ? WASTE_TYPE_LABELS[topTypeEntry[0] as keyof typeof WASTE_TYPE_LABELS]
        : "-",
      topDistrict: topDistrictEntry ? topDistrictEntry[0] : "-",
      typeChart,
      districtChart,
    };
  }, [wasteReports]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Manajemen Sampah</h1>
          <p className="text-sm text-slate-600 mt-0.5">
            Pelaporan tumpukan sampah, klasifikasi AI, pemetaan status, dan statistik wilayah
            Sidoarjo.
          </p>
        </div>

        <div className="inline-flex flex-wrap items-center gap-1 p-1 bg-slate-200/70 rounded-lg self-start sm:self-auto">
          {(
            [
              { id: "daftar", label: "Kelola Laporan", icon: List },
              { id: "peta", label: "Peta Sampah", icon: Map },
              { id: "lapor", label: "Lapor Sampah", icon: PlusCircle },
              { id: "statistik", label: "Statistik", icon: BarChart3 },
            ] as const
          ).map((tab) => {
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-md cursor-pointer whitespace-nowrap ${
                  activeTab === tab.id
                    ? "bg-white text-slate-900 shadow-sm"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      {activeTab === "lapor" && (
        <div className="p-6 rounded-2xl bg-white border border-slate-200">
          <UnifiedReportForm
            lockedCategory="sampah"
            onSuccess={() => setActiveTab("daftar")}
          />
        </div>
      )}

      {activeTab === "peta" && (
        <div className="space-y-4">
          <LeafletMap
            reports={filteredWaste}
            mode="waste"
            heightClass="h-[520px]"
            onSelectReport={setSelectedReport}
          />
        </div>
      )}

      {activeTab === "daftar" && (
        <div className="space-y-4">
          {/* Controls */}
          <div className="p-4 rounded-xl bg-white border border-slate-200 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-3">
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="px-3 py-2 text-xs rounded-lg border border-slate-200 bg-white"
              >
                <option value="all">Semua Status</option>
                {Object.entries(STATUS_LABELS).map(([k, v]) => (
                  <option key={k} value={k}>
                    {v}
                  </option>
                ))}
              </select>

              <select
                value={districtFilter}
                onChange={(e) => setDistrictFilter(e.target.value)}
                className="px-3 py-2 text-xs rounded-lg border border-slate-200 bg-white"
              >
                <option value="all">Semua Kecamatan</option>
                {DISTRICTS.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="inline-flex items-center gap-1 p-1 bg-slate-100 rounded-lg border border-slate-200">
              <button
                type="button"
                onClick={() => setViewMode("table")}
                className={`inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded cursor-pointer ${
                  viewMode === "table"
                    ? "bg-white text-slate-900 shadow-sm"
                    : "text-slate-600"
                }`}
              >
                <Table className="w-3.5 h-3.5" />
                Tabel
              </button>
              <button
                type="button"
                onClick={() => setViewMode("card")}
                className={`inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded cursor-pointer ${
                  viewMode === "card"
                    ? "bg-white text-slate-900 shadow-sm"
                    : "text-slate-600"
                }`}
              >
                <LayoutGrid className="w-3.5 h-3.5" />
                Kartu
              </button>
            </div>
          </div>

          {filteredWaste.length === 0 ? (
            <div className="p-10 rounded-xl bg-white border border-slate-200 text-center text-sm text-slate-500">
              Tidak ada laporan sampah yang cocok dengan filter ini.
            </div>
          ) : viewMode === "table" ? (
            <div className="rounded-xl bg-white border border-slate-200 overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 font-semibold">
                    <th className="py-3 px-4">Tiket</th>
                    <th className="py-3 px-4">Judul &amp; Lokasi</th>
                    <th className="py-3 px-4">Jenis Sampah</th>
                    <th className="py-3 px-4">Urgensi</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4">Waktu</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredWaste.map((r) => (
                    <tr
                      key={r.id}
                      onClick={() => setSelectedReport(r)}
                      className="hover:bg-slate-50 cursor-pointer"
                    >
                      <td className="py-3 px-4 font-mono font-semibold text-slate-800 whitespace-nowrap">
                        {r.ticketNumber}
                      </td>
                      <td className="py-3 px-4">
                        <p className="font-semibold text-slate-900">
                          {r.title}{" "}
                          {r.isSimulated && (
                            <span className="text-[10px] font-mono text-slate-400">
                              [DATA SIMULASI]
                            </span>
                          )}
                        </p>
                        <p className="text-slate-500">
                          {r.address} · {r.districtName}
                        </p>
                      </td>
                      <td className="py-3 px-4 text-slate-700 whitespace-nowrap">
                        {r.wasteType ? WASTE_TYPE_LABELS[r.wasteType] : "-"}
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        <span
                          className={`px-2 py-0.5 rounded border text-[11px] font-medium ${getUrgencyColorClass(
                            r.urgency
                          )}`}
                        >
                          {URGENCY_LABELS[r.urgency]}
                        </span>
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        <span
                          className={`px-2 py-0.5 rounded border text-[11px] font-medium ${getStatusColorClass(
                            r.status
                          )}`}
                        >
                          {STATUS_LABELS[r.status]}
                        </span>
                      </td>
                      <td className="py-3 px-4 font-mono text-slate-500 tabular-nums whitespace-nowrap">
                        {formatIndonesianDate(r.createdAt)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
              {filteredWaste.map((r) => (
                <div
                  key={r.id}
                  onClick={() => setSelectedReport(r)}
                  className="rounded-xl bg-white border border-slate-200 overflow-hidden hover:border-emerald-300 transition-colors cursor-pointer flex flex-col"
                >
                  {r.images[0]?.imageUrl && (
                    <img
                      src={r.images[0].imageUrl}
                      alt={r.title}
                      referrerPolicy="no-referrer"
                      className="w-full h-40 object-cover"
                    />
                  )}
                  <div className="p-4 flex-1 flex flex-col justify-between space-y-3">
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between text-[11px] text-slate-500 font-mono">
                        <span>{r.ticketNumber}</span>
                        <span>{r.isSimulated ? "DATA SIMULASI" : "WARGA"}</span>
                      </div>
                      <h3 className="text-sm font-bold text-slate-900">{r.title}</h3>
                      <p className="text-xs text-slate-600 line-clamp-2">{r.description}</p>
                    </div>
                    <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-xs">
                      <span
                        className={`px-2 py-0.5 rounded border text-[11px] font-medium ${getStatusColorClass(
                          r.status
                        )}`}
                      >
                        {STATUS_LABELS[r.status]}
                      </span>
                      <span className="text-slate-500">{r.districtName}</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {activeTab === "statistik" && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="p-5 rounded-xl bg-white border border-slate-200">
              <p className="text-xs text-slate-500">Jumlah Laporan Sampah</p>
              <p className="text-3xl font-bold text-slate-900 mt-1 font-mono tabular-nums">
                {wasteStats.total}
              </p>
            </div>
            <div className="p-5 rounded-xl bg-white border border-slate-200">
              <p className="text-xs text-slate-500">Jenis Sampah Terbanyak</p>
              <p className="text-lg font-bold text-emerald-700 mt-2">
                {wasteStats.topType}
              </p>
            </div>
            <div className="p-5 rounded-xl bg-white border border-slate-200">
              <p className="text-xs text-slate-500">Wilayah Laporan Terbanyak</p>
              <p className="text-lg font-bold text-slate-900 mt-2">
                {wasteStats.topDistrict}
              </p>
            </div>
            <div className="p-5 rounded-xl bg-white border border-slate-200">
              <p className="text-xs text-slate-500">Laporan Sampah Selesai</p>
              <p className="text-3xl font-bold text-emerald-700 mt-1 font-mono tabular-nums">
                {wasteStats.resolved}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="p-5 rounded-xl bg-white border border-slate-200 space-y-3">
              <h3 className="text-sm font-bold text-slate-900">
                Distribusi Berdasarkan Jenis Sampah
              </h3>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={wasteStats.typeChart}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                    <XAxis dataKey="name" tick={{ fontSize: 10 }} />
                    <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                    <Tooltip />
                    <Bar dataKey="jumlah" name="Laporan" fill="#059669" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="p-5 rounded-xl bg-white border border-slate-200 space-y-3">
              <h3 className="text-sm font-bold text-slate-900">
                Laporan Sampah per Kecamatan
              </h3>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={wasteStats.districtChart}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                    <XAxis dataKey="name" tick={{ fontSize: 10 }} />
                    <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                    <Tooltip />
                    <Bar dataKey="jumlah" name="Laporan" fill="#0F172A" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>
        </div>
      )}

      <ReportDetailModal report={selectedReport} onClose={() => setSelectedReport(null)} />
    </div>
  );
}
