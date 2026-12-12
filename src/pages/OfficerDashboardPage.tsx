import {
  Camera,
  CheckCircle2,
  ClipboardList,
  Lock,
  Map as MapIcon,
  Play,
  Wrench,
} from "lucide-react";
import React, { useMemo, useState } from "react";
import { LeafletMap } from "../components/LeafletMap";
import { ReportDetailModal } from "../components/ReportDetailModal";
import { useApp } from "../context/AppContext";
import { Report } from "../types";
import {
  formatIndonesianDate,
  getStatusColorClass,
  getUrgencyColorClass,
  readAndResizeImageAsDataUrl,
  STATUS_LABELS,
  URGENCY_LABELS,
} from "../utils/formatters";

export function OfficerDashboardPage() {
  const {
    reports,
    currentUser,
    claimReportTask,
    startHandlingReport,
    completeReportTask,
    showToast,
  } = useApp();

  const [activeTab, setActiveTab] = useState<
    "baru" | "dikerjakan" | "selesai" | "peta"
  >("baru");
  const [selectedReport, setSelectedReport] = useState<Report | null>(null);

  // Action modal state for handling/completing
  const [actionTarget, setActionTarget] = useState<{
    report: Report;
    mode: "start" | "complete";
  } | null>(null);
  const [actionNote, setActionNote] = useState("");
  const [actionImageUrl, setActionImageUrl] = useState<string | undefined>(
    undefined
  );
  const [actionImageName, setActionImageName] = useState("");

  const { newTasks, inProgressTasks, completedTasks, allFieldMapTasks } =
    useMemo(() => {
      const activePool = reports.filter((r) => r.status !== "ditolak");
      const newTasksList = activePool.filter(
        (r) =>
          r.status !== "selesai" &&
          (!r.assignedOfficerId ||
            r.status === "menunggu_verifikasi" ||
            r.status === "terverifikasi" ||
            r.status === "menunggu_petugas")
      );

      const inProgressList = activePool.filter((r) => {
        if (r.status === "selesai") return false;
        if (currentUser?.role === "admin") {
          return Boolean(r.assignedOfficerId);
        }
        return r.assignedOfficerId === currentUser?.id;
      });

      const completedList = activePool.filter((r) => {
        if (r.status !== "selesai") return false;
        if (currentUser?.role === "admin") return true;
        return r.assignedOfficerId === currentUser?.id;
      });

      return {
        newTasks: newTasksList,
        inProgressTasks: inProgressList,
        completedTasks: completedList,
        allFieldMapTasks: activePool.filter((r) => r.status !== "selesai"),
      };
    }, [reports, currentUser]);

  const handleOpenAction = (report: Report, mode: "start" | "complete") => {
    setActionTarget({ report, mode });
    setActionNote("");
    setActionImageUrl(undefined);
    setActionImageName("");
  };

  const handleUploadActionPhoto = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const { dataUrl } = await readAndResizeImageAsDataUrl(file);
      setActionImageUrl(dataUrl);
      setActionImageName(file.name);
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : "Gagal memproses foto.",
        "error"
      );
    }
  };

  const handleSubmitAction = (e: React.FormEvent) => {
    e.preventDefault();
    if (!actionTarget) return;

    if (!actionNote.trim()) {
      showToast("Harap isi catatan tindakan lapangan.", "error");
      return;
    }

    const res =
      actionTarget.mode === "start"
        ? startHandlingReport(
            actionTarget.report.id,
            actionNote,
            actionImageUrl
          )
        : completeReportTask(
            actionTarget.report.id,
            actionNote,
            actionImageUrl
          );

    if (!res.ok && res.error) {
      showToast(res.error, "error");
      return;
    }

    setActionTarget(null);
  };

  const renderTaskCard = (r: Report) => {
    const ownedByOther =
      Boolean(r.assignedOfficerId) &&
      r.assignedOfficerId !== currentUser?.id &&
      currentUser?.role !== "admin";

    const isOwnerOrAdmin =
      currentUser?.role === "admin" || r.assignedOfficerId === currentUser?.id;

    return (
      <div
        key={r.id}
        className="p-5 rounded-xl bg-white border border-slate-200 flex flex-col justify-between gap-4"
      >
        <div className="space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="font-mono font-bold text-slate-800">
              {r.ticketNumber} · {r.category === "sampah" ? "Sampah" : "Banjir"}
            </span>
            <span
              className={`px-2 py-0.5 rounded border text-[11px] font-medium ${getUrgencyColorClass(
                r.urgency
              )}`}
            >
              {URGENCY_LABELS[r.urgency]}
            </span>
          </div>

          <h3
            onClick={() => setSelectedReport(r)}
            className="text-base font-bold text-slate-900 hover:text-emerald-700 cursor-pointer"
          >
            {r.title}
          </h3>
          <p className="text-xs text-slate-600 line-clamp-2">{r.description}</p>

          <div className="text-xs text-slate-500 space-y-0.5 pt-1">
            <p>
              <strong className="text-slate-700">{r.districtName}</strong> · {r.address}
            </p>
            <p className="tabular-nums">
              Masuk: {formatIndonesianDate(r.createdAt)}
            </p>
            {r.assignedOfficerName && (
              <p className="text-emerald-700 font-medium">
                Petugas: {r.assignedOfficerName}
              </p>
            )}
          </div>
        </div>

        <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2">
          <span
            className={`px-2.5 py-1 rounded border text-[11px] font-medium ${getStatusColorClass(
              r.status
            )}`}
          >
            {STATUS_LABELS[r.status]}
          </span>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setSelectedReport(r)}
              className="px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              Detail
            </button>

            {ownedByOther ? (
              <span className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-100 text-slate-500 text-[11px] font-medium">
                <Lock className="w-3 h-3" />
                Milik {r.assignedOfficerName}
              </span>
            ) : (
              <>
                {!r.assignedOfficerId && r.status !== "selesai" && (
                  <button
                    type="button"
                    onClick={() => {
                      const res = claimReportTask(r.id);
                      if (!res.ok && res.error) showToast(res.error, "error");
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold cursor-pointer"
                  >
                    <ClipboardList className="w-3.5 h-3.5" />
                    Ambil Tugas
                  </button>
                )}

                {isOwnerOrAdmin &&
                  (r.status === "menunggu_petugas" ||
                    r.status === "terverifikasi" ||
                    r.status === "menunggu_verifikasi") && (
                    <button
                      type="button"
                      onClick={() => handleOpenAction(r, "start")}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-700 text-white text-xs font-semibold cursor-pointer"
                    >
                      <Play className="w-3.5 h-3.5" />
                      Mulai Penanganan
                    </button>
                  )}

                {isOwnerOrAdmin && r.status === "sedang_ditangani" && (
                  <button
                    type="button"
                    onClick={() => handleOpenAction(r, "complete")}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold cursor-pointer"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    Selesaikan Tugas
                  </button>
                )}
              </>
            )}
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            Dashboard Petugas Lapangan
          </h1>
          <p className="text-sm text-slate-600 mt-0.5">
            Kelola antrean tugas, unggah dokumentasi sebelum/sesudah, dan perbarui status
            penanganan.
          </p>
        </div>

        <div className="inline-flex flex-wrap items-center gap-1 p-1 bg-slate-200/70 rounded-lg self-start sm:self-auto">
          {(
            [
              { id: "baru", label: `Tugas Baru (${newTasks.length})`, icon: ClipboardList },
              {
                id: "dikerjakan",
                label: `Dikerjakan (${inProgressTasks.length})`,
                icon: Wrench,
              },
              {
                id: "selesai",
                label: `Selesai (${completedTasks.length})`,
                icon: CheckCircle2,
              },
              { id: "peta", label: "Peta Tugas", icon: MapIcon },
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

      {activeTab === "peta" ? (
        <LeafletMap
          reports={allFieldMapTasks}
          mode="all"
          heightClass="h-[540px]"
          onSelectReport={setSelectedReport}
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {(activeTab === "baru"
            ? newTasks
            : activeTab === "dikerjakan"
            ? inProgressTasks
            : completedTasks
          ).length === 0 ? (
            <div className="md:col-span-2 p-10 rounded-xl bg-white border border-slate-200 text-center text-sm text-slate-500">
              Tidak ada daftar tugas pada kategori ini saat ini.
            </div>
          ) : (
            (activeTab === "baru"
              ? newTasks
              : activeTab === "dikerjakan"
              ? inProgressTasks
              : completedTasks
            ).map(renderTaskCard)
          )}
        </div>
      )}

      {/* Action Modal for Start / Complete with Before-After Photo & Field Notes */}
      {actionTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4">
          <form
            onSubmit={handleSubmitAction}
            className="bg-white rounded-2xl border border-slate-200 max-w-md w-full p-6 space-y-4 shadow-xl"
          >
            <div>
              <p className="text-xs font-mono text-slate-500">
                {actionTarget.report.ticketNumber}
              </p>
              <h3 className="text-lg font-bold text-slate-900 mt-0.5">
                {actionTarget.mode === "start"
                  ? "Mulai Penanganan Lapangan"
                  : "Selesaikan Tugas Penanganan"}
              </h3>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Catatan Tindakan Petugas
              </label>
              <textarea
                rows={3}
                value={actionNote}
                onChange={(e) => setActionNote(e.target.value)}
                placeholder={
                  actionTarget.mode === "start"
                    ? "Contoh: Tim tiba di lokasi, mulai pembersihan saluran dengan 3 personel."
                    : "Contoh: Tumpukan sampah telah diangkut seluruhnya dan saluran lancar."
                }
                required
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200"
              />
            </div>

            <div className="space-y-2">
              <label className="block text-xs font-medium text-slate-700">
                Foto Bukti{" "}
                {actionTarget.mode === "start"
                  ? "Sebelum Penanganan"
                  : "Sesudah Penanganan"}
              </label>
              <label className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg border border-slate-300 bg-slate-50 hover:bg-slate-100 text-xs font-medium text-slate-700 cursor-pointer">
                <Camera className="w-4 h-4" />
                Unggah Foto Bukti
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleUploadActionPhoto}
                  className="hidden"
                />
              </label>
              {actionImageName && (
                <p className="text-xs text-slate-500 truncate">{actionImageName}</p>
              )}
              {actionImageUrl && (
                <img
                  src={actionImageUrl}
                  alt="Pratinjau bukti penanganan"
                  className="w-full h-36 object-cover rounded-lg border border-slate-200"
                />
              )}
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setActionTarget(null)}
                className="px-4 py-2 rounded-lg border border-slate-200 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                Batal
              </button>
              <button
                type="submit"
                className={`px-4 py-2 rounded-lg text-xs font-semibold text-white cursor-pointer ${
                  actionTarget.mode === "start"
                    ? "bg-amber-600 hover:bg-amber-700"
                    : "bg-emerald-600 hover:bg-emerald-700"
                }`}
              >
                {actionTarget.mode === "start"
                  ? "Konfirmasi Mulai"
                  : "Tandai Selesai"}
              </button>
            </div>
          </form>
        </div>
      )}

      <ReportDetailModal
        report={selectedReport}
        onClose={() => setSelectedReport(null)}
      />
    </div>
  );
}
