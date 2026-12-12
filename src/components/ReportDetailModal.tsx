import {
  Calendar,
  CheckCircle2,
  Droplets,
  MapPin,
  ShieldCheck,
  Trash2,
  UserCheck,
  X,
} from "lucide-react";
import { useState } from "react";
import { useApp } from "../context/AppContext";
import { Report, UrgencyLevel } from "../types";
import {
  formatIndonesianDate,
  getStatusColorClass,
  getUrgencyColorClass,
  ROAD_CONDITION_LABELS,
  ROLE_LABELS,
  STATUS_LABELS,
  URGENCY_LABELS,
  WASTE_TYPE_LABELS,
} from "../utils/formatters";

interface ReportDetailModalProps {
  report: Report | null;
  onClose: () => void;
}

export function ReportDetailModal({ report, onClose }: ReportDetailModalProps) {
  const {
    currentUser,
    users,
    verifyReport,
    claimReportTask,
    assignOfficer,
    deleteReport,
    showToast,
  } = useApp();

  const [verifyUrgency, setVerifyUrgency] = useState<UrgencyLevel>(
    report?.urgency || "sedang"
  );
  const [verifyNote, setVerifyNote] = useState("");
  const [selectedOfficerId, setSelectedOfficerId] = useState(
    report?.assignedOfficerId || ""
  );

  if (!report) return null;

  const officersList = users.filter((u) => u.role === "petugas" && u.isActive);
  const canDelete =
    currentUser &&
    (currentUser.role === "admin" ||
      (currentUser.id === report.reporterId &&
        report.status === "menunggu_verifikasi"));

  const handleVerify = (next: "terverifikasi" | "menunggu_petugas" | "ditolak") => {
    const res = verifyReport(report.id, next, verifyUrgency, verifyNote);
    if (!res.ok && res.error) showToast(res.error, "error");
    else onClose();
  };

  const handleAssign = () => {
    if (!selectedOfficerId) {
      showToast("Pilih petugas terlebih dahulu.", "error");
      return;
    }
    const res = assignOfficer(report.id, selectedOfficerId);
    if (!res.ok && res.error) showToast(res.error, "error");
  };

  const handleClaim = () => {
    const res = claimReportTask(report.id);
    if (!res.ok && res.error) showToast(res.error, "error");
  };

  const handleDelete = () => {
    const res = deleteReport(report.id);
    if (!res.ok && res.error) showToast(res.error, "error");
    else onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="report-detail-title"
    >
      <div className="bg-white rounded-2xl border border-slate-200 max-w-3xl w-full max-h-[90vh] overflow-y-auto shadow-xl">
        {/* Header */}
        <div className="sticky top-0 z-10 flex items-start justify-between gap-4 px-6 py-4 bg-white border-b border-slate-200">
          <div>
            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
              <span className="font-mono font-semibold text-slate-800">
                {report.ticketNumber}
              </span>
              <span aria-hidden="true">·</span>
              <span>{report.category === "sampah" ? "Manajemen Sampah" : "FloodWatch"}</span>
              <span aria-hidden="true">·</span>
              <span>{report.isSimulated ? "DATA SIMULASI" : "Laporan Aplikasi"}</span>
            </div>
            <h2
              id="report-detail-title"
              className="text-lg font-bold text-slate-900 mt-1"
            >
              {report.title}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup detail"
            className="p-2 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-6">
          {/* Status & Metadata Strip */}
          <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-100">
            <div className="flex flex-wrap items-center gap-2">
              <span
                className={`inline-flex items-center px-2.5 py-1 rounded-md border text-xs font-medium ${getStatusColorClass(
                  report.status
                )}`}
              >
                {STATUS_LABELS[report.status]}
              </span>
              <span
                className={`inline-flex items-center px-2.5 py-1 rounded-md border text-xs font-medium ${getUrgencyColorClass(
                  report.urgency
                )}`}
              >
                Urgensi: {URGENCY_LABELS[report.urgency]}
              </span>
            </div>
            <div className="text-xs text-slate-500 flex items-center gap-1.5 tabular-nums">
              <Calendar className="w-3.5 h-3.5" />
              {formatIndonesianDate(report.createdAt)}
            </div>
          </div>

          {/* Description & Details */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-3">
              <h3 className="text-sm font-semibold text-slate-900">Informasi Kejadian</h3>
              <p className="text-sm text-slate-600 leading-relaxed">{report.description}</p>

              <div className="space-y-2 pt-2 text-xs text-slate-600">
                <div className="flex items-start gap-2">
                  <MapPin className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
                  <div>
                    <p className="font-medium text-slate-800">{report.districtName}</p>
                    <p>{report.address}</p>
                    <p className="font-mono text-slate-500 mt-0.5 tabular-nums">
                      {report.latitude.toFixed(5)}, {report.longitude.toFixed(5)}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <UserCheck className="w-4 h-4 text-slate-400 shrink-0" />
                  <span>
                    Pelapor: <strong className="text-slate-800">{report.reporterName}</strong>
                  </span>
                </div>
                {report.assignedOfficerName && (
                  <div className="flex items-center gap-2">
                    <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
                    <span>
                      Petugas Penanggung Jawab:{" "}
                      <strong className="text-slate-800">{report.assignedOfficerName}</strong>
                    </span>
                  </div>
                )}
              </div>

              {report.category === "sampah" && report.wasteType && (
                <div className="p-3 rounded-xl bg-emerald-50/70 border border-emerald-200 text-xs text-emerald-900">
                  <span className="font-semibold">Jenis Sampah:</span>{" "}
                  {WASTE_TYPE_LABELS[report.wasteType]}
                  {report.aiClassification && (
                    <p className="mt-1 text-emerald-800">
                      Deteksi AI ({report.aiClassification.confidence}%):{" "}
                      {report.aiClassification.detectedClass} — {report.aiClassification.reasoning}
                    </p>
                  )}
                </div>
              )}

              {report.category === "banjir" && (
                <div className="p-3 rounded-xl bg-sky-50/70 border border-sky-200 text-xs text-sky-900 space-y-1">
                  <div className="flex items-center gap-1.5 font-semibold">
                    <Droplets className="w-3.5 h-3.5 text-sky-600" />
                    Kondisi Genangan
                  </div>
                  <p>
                    Ketinggian air:{" "}
                    <strong className="font-mono tabular-nums">
                      {report.waterLevelCm ?? 0} cm
                    </strong>
                  </p>
                  <p>
                    Kondisi jalan:{" "}
                    {report.roadCondition
                      ? ROAD_CONDITION_LABELS[report.roadCondition]
                      : "-"}
                  </p>
                  <p>Akses jalan: {report.roadAccess || "-"}</p>
                </div>
              )}
            </div>

            {/* Dokumentasi Foto */}
            <div className="space-y-3">
              <h3 className="text-sm font-semibold text-slate-900">Dokumentasi Foto</h3>
              {report.images.length === 0 ? (
                <div className="h-44 rounded-xl border border-dashed border-slate-200 flex items-center justify-center text-xs text-slate-400">
                  Tidak ada lampiran foto pada laporan ini.
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-3">
                  {report.images.map((img) => (
                    <div
                      key={img.id}
                      className="rounded-xl overflow-hidden border border-slate-200 bg-slate-50"
                    >
                      <img
                        src={img.imageUrl}
                        alt={`${report.title} (${img.stage})`}
                        referrerPolicy="no-referrer"
                        className="w-full h-44 object-cover"
                      />
                      <div className="px-3 py-1.5 text-[11px] text-slate-600 flex items-center justify-between bg-white border-t border-slate-100">
                        <span className="font-medium capitalize">
                          Tahap: {img.stage}
                        </span>
                        <span>Oleh {img.uploadedBy}</span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Riwayat Perubahan Status */}
          <div className="space-y-3 pt-2 border-t border-slate-200">
            <h3 className="text-sm font-semibold text-slate-900">
              Riwayat Perubahan Status
            </h3>
            <div className="space-y-2.5">
              {report.statusHistories.map((h) => (
                <div
                  key={h.id}
                  className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 p-3 rounded-xl bg-slate-50 border border-slate-200/80 text-xs"
                >
                  <div>
                    <span className="font-semibold text-slate-900">
                      {STATUS_LABELS[h.status]}
                    </span>
                    <span className="text-slate-400 mx-1.5">·</span>
                    <span className="text-slate-700">
                      {h.changedByName} ({ROLE_LABELS[h.changedByRole]})
                    </span>
                    <p className="text-slate-600 mt-0.5">{h.note}</p>
                  </div>
                  <span className="font-mono text-[11px] text-slate-500 tabular-nums shrink-0">
                    {formatIndonesianDate(h.createdAt)}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Role Actions */}
          {currentUser?.role === "admin" && (
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
              <h4 className="text-sm font-semibold text-slate-900">
                Tindakan Administrator
              </h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Tetapkan Urgensi
                  </label>
                  <select
                    value={verifyUrgency}
                    onChange={(e) => setVerifyUrgency(e.target.value as UrgencyLevel)}
                    className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 bg-white"
                  >
                    <option value="rendah">Rendah</option>
                    <option value="sedang">Sedang</option>
                    <option value="tinggi">Tinggi</option>
                    <option value="darurat">Darurat</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Tugaskan Petugas
                  </label>
                  <div className="flex gap-2">
                    <select
                      value={selectedOfficerId}
                      onChange={(e) => setSelectedOfficerId(e.target.value)}
                      className="flex-1 px-3 py-2 text-xs rounded-lg border border-slate-200 bg-white"
                    >
                      <option value="">-- Pilih Petugas --</option>
                      {officersList.map((o) => (
                        <option key={o.id} value={o.id}>
                          {o.name}
                        </option>
                      ))}
                    </select>
                    <button
                      type="button"
                      onClick={handleAssign}
                      className="px-3 py-2 text-xs font-medium rounded-lg bg-slate-900 text-white hover:bg-slate-800 whitespace-nowrap cursor-pointer"
                    >
                      Tugaskan
                    </button>
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Catatan Verifikasi
                </label>
                <input
                  type="text"
                  value={verifyNote}
                  onChange={(e) => setVerifyNote(e.target.value)}
                  placeholder="Contoh: Laporan valid dan prioritas penanganan cepat."
                  className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 bg-white"
                />
              </div>

              <div className="flex flex-wrap items-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => handleVerify("terverifikasi")}
                  className="px-3.5 py-2 text-xs font-medium rounded-lg bg-sky-600 text-white hover:bg-sky-700 cursor-pointer"
                >
                  Verifikasi Laporan
                </button>
                <button
                  type="button"
                  onClick={() => handleVerify("menunggu_petugas")}
                  className="px-3.5 py-2 text-xs font-medium rounded-lg bg-emerald-600 text-white hover:bg-emerald-700 cursor-pointer"
                >
                  Teruskan ke Petugas
                </button>
                <button
                  type="button"
                  onClick={() => handleVerify("ditolak")}
                  className="px-3.5 py-2 text-xs font-medium rounded-lg border border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100 cursor-pointer"
                >
                  Tolak Laporan
                </button>
              </div>
            </div>
          )}

          {currentUser?.role === "petugas" &&
            !report.assignedOfficerId &&
            report.status !== "selesai" &&
            report.status !== "ditolak" && (
              <div className="flex items-center justify-between gap-4 p-4 rounded-xl bg-emerald-50 border border-emerald-200">
                <div className="text-xs text-emerald-900">
                  <p className="font-semibold">Tugas Tersedia untuk Diambil</p>
                  <p>Ambil tugas ini untuk memulai proses penanganan di lapangan.</p>
                </div>
                <button
                  type="button"
                  onClick={handleClaim}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-emerald-600 text-white text-xs font-semibold hover:bg-emerald-700 whitespace-nowrap cursor-pointer"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  Ambil Tugas
                </button>
              </div>
            )}

          {canDelete && (
            <div className="flex justify-end pt-2">
              <button
                type="button"
                onClick={handleDelete}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium text-rose-700 hover:bg-rose-50 border border-rose-200 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                Hapus Laporan
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
