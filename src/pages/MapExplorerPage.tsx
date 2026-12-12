import { Filter } from "lucide-react";
import { useMemo, useState } from "react";
import { LeafletMap } from "../components/LeafletMap";
import { ReportDetailModal } from "../components/ReportDetailModal";
import { useApp } from "../context/AppContext";
import { DISTRICTS } from "../data/sidoarjoSeed";
import { Report } from "../types";
import { STATUS_LABELS } from "../utils/formatters";

export function MapExplorerPage() {
  const { reports } = useApp();
  const [categoryFilter, setCategoryFilter] = useState<"all" | "sampah" | "banjir">("all");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [districtFilter, setDistrictFilter] = useState<string>("all");
  const [selectedReport, setSelectedReport] = useState<Report | null>(null);

  const filteredReports = useMemo(() => {
    return reports.filter((r) => {
      if (categoryFilter !== "all" && r.category !== categoryFilter) return false;
      if (statusFilter !== "all" && r.status !== statusFilter) return false;
      if (districtFilter !== "all" && r.districtId !== districtFilter) return false;
      return true;
    });
  }, [reports, categoryFilter, statusFilter, districtFilter]);

  const focusedDistrict = useMemo(() => {
    if (districtFilter === "all") return null;
    const d = DISTRICTS.find((item) => item.id === districtFilter);
    return d ? { lat: d.latitude, lng: d.longitude } : null;
  }, [districtFilter]);

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            Peta Geospasial Kabupaten Sidoarjo
          </h1>
          <p className="text-sm text-slate-600 mt-0.5">
            Visualisasi laporan sampah dan banjir berbasis data aplikasi ({filteredReports.length}{" "}
            titik ditampilkan).
          </p>
        </div>
      </div>

      {/* Filters Bar */}
      <div className="p-4 rounded-xl bg-white border border-slate-200 grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div>
          <label className="flex items-center gap-1.5 text-xs font-medium text-slate-700 mb-1">
            <Filter className="w-3.5 h-3.5" />
            Kategori Laporan
          </label>
          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value as "all" | "sampah" | "banjir")}
            className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 bg-white"
          >
            <option value="all">Semua Kategori</option>
            <option value="sampah">Manajemen Sampah</option>
            <option value="banjir">FloodWatch (Banjir)</option>
          </select>
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-700 mb-1">Status Penanganan</label>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 bg-white"
          >
            <option value="all">Semua Status</option>
            {Object.entries(STATUS_LABELS).map(([k, v]) => (
              <option key={k} value={k}>
                {v}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-700 mb-1">Kecamatan</label>
          <select
            value={districtFilter}
            onChange={(e) => setDistrictFilter(e.target.value)}
            className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 bg-white"
          >
            <option value="all">Semua Kecamatan (8 Wilayah)</option>
            {DISTRICTS.map((d) => (
              <option key={d.id} value={d.id}>
                {d.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      <LeafletMap
        reports={filteredReports}
        mode={categoryFilter === "sampah" ? "waste" : categoryFilter === "banjir" ? "flood" : "all"}
        heightClass="h-[560px]"
        onSelectReport={setSelectedReport}
        focusCoords={focusedDistrict}
      />

      <ReportDetailModal report={selectedReport} onClose={() => setSelectedReport(null)} />
    </div>
  );
}
