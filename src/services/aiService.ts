import {
  FloodAlertLevel,
  FloodRiskAssistantResult,
  Report,
  ReportAssistantResult,
  RoadCondition,
  UrgencyLevel,
  WasteClassificationResult,
  WasteType,
} from "../types";
import { haversineDistanceKm } from "../utils/formatters";

// Deterministic rule-based fallback for Waste Classification
function localWasteFallback(
  title: string,
  description: string,
  fileName: string | undefined,
  reason: string
): WasteClassificationResult {
  const combined = `${title} ${description} ${fileName || ""}`.toLowerCase();
  let detectedClass = "Sampah Campuran";
  let mappedWasteType: WasteType = "rumah_tangga";
  let suggestedUrgency: UrgencyLevel = "sedang";
  let confidence = 72;

  if (/plastik|botol|kresek|kemasan|styrofoam/.test(combined)) {
    detectedClass = "Plastik";
    mappedWasteType = "plastik";
    confidence = 81;
  } else if (/daun|sayur|buah|organik|makanan|pasar|ranting/.test(combined)) {
    detectedClass = "Organik";
    mappedWasteType = "organik";
    confidence = 79;
  } else if (/kardus|kertas|koran|karton/.test(combined)) {
    detectedClass = "Kertas";
    mappedWasteType = "rumah_tangga";
    confidence = 76;
  } else if (/kaleng|besi|seng|logam|bengkel/.test(combined)) {
    detectedClass = "Logam";
    mappedWasteType = "industri";
    confidence = 75;
  }

  if (/sungai|kali|avour|selokan|drainase|saluran/.test(combined)) {
    mappedWasteType = "sungai";
    suggestedUrgency = "tinggi";
  } else if (/liar|lahan kosong|bahu jalan|ilegal/.test(combined)) {
    mappedWasteType = "liar";
  }

  if (/menumpuk|bau|menyumbat|meluber|besar/.test(combined)) {
    suggestedUrgency = "tinggi";
  }

  return {
    detectedClass,
    mappedWasteType,
    confidence,
    suggestedUrgency,
    reasoning: `Klasifikasi aturan lokal mendeteksi indikasi dominan ${detectedClass.toLowerCase()} berdasarkan kata kunci deskripsi dan konteks laporan.`,
    source: "fallback",
    fallbackReason: reason,
    analyzedAt: new Date().toISOString(),
  };
}

// Deterministic rule-based fallback for Report Assistant
function localReportAssistantFallback(
  payload: {
    title: string;
    description: string;
    category: string;
    district: string;
    latitude: number;
    longitude: number;
    existingReports: Report[];
  },
  reason: string
): ReportAssistantResult {
  const text = `${payload.title} ${payload.description}`.toLowerCase();
  let recommendedPriority: UrgencyLevel = "sedang";
  let priorityReason = "Laporan memerlukan peninjauan dan penjadwalan standar petugas wilayah.";

  if (/darurat|45|50|60|lumpuh|rumah terendam|arus deras|membahayakan/.test(text)) {
    recommendedPriority = "darurat";
    priorityReason = "Terdeteksi kata kunci dampak signifikan pada akses jalan atau permukiman.";
  } else if (/menyumbat|sungai|bau|meluap|tinggi|pasar|macet/.test(text)) {
    recommendedPriority = "tinggi";
    priorityReason = "Berpotensi mengganggu drainase, kesehatan lingkungan, atau lalu lintas utama.";
  }

  const clusterLabel =
    payload.category === "banjir"
      ? /sungai|kali|rob/.test(text)
        ? "Luapan Saluran / Pesisir"
        : "Genangan Drainase & Jalan"
      : /sungai|saluran|selokan/.test(text)
        ? "Sampah Penyumbat Drainase"
        : "Tumpukan Sampah Permukiman / Liar";

  const duplicateCandidates = payload.existingReports
    .filter((r) => r.status !== "selesai" && r.status !== "ditolak" && r.category === payload.category)
    .map((r) => {
      const distKm = haversineDistanceKm(
        payload.latitude,
        payload.longitude,
        r.latitude,
        r.longitude
      );
      const sameDistrict = r.districtName === payload.district;
      const score = Math.max(
        0,
        Math.min(95, Math.round((sameDistrict ? 45 : 15) + Math.max(0, 50 - distKm * 25)))
      );
      return {
        ticketNumber: r.ticketNumber,
        reason: `Lokasi berjarak ~${distKm.toFixed(2)} km di ${r.districtName} dengan kategori serupa.`,
        similarityScore: score,
      };
    })
    .filter((c) => c.similarityScore >= 55)
    .sort((a, b) => b.similarityScore - a.similarityScore)
    .slice(0, 2);

  const summary = payload.description
    ? `${payload.title.trim()}. ${payload.description.trim().slice(0, 140)}${
        payload.description.length > 140 ? "..." : ""
      }`
    : payload.title;

  return {
    summary,
    clusterLabel,
    recommendedPriority,
    priorityReason,
    duplicateCandidates,
    source: "fallback",
    fallbackReason: reason,
    analyzedAt: new Date().toISOString(),
  };
}

