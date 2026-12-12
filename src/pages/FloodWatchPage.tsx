import {
  AlertTriangle,
  BarChart3,
  Droplets,
  Map,
  PlusCircle,
  ShieldAlert,
  Sparkles,
} from "lucide-react";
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
import { DISTRICTS } from "../data/sidoarjoSeed";
import { aiService } from "../services/aiService";
import { FloodRiskAssistantResult, Report, RoadCondition } from "../types";
import {
  DATA_SOURCE_LABELS,
  formatIndonesianDate,
  getAlertLevelStyle,
  getStatusColorClass,
  ROAD_CONDITION_LABELS,
  STATUS_LABELS,
  URGENCY_LABELS,
} from "../utils/formatters";

export function FloodWatchPage() {
  const { reports, alerts } = useApp();
  const [activeTab, setActiveTab] = useState<
    "peringatan" | "peta" | "lapor" | "statistik"
  >("peringatan");

  const [districtFilter, setDistrictFilter] = useState("all");
  const [urgencyFilter, setUrgencyFilter] = useState("all");
  const [selectedReport, setSelectedReport] = useState<Report | null>(null);

  // AI Flood Risk Assistant state
  const [riskDistrictId, setRiskDistrictId] = useState(DISTRICTS[1].id); // Taman default
  const [riskWaterCm, setRiskWaterCm] = useState(35);
  const [riskRoadCond, setRiskRoadCond] =
    useState<RoadCondition>("tergenang_sedang");
  const [riskResult, setRiskResult] = useState<FloodRiskAssistantResult | null>(
    null
  );
  const [riskLoading, setRiskLoading] = useState(false);

  const floodReports = useMemo(
    () => reports.filter((r) => r.category === "banjir"),
    [reports]
  );

  const filteredFloodMap = useMemo(() => {
    return floodReports.filter((r) => {
      if (districtFilter !== "all" && r.districtId !== districtFilter) return false;
      if (urgencyFilter !== "all" && r.urgency !== urgencyFilter) return false;
      return true;
    });
  }, [floodReports, districtFilter, urgencyFilter]);

  const floodStats = useMemo(() => {
    const resolved = floodReports.filter((r) => r.status === "selesai").length;
    const byDistrict: Record<string, number> = {};
    const affectedDistricts = new Set<string>();

    floodReports.forEach((r) => {
      byDistrict[r.districtName] = (byDistrict[r.districtName] || 0) + 1;
      if (r.status !== "selesai" && r.status !== "ditolak") {
        affectedDistricts.add(r.districtName);
      }
    });

    const topDistrictEntry = Object.entries(byDistrict).sort((a, b) => b[1] - a[1])[0];
    const districtChart = DISTRICTS.map((d) => ({
      name: d.name.replace("Kecamatan ", ""),
      jumlah: byDistrict[d.name] || 0,
    }));

    return {
      total: floodReports.length,
      resolved,
      affectedCount: affectedDistricts.size,
      topDistrict: topDistrictEntry ? topDistrictEntry[0] : "-",
      districtChart,
    };
  }, [floodReports]);

  const handleEvaluateFloodRisk = async () => {
    const dist = DISTRICTS.find((d) => d.id === riskDistrictId) || DISTRICTS[0];
    const recentFloodCount = floodReports.filter(
      (r) => r.districtId === dist.id && r.status !== "selesai"
    ).length;
    const nearbyWasteBlockedCount = reports.filter(
      (r) =>
        r.category === "sampah" &&
        r.districtId === dist.id &&
        r.wasteType === "sungai" &&
        r.status !== "selesai"
    ).length;

    setRiskLoading(true);
    const result = await aiService.evaluateFloodRisk({
      district: dist.name,
      waterLevelCm: riskWaterCm,
      roadCondition: riskRoadCond,
      roadAccess: ROAD_CONDITION_LABELS[riskRoadCond],
      recentFloodCount,
      nearbyWasteBlockedCount,
    });
    setRiskLoading(false);
    setRiskResult(result);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            FloodWatch Sidoarjo
          </h1>
          <p className="text-sm text-slate-600 mt-0.5">
            Pelaporan genangan banjir, peta kondisi akses jalan, peringatan wilayah, dan asisten
            evaluasi risiko.
          </p>
        </div>

        <div className="inline-flex flex-wrap items-center gap-1 p-1 bg-slate-200/70 rounded-lg self-start sm:self-auto">
          {(
            [
              { id: "peringatan", label: "Peringatan & AI", icon: ShieldAlert },
              { id: "peta", label: "FloodMap", icon: Map },
              { id: "lapor", label: "Lapor Banjir", icon: PlusCircle },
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

      {/* Explicit Transparency Notice */}
      <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900 flex items-start gap-2.5">
        <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
        <div className="space-y-0.5">
          <p className="font-semibold">Transparansi Sumber Data FloodWatch</p>
          <p>
            Aplikasi ini belum terhubung ke sensor ketinggian air otomatis maupun umpan prakiraan
            cuaca real-time BMKG. Seluruh informasi yang ditampilkan dibedakan secara jelas antara{" "}
            <strong>Laporan Masyarakat</strong>, <strong>Data Simulasi</strong>, dan{" "}
            <strong>Pembaruan Admin Daerah</strong>.
          </p>
        </div>
      </div>

      {activeTab === "lapor" && (
        <div className="p-6 rounded-2xl bg-white border border-slate-200">
          <UnifiedReportForm
            lockedCategory="banjir"
            onSuccess={() => setActiveTab("peta")}
          />
        </div>
      )}

      {activeTab === "peta" && (
        <div className="space-y-4">
          <div className="p-4 rounded-xl bg-white border border-slate-200 grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Filter Kecamatan
              </label>
              <select
                value={districtFilter}
                onChange={(e) => setDistrictFilter(e.target.value)}
                className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 bg-white"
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
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Filter Tingkat Urgensi
              </label>
              <select
                value={urgencyFilter}
                onChange={(e) => setUrgencyFilter(e.target.value)}
                className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 bg-white"
              >
                <option value="all">Semua Tingkat Urgensi</option>
                <option value="rendah">Rendah</option>
                <option value="sedang">Sedang</option>
                <option value="tinggi">Tinggi</option>
                <option value="darurat">Darurat</option>
              </select>
            </div>
          </div>

          <LeafletMap
            reports={filteredFloodMap}
            mode="flood"
            heightClass="h-[520px]"
            onSelectReport={setSelectedReport}
          />
        </div>
      )}

      {activeTab === "peringatan" && (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
          {/* Active Flood Alerts */}
          <div className="xl:col-span-7 space-y-4">
            <h2 className="text-base font-bold text-slate-900">
              Peringatan Banjir Terbaru per Wilayah
            </h2>
            <div className="space-y-3">
              {alerts
                .filter((a) => a.isActive)
                .map((alert) => {
                  const style = getAlertLevelStyle(alert.level);
                  return (
                    <div
                      key={alert.id}
                      className="p-5 rounded-xl bg-white border border-slate-200 space-y-3"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span
                            className={`px-2.5 py-1 rounded text-xs font-bold border ${style.bg} ${style.text} ${style.border}`}
                          >
                            Status: {alert.level}
                          </span>
                          <span className="text-xs font-semibold text-slate-700">
                            {alert.districtName}
                          </span>
                        </div>
                        <span className="text-[11px] font-mono text-slate-500">
                          Sumber: {DATA_SOURCE_LABELS[alert.sourceType]}
                        </span>
                      </div>

                      <h3 className="text-base font-bold text-slate-900">{alert.title}</h3>
                      <p className="text-xs text-slate-600 leading-relaxed">
                        <strong>Kondisi Air:</strong> {alert.waterCondition}
                      </p>
                      <div className="p-3 rounded-lg bg-slate-50 border border-slate-200 text-xs text-slate-700">
                        <strong className="text-slate-900">Rekomendasi Keselamatan:</strong>{" "}
                        {alert.safetyRecommendation}
                      </div>
                      <div className="text-[11px] text-slate-400 flex justify-between">
                        <span>Diperbarui oleh {alert.updatedBy}</span>
                        <span className="tabular-nums">
                          {formatIndonesianDate(alert.updatedAt)}
                        </span>
                      </div>
                    </div>
                  );
                })}
            </div>
          </div>

          {/* AI Flood Risk Assistant */}
          <div className="xl:col-span-5 space-y-4">
            <div className="p-5 rounded-2xl bg-slate-900 text-white space-y-4">
              <div className="flex items-center gap-2 text-sky-400 text-xs font-semibold">
                <Sparkles className="w-4 h-4" />
                AI Flood Risk Assistant
              </div>
              <h2 className="text-lg font-bold">
                Evaluasi Kewaspadaan Genangan Wilayah
              </h2>
              <p className="text-xs text-slate-300 leading-relaxed">
                Analisis sederhana berdasarkan ketinggian air terlapor, frekuensi laporan pada
                kecamatan yang sama, dan titik sumbatan sampah sungai di sekitar wilayah.
              </p>

              <div className="space-y-3 text-xs">
                <div>
                  <label className="block text-slate-300 mb-1">Pilih Kecamatan</label>
                  <select
                    value={riskDistrictId}
                    onChange={(e) => setRiskDistrictId(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg bg-slate-800 border border-slate-700 text-white"
                  >
                    {DISTRICTS.map((d) => (
                      <option key={d.id} value={d.id}>
                        {d.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-slate-300 mb-1">
                      Ketinggian Air (cm)
                    </label>
                    <input
                      type="number"
                      min={0}
                      max={250}
                      value={riskWaterCm}
                      onChange={(e) => setRiskWaterCm(Number(e.target.value))}
                      className="w-full px-3 py-2 rounded-lg bg-slate-800 border border-slate-700 text-white font-mono tabular-nums"
                    />
                  </div>
                  <div>
                    <label className="block text-slate-300 mb-1">Kondisi Jalan</label>
                    <select
                      value={riskRoadCond}
                      onChange={(e) => setRiskRoadCond(e.target.value as RoadCondition)}
                      className="w-full px-3 py-2 rounded-lg bg-slate-800 border border-slate-700 text-white"
                    >
                      <option value="normal">Normal</option>
                      <option value="tergenang_ringan">Tergenang Ringan</option>
                      <option value="tergenang_sedang">Tergenang Sedang</option>
                      <option value="tergenang_berat">Tergenang Berat</option>
                    </select>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={handleEvaluateFloodRisk}
                  disabled={riskLoading}
                  className="w-full py-2.5 px-4 rounded-lg bg-sky-600 hover:bg-sky-700 text-white font-semibold transition-colors cursor-pointer disabled:opacity-60"
                >
                  {riskLoading ? "Mengevaluasi Risiko..." : "Evaluasi Tingkat Kewaspadaan"}
                </button>
              </div>

              {riskResult && (
                <div className="p-4 rounded-xl bg-slate-800 border border-slate-700 space-y-3 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-white">
                      Rekomendasi: {riskResult.alertLevel}
                    </span>
                    <span className="font-mono text-[10px] text-sky-300">
                      {riskResult.source === "gemini"
                        ? "Gemini AI"
                        : "Fallback Aturan Lokal"}
                    </span>
                  </div>
                  <p className="text-slate-200 leading-relaxed">{riskResult.assessment}</p>
                  <div className="space-y-1">
                    <p className="font-semibold text-white">Langkah Keselamatan:</p>
                    <ul className="list-disc pl-4 space-y-1 text-slate-300">
                      {riskResult.safetyActions.map((act, idx) => (
                        <li key={idx}>{act}</li>
                      ))}
                    </ul>
                  </div>
                  <div className="pt-2 border-t border-slate-700 text-[11px] text-amber-300 space-y-1">
                    <p>
                      <strong>Keterbatasan Analisis:</strong> {riskResult.limitations}
                    </p>
                    <p className="text-slate-400 tabular-nums">
                      Waktu pembaruan: {formatIndonesianDate(riskResult.analyzedAt)}
                    </p>
                  </div>
                </div>
              )}
            </div>

            {/* Active Flood Reports List */}
            <div className="p-5 rounded-xl bg-white border border-slate-200 space-y-3">
              <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                <Droplets className="w-4 h-4 text-sky-600" />
                Laporan Banjir Terbaru
              </h3>
              <div className="divide-y divide-slate-100">
                {floodReports.slice(0, 4).map((r) => (
                  <div
                    key={r.id}
                    onClick={() => setSelectedReport(r)}
                    className="py-2.5 cursor-pointer hover:bg-slate-50 rounded px-1"
                  >
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-slate-900 truncate max-w-[200px]">
                        {r.title}
                      </span>
                      <span className="font-mono text-sky-700 font-bold tabular-nums">
                        {r.waterLevelCm ?? 0} cm
                      </span>
                    </div>
                    <div className="flex items-center justify-between text-[11px] text-slate-500 mt-1">
                      <span>
                        {r.districtName} · {URGENCY_LABELS[r.urgency]}
                      </span>
                      <span
                        className={`px-1.5 py-0.5 rounded border ${getStatusColorClass(
                          r.status
                        )}`}
                      >
                        {STATUS_LABELS[r.status]}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {activeTab === "statistik" && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="p-5 rounded-xl bg-white border border-slate-200">
              <p className="text-xs text-slate-500">Jumlah Laporan Banjir</p>
              <p className="text-3xl font-bold text-sky-700 mt-1 font-mono tabular-nums">
                {floodStats.total}
              </p>
            </div>
            <div className="p-5 rounded-xl bg-white border border-slate-200">
              <p className="text-xs text-slate-500">Kecamatan Terdampak Aktif</p>
              <p className="text-3xl font-bold text-orange-600 mt-1 font-mono tabular-nums">
                {floodStats.affectedCount}
              </p>
            </div>
            <div className="p-5 rounded-xl bg-white border border-slate-200">
              <p className="text-xs text-slate-500">Wilayah Sering Dilaporkan</p>
              <p className="text-lg font-bold text-slate-900 mt-2">
                {floodStats.topDistrict}
              </p>
            </div>
            <div className="p-5 rounded-xl bg-white border border-slate-200">
              <p className="text-xs text-slate-500">Penanganan Banjir Selesai</p>
              <p className="text-3xl font-bold text-emerald-700 mt-1 font-mono tabular-nums">
                {floodStats.resolved}
              </p>
            </div>
          </div>

          <div className="p-5 rounded-xl bg-white border border-slate-200 space-y-3">
            <h3 className="text-sm font-bold text-slate-900">
              Sebaran Laporan Banjir per Kecamatan
            </h3>
            <div className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={floodStats.districtChart}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                  <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Bar dataKey="jumlah" name="Laporan Banjir" fill="#0284C7" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      )}

      <ReportDetailModal report={selectedReport} onClose={() => setSelectedReport(null)} />
    </div>
  );
}
