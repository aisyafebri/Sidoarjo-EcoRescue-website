import { FilePlus2, History, Search } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { ReportDetailModal } from "../components/ReportDetailModal";
import { UnifiedReportForm } from "../components/UnifiedReportForm";
import { useApp } from "../context/AppContext";
import { Report } from "../types";
import {
  formatIndonesianDate,
  getStatusColorClass,
  getUrgencyColorClass,
  STATUS_LABELS,
  URGENCY_LABELS,
} from "../utils/formatters";

export function SmartReportingPage() {
  const { reports, currentUser } = useApp();
  const [searchParams] = useSearchParams();

  const initialTicket = searchParams.get("tiket") || "";
  const [activeTab, setActiveTab] = useState<"buat" | "lacak" | "riwayat">(
    initialTicket ? "lacak" : "buat"
  );
  const [ticketQuery, setTicketQuery] = useState(initialTicket);
  const [selectedReport, setSelectedReport] = useState<Report | null>(null);

  useEffect(() => {
    const t = searchParams.get("tiket");
    if (t) {
      setTicketQuery(t);
      setActiveTab("lacak");
    }
  }, [searchParams]);

  const trackedReport = useMemo(() => {
    const q = ticketQuery.trim().toUpperCase();
    if (!q) return null;
    return (
      reports.find(
        (r) => r.ticketNumber.toUpperCase() === q || r.id.toUpperCase() === q
      ) || null
    );
  }, [reports, ticketQuery]);

  const myReports = useMemo(() => {
    if (!currentUser) return [];
    return reports.filter((r) => r.reporterId === currentUser.id);
  }, [reports, currentUser]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            Smart Reporting &amp; Pelacakan Tiket
          </h1>
          <p className="text-sm text-slate-600 mt-0.5">
            Laporkan masalah sampah atau banjir dalam satu formulir terpadu dan lacak progresnya.
          </p>
        </div>

        <div className="inline-flex items-center gap-1 p-1 bg-slate-200/70 rounded-lg self-start sm:self-auto">
          <button
            type="button"
            onClick={() => setActiveTab("buat")}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-md cursor-pointer whitespace-nowrap ${
              activeTab === "buat"
                ? "bg-white text-slate-900 shadow-sm"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            <FilePlus2 className="w-3.5 h-3.5" />
            Buat Laporan
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("lacak")}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-md cursor-pointer whitespace-nowrap ${
              activeTab === "lacak"
                ? "bg-white text-slate-900 shadow-sm"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            <Search className="w-3.5 h-3.5" />
            Lacak Tiket
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("riwayat")}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-md cursor-pointer whitespace-nowrap ${
              activeTab === "riwayat"
                ? "bg-white text-slate-900 shadow-sm"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            <History className="w-3.5 h-3.5" />
            Riwayat Saya ({myReports.length})
          </button>
        </div>
      </div>

      {activeTab === "buat" && (
        <div className="p-6 rounded-2xl bg-white border border-slate-200">
          <UnifiedReportForm
            onSuccess={(created) => {
              setTicketQuery(created.ticketNumber);
            }}
          />
        </div>
      )}

      {activeTab === "lacak" && (
        <div className="space-y-5">
          <div className="p-6 rounded-2xl bg-white border border-slate-200 space-y-4">
            <h2 className="text-base font-bold text-slate-900">
              Pencarian Laporan Berdasarkan Nomor Tiket
            </h2>
            <div className="flex flex-col sm:flex-row gap-3">
              <input
                type="text"
                value={ticketQuery}
                onChange={(e) => setTicketQuery(e.target.value)}
                placeholder="Masukkan nomor tiket, contoh: ECO-2026-1001"
                className="flex-1 px-4 py-2.5 text-sm font-mono rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-600"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
              <span>Contoh tiket tersedia:</span>
              {reports.slice(0, 4).map((r) => (
                <button
                  key={r.id}
                  type="button"
                  onClick={() => setTicketQuery(r.ticketNumber)}
                  className="font-mono px-2 py-1 rounded bg-slate-100 hover:bg-slate-200 text-slate-700 cursor-pointer"
                >
                  {r.ticketNumber}
                </button>
              ))}
            </div>
          </div>

          {ticketQuery.trim() && !trackedReport && (
            <div className="p-8 rounded-2xl bg-white border border-slate-200 text-center text-sm text-slate-500">
              Tiket dengan nomor <strong className="font-mono">{ticketQuery}</strong> tidak
              ditemukan. Periksa kembali penulisan nomor tiket Anda.
            </div>
          )}

          {trackedReport && (
            <div className="p-6 rounded-2xl bg-white border border-slate-200 space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-100">
                <div>
                  <p className="text-xs font-mono text-slate-500">
                    {trackedReport.ticketNumber} ·{" "}
                    {trackedReport.isSimulated ? "DATA SIMULASI" : "LAPORAN WARGA"}
                  </p>
                  <h3 className="text-lg font-bold text-slate-900 mt-0.5">
                    {trackedReport.title}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedReport(trackedReport)}
                  className="px-4 py-2 rounded-lg bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 cursor-pointer self-start"
                >
                  Lihat Detail Lengkap
                </button>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-xs">
                <div>
                  <p className="text-slate-500">Status Saat Ini</p>
                  <span
                    className={`inline-flex mt-1 px-2 py-0.5 rounded border font-medium ${getStatusColorClass(
                      trackedReport.status
                    )}`}
                  >
                    {STATUS_LABELS[trackedReport.status]}
                  </span>
                </div>
                <div>
                  <p className="text-slate-500">Prioritas</p>
                  <span
                    className={`inline-flex mt-1 px-2 py-0.5 rounded border font-medium ${getUrgencyColorClass(
                      trackedReport.urgency
                    )}`}
                  >
                    {URGENCY_LABELS[trackedReport.urgency]}
                  </span>
                </div>
                <div>
                  <p className="text-slate-500">Wilayah</p>
                  <p className="font-semibold text-slate-900 mt-1">
                    {trackedReport.districtName}
                  </p>
                </div>
                <div>
                  <p className="text-slate-500">Petugas Penanganan</p>
                  <p className="font-semibold text-slate-900 mt-1">
                    {trackedReport.assignedOfficerName || "Belum ditugaskan"}
                  </p>
                </div>
              </div>

              <div className="space-y-2.5 pt-2">
                <p className="text-xs font-semibold text-slate-700">
                  Jejak Waktu Perubahan Status
                </p>
                {trackedReport.statusHistories.map((h) => (
                  <div
                    key={h.id}
                    className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs"
                  >
                    <div>
                      <span className="font-semibold text-slate-900">
                        {STATUS_LABELS[h.status]}
                      </span>{" "}
                      <span className="text-slate-500">oleh {h.changedByName}</span>
                      <p className="text-slate-600 mt-0.5">{h.note}</p>
                    </div>
                    <span className="font-mono text-[11px] text-slate-500 tabular-nums">
                      {formatIndonesianDate(h.createdAt)}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {activeTab === "riwayat" && (
        <div className="rounded-2xl bg-white border border-slate-200 overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-200">
            <h2 className="text-base font-bold text-slate-900">
              Riwayat Laporan Saya ({currentUser?.name})
            </h2>
          </div>
          {myReports.length === 0 ? (
            <div className="p-10 text-center space-y-3">
              <p className="text-sm text-slate-500">
                Anda belum pernah mengirimkan laporan lingkungan.
              </p>
              <button
                type="button"
                onClick={() => setActiveTab("buat")}
                className="px-4 py-2 rounded-lg bg-emerald-600 text-white text-xs font-semibold cursor-pointer"
              >
                Buat Laporan Pertama
              </button>
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {myReports.map((r) => (
                <div
                  key={r.id}
                  onClick={() => setSelectedReport(r)}
                  className="p-5 hover:bg-slate-50 cursor-pointer flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2 text-xs text-slate-500">
                      <span className="font-mono font-semibold text-slate-800">
                        {r.ticketNumber}
                      </span>
                      <span>·</span>
                      <span>{r.category === "sampah" ? "Sampah" : "Banjir"}</span>
                      <span>·</span>
                      <span>{r.districtName}</span>
                    </div>
                    <p className="text-sm font-bold text-slate-900">{r.title}</p>
                  </div>
                  <div className="flex items-center gap-3 shrink-0">
                    <span
                      className={`px-2.5 py-1 rounded border text-xs font-medium ${getStatusColorClass(
                        r.status
                      )}`}
                    >
                      {STATUS_LABELS[r.status]}
                    </span>
                    <span className="text-xs font-mono text-slate-500 tabular-nums">
                      {formatIndonesianDate(r.createdAt, false)}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      <ReportDetailModal report={selectedReport} onClose={() => setSelectedReport(null)} />
    </div>
  );
}