// Deterministic rule-based fallback for Flood Risk Assistant
function localFloodRiskFallback(
  payload: {
    district: string;
    waterLevelCm: number;
    roadCondition: RoadCondition;
    roadAccess: string;
    recentFloodCount: number;
    nearbyWasteBlockedCount: number;
  },
  reason: string
): FloodRiskAssistantResult {
  let alertLevel: FloodAlertLevel = "Normal";
  if (payload.waterLevelCm >= 40 || payload.roadCondition === "tergenang_berat") {
    alertLevel = "Darurat";
  } else if (
    payload.waterLevelCm >= 25 ||
    payload.roadCondition === "tergenang_sedang" ||
    payload.recentFloodCount >= 3
  ) {
    alertLevel = "Siaga";
  } else if (
    payload.waterLevelCm >= 10 ||
    payload.roadCondition === "tergenang_ringan" ||
    payload.nearbyWasteBlockedCount >= 1
  ) {
    alertLevel = "Waspada";
  }

  return {
    alertLevel,
    assessment: `Berdasarkan analisis aturan lokal pada ${payload.district}, ketinggian air terlapor ${payload.waterLevelCm} cm dengan ${payload.recentFloodCount} laporan genangan aktif dan ${payload.nearbyWasteBlockedCount} titik sumbatan sampah di sekitar wilayah ini mengindikasikan status ${alertLevel}.`,
    safetyActions: [
      "Pantau tinggi genangan di saluran terdekat dan hindari melintasi arus air deras.",
      "Gunakan jalur alternatif bila akses kendaraan roda dua dilaporkan terhambat.",
      "Laporkan penyumbatan sampah pada mulut gorong-gorong agar segera ditangani petugas.",
    ],
    limitations:
      "Analisis ini dihitung dari laporan masyarakat dan data simulasi aplikasi, bukan pembacaan sensor telemetri otomatis maupun prakiraan resmi BMKG.",
    source: "fallback",
    fallbackReason: reason,
    analyzedAt: new Date().toISOString(),
  };
}

export const aiService = {
  async classifyWaste(params: {
    imageBase64?: string;
    mimeType?: string;
    fileName?: string;
    title: string;
    description: string;
  }): Promise<WasteClassificationResult> {
    try {
      const response = await fetch("/api/ai/classify-waste", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          imageBase64: params.imageBase64,
          mimeType: params.mimeType,
          title: params.title,
          description: params.description,
        }),
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || `Server merespons status ${response.status}`);
      }
      return data as WasteClassificationResult;
    } catch (err) {
      const reason =
        err instanceof Error ? err.message : "Layanan Gemini AI tidak terjangkau.";
      return localWasteFallback(params.title, params.description, params.fileName, reason);
    }
  },

  async runReportAssistant(params: {
    title: string;
    description: string;
    category: string;
    district: string;
    latitude: number;
    longitude: number;
    existingReports: Report[];
  }): Promise<ReportAssistantResult> {
    try {
      const response = await fetch("/api/ai/report-assistant", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: params.title,
          description: params.description,
          category: params.category,
          district: params.district,
          latitude: params.latitude,
          longitude: params.longitude,
          existingReports: params.existingReports.map((r) => ({
            ticketNumber: r.ticketNumber,
            title: r.title,
            description: r.description,
            category: r.category,
            district: r.districtName,
            latitude: r.latitude,
            longitude: r.longitude,
            status: r.status,
          })),
        }),
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || `Server merespons status ${response.status}`);
      }
      return data as ReportAssistantResult;
    } catch (err) {
      const reason =
        err instanceof Error ? err.message : "Layanan Gemini AI tidak terjangkau.";
      return localReportAssistantFallback(params, reason);
    }
  },

  async evaluateFloodRisk(params: {
    district: string;
    waterLevelCm: number;
    roadCondition: RoadCondition;
    roadAccess: string;
    recentFloodCount: number;
    nearbyWasteBlockedCount: number;
  }): Promise<FloodRiskAssistantResult> {
    try {
      const response = await fetch("/api/ai/flood-risk", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(params),
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || `Server merespons status ${response.status}`);
      }
      return data as FloodRiskAssistantResult;
    } catch (err) {
      const reason =
        err instanceof Error ? err.message : "Layanan Gemini AI tidak terjangkau.";
      return localFloodRiskFallback(params, reason);
    }
  },
};
