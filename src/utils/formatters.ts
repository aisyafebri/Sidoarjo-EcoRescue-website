import {
  FloodAlertLevel,
  Report,
  ReportStatus,
  RoadCondition,
  UrgencyLevel,
  UserRole,
  WasteType,
} from "../types";

export const STATUS_LABELS: Record<ReportStatus, string> = {
  menunggu_verifikasi: "Menunggu Verifikasi",
  terverifikasi: "Terverifikasi",
  menunggu_petugas: "Menunggu Petugas",
  sedang_ditangani: "Sedang Ditangani",
  selesai: "Selesai",
  ditolak: "Ditolak",
};

export const URGENCY_LABELS: Record<UrgencyLevel, string> = {
  rendah: "Rendah",
  sedang: "Sedang",
  tinggi: "Tinggi",
  darurat: "Darurat",
};

export const WASTE_TYPE_LABELS: Record<WasteType, string> = {
  rumah_tangga: "Sampah Rumah Tangga",
  plastik: "Sampah Plastik",
  organik: "Sampah Organik",
  industri: "Sampah Industri",
  liar: "Sampah Liar",
  sungai: "Sampah di Sungai",
  lainnya: "Lainnya",
};

export const ROAD_CONDITION_LABELS: Record<RoadCondition, string> = {
  normal: "Normal",
  tergenang_ringan: "Tergenang Ringan",
  tergenang_sedang: "Tergenang Sedang",
  tergenang_berat: "Tergenang Berat",
};

export const ROLE_LABELS: Record<UserRole, string> = {
  masyarakat: "Masyarakat",
  petugas: "Petugas Lapangan",
  admin: "Administrator",
};

export const DATA_SOURCE_LABELS: Record<string, string> = {
  simulasi: "Data Simulasi",
  laporan_warga: "Laporan Masyarakat",
  otoritas_daerah: "Pembaruan Admin Daerah",
};

export function formatIndonesianDate(isoString: string, includeTime = true): string {
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return "-";
  const options: Intl.DateTimeFormatOptions = {
    day: "2-digit",
    month: "short",
    year: "numeric",
    ...(includeTime ? { hour: "2-digit", minute: "2-digit" } : {}),
  };
  return new Intl.DateTimeFormat("id-ID", options).format(date);
}

export function getStatusColorClass(status: ReportStatus): string {
  switch (status) {
    case "selesai":
      return "text-emerald-700 bg-emerald-50 border-emerald-200";
    case "sedang_ditangani":
      return "text-amber-700 bg-amber-50 border-amber-200";
    case "terverifikasi":
    case "menunggu_petugas":
      return "text-sky-700 bg-sky-50 border-sky-200";
    case "ditolak":
      return "text-slate-600 bg-slate-100 border-slate-200";
    case "menunggu_verifikasi":
    default:
      return "text-rose-700 bg-rose-50 border-rose-200";
  }
}

export function getUrgencyColorClass(urgency: UrgencyLevel): string {
  switch (urgency) {
    case "darurat":
      return "text-rose-700 bg-rose-50 border-rose-200";
    case "tinggi":
      return "text-orange-700 bg-orange-50 border-orange-200";
    case "sedang":
      return "text-amber-700 bg-amber-50 border-amber-200";
    case "rendah":
    default:
      return "text-slate-600 bg-slate-100 border-slate-200";
  }
}

export function getAlertLevelStyle(level: FloodAlertLevel): {
  bg: string;
  text: string;
  border: string;
  markerHex: string;
} {
  switch (level) {
    case "Darurat":
      return {
        bg: "bg-rose-50",
        text: "text-rose-700",
        border: "border-rose-200",
        markerHex: "#DC2626",
      };
    case "Siaga":
      return {
        bg: "bg-orange-50",
        text: "text-orange-700",
        border: "border-orange-200",
        markerHex: "#EA580C",
      };
    case "Waspada":
      return {
        bg: "bg-amber-50",
        text: "text-amber-700",
        border: "border-amber-200",
        markerHex: "#D97706",
      };
    case "Normal":
    default:
      return {
        bg: "bg-emerald-50",
        text: "text-emerald-700",
        border: "border-emerald-200",
        markerHex: "#16A34A",
      };
  }
}

export function haversineDistanceKm(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
): number {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export function generateTicketNumber(existingCount: number): string {
  const year = new Date().getFullYear();
  const seq = String(1001 + existingCount + Math.floor(Math.random() * 90)).padStart(4, "0");
  return `ECO-${year}-${seq}`;
}

export function exportReportsToCsv(reports: Report[], filename = "laporan-sidoarjo-ecorescue.csv"): void {
  const headers = [
    "Nomor Tiket",
    "Kategori",
    "Judul",
    "Kecamatan",
    "Alamat",
    "Latitude",
    "Longitude",
    "Urgensi",
    "Status",
    "Pelapor",
    "Petugas",
    "Ketinggian Air (cm)",
    "Kondisi Jalan",
    "Jenis Sampah",
    "Sumber Data",
    "Waktu Laporan",
  ];

  const escapeCsv = (val: unknown) => {
    const str = String(val ?? "").replace(/"/g, '""');
    return `"${str}"`;
  };

  const rows = reports.map((r) => [
    r.ticketNumber,
    r.category === "sampah" ? "Sampah" : "Banjir",
    r.title,
    r.districtName,
    r.address,
    r.latitude,
    r.longitude,
    URGENCY_LABELS[r.urgency],
    STATUS_LABELS[r.status],
    r.reporterName,
    r.assignedOfficerName || "-",
    r.waterLevelCm ?? "-",
    r.roadCondition ? ROAD_CONDITION_LABELS[r.roadCondition] : "-",
    r.wasteType ? WASTE_TYPE_LABELS[r.wasteType] : "-",
    r.isSimulated ? "DATA SIMULASI" : "LAPORAN APLIKASI",
    formatIndonesianDate(r.createdAt),
  ]);

  const csvContent =
    "\uFEFF" +
    [headers.map(escapeCsv).join(","), ...rows.map((row) => row.map(escapeCsv).join(","))].join(
      "\n"
    );

  const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.setAttribute("download", filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export async function readAndResizeImageAsDataUrl(
  file: File,
  maxWidth = 960
): Promise<{ dataUrl: string; mimeType: string }> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Gagal membaca berkas gambar."));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error("Format gambar tidak valid."));
      img.onload = () => {
        const scale = Math.min(1, maxWidth / img.width);
        const canvas = document.createElement("canvas");
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          resolve({ dataUrl: String(reader.result), mimeType: file.type || "image/jpeg" });
          return;
        }
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        const dataUrl = canvas.toDataURL("image/jpeg", 0.82);
        resolve({ dataUrl, mimeType: "image/jpeg" });
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}
