import "dotenv/config";
import express from "express";
import path from "path";
import { fileURLToPath } from "url";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI, Type } from "@google/genai";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const MODEL_NAME = "gemini-4-hydrogen";

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === "MY_GEMINI_API_KEY") {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        "User-Agent": "aistudio-build",
      },
    },
  });
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: "12mb" }));

  // Health endpoint
  app.get("/api/health", (_req, res) => {
    const hasKey = Boolean(
      process.env.GEMINI_API_KEY?.trim() &&
        process.env.GEMINI_API_KEY?.trim() !== "MY_GEMINI_API_KEY"
    );
    res.json({
      status: "ok",
      service: "Sidoarjo EcoRescue API",
      geminiConfigured: hasKey,
      timestamp: new Date().toISOString(),
    });
  });

  // A. AI Waste Classification (Multimodal Image + Text)
  app.post("/api/ai/classify-waste", async (req, res) => {
    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        error: "GEMINI_API_KEY belum dikonfigurasi di server.",
        code: "GEMINI_UNAVAILABLE",
      });
      return;
    }

    try {
      const { imageBase64, mimeType, title, description } = req.body as {
        imageBase64?: string;
        mimeType?: string;
        title?: string;
        description?: string;
      };

      if (!imageBase64 && !description && !title) {
        res.status(400).json({
          error: "Harap unggah foto atau isi deskripsi laporan terlebih dahulu.",
        });
        return;
      }

      const promptText = `Anda adalah asisten klasifikasi sampah kota cerdas untuk Kabupaten Sidoarjo, Indonesia.
Analisis gambar (jika ada) dan informasi teks berikut:
Judul: ${title || "-"}
Deskripsi: ${description || "-"}

Klasifikasikan ke dalam salah satu kategori utama:
- "plastik" (botol plastik, kantong kresek, kemasan plastik)
- "organik" (sisa makanan, daun, ranting, limbah pasar basah)
- "kertas" (kardus, kertas bekas, kemasan karton)
- "logam" (kaleng, besi, seng, limbah logam)
- "sampah_campuran" (tumpukan campuran rumah tangga/liar)

Serta petakan ke jenis sampah laporan Sidoarjo EcoRescue:
"rumah_tangga" | "plastik" | "organik" | "industri" | "liar" | "sungai" | "lainnya"

Berikan tingkat keyakinan (0-100), ringkasan singkat dalam bahasa Indonesia, dan rekomendasi urgensi ("rendah" | "sedang" | "tinggi" | "darurat").`;

      const parts: Array<
        { inlineData: { mimeType: string; data: string } } | { text: string }
      > = [];

      if (imageBase64) {
        const cleanBase64 = imageBase64.includes(",")
          ? imageBase64.split(",")[1]
          : imageBase64;
        parts.push({
          inlineData: {
            mimeType: mimeType || "image/jpeg",
            data: cleanBase64,
          },
        });
      }
      parts.push({ text: promptText });

      const response = await ai.models.generateContent({
        model: MODEL_NAME,
        contents: { parts },
        config: {
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              detectedClass: {
                type: Type.STRING,
                description:
                  "Salah satu dari: Plastik, Organik, Kertas, Logam, Sampah Campuran",
              },
              mappedWasteType: {
                type: Type.STRING,
                description:
                  "Salah satu dari: rumah_tangga, plastik, organik, industri, liar, sungai, lainnya",
              },
              confidence: {
                type: Type.INTEGER,
                description: "Persentase keyakinan antara 50 sampai 99",
              },
              suggestedUrgency: {
                type: Type.STRING,
                description: "Salah satu dari: rendah, sedang, tinggi, darurat",
              },
              reasoning: {
                type: Type.STRING,
                description: "Penjelasan singkat berbahasa Indonesia maksimal 2 kalimat",
              },
            },
            required: [
              "detectedClass",
              "mappedWasteType",
              "confidence",
              "suggestedUrgency",
              "reasoning",
            ],
          },
        },
      });

      const parsed = JSON.parse((response.text ?? "{}").trim());
      res.json({
        ...parsed,
        source: "gemini",
        model: MODEL_NAME,
        analyzedAt: new Date().toISOString(),
      });
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Gagal memanggil layanan Gemini AI.";
      res.status(502).json({
        error: message,
        code: "GEMINI_UPSTREAM_ERROR",
      });
    }
  });

  // B. AI Report Assistant (Summarize, Categorize, Priority, Duplicate Detection)
  app.post("/api/ai/report-assistant", async (req, res) => {
    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        error: "GEMINI_API_KEY belum dikonfigurasi di server.",
        code: "GEMINI_UNAVAILABLE",
      });
      return;
    }

    try {
      const { title, description, category, district, latitude, longitude, existingReports } =
        req.body as {
          title: string;
          description: string;
          category: string;
          district: string;
          latitude?: number;
          longitude?: number;
          existingReports?: Array<{
            ticketNumber: string;
            title: string;
            description: string;
            category: string;
            district: string;
            latitude: number;
            longitude: number;
            status: string;
          }>;
        };

      const candidateContext = (existingReports || [])
        .slice(0, 15)
        .map(
          (r) =>
            `- [${r.ticketNumber}] (${r.category}, ${r.district}, status: ${r.status}, lat:${r.latitude.toFixed(4)}, lng:${r.longitude.toFixed(4)}) ${r.title}: ${r.description}`
        )
        .join("\n");

      const prompt = `Anda adalah Asisten Cerdas Pelaporan Lingkungan Sidoarjo EcoRescue.
Analisis laporan baru berikut dan bandingkan dengan daftar laporan aktif untuk mendeteksi potensi duplikat.

LAPORAN BARU:
Kategori: ${category}
Kecamatan: ${district}
Koordinat: ${latitude ?? "-"}, ${longitude ?? "-"}
Judul: ${title}
Deskripsi: ${description}

LAPORAN AKTIF TERBARU:
${candidateContext || "Belum ada laporan aktif."}

Tugas Anda (dalam Bahasa Indonesia):
1. Buat ringkasan padat (1-2 kalimat) untuk petugas lapangan.
2. Rekomendasikan prioritas ("rendah", "sedang", "tinggi", "darurat") dan jelaskan alasannya.
3. Berikan kelompok masalah spesifik (misal: "Drainase Tersumbat Sampah", "Tumpukan Liar Tepi Jalan", "Genangan Permukiman", "Luapan Saluran Sungai").
4. Identifikasi maksimal 2 tiket yang berpotensi duplikat jika lokasi/kecamatan dan keluhan mirip.`;

      const response = await ai.models.generateContent({
        model: MODEL_NAME,
        contents: prompt,
        config: {
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              summary: { type: Type.STRING },
              clusterLabel: { type: Type.STRING },
              recommendedPriority: { type: Type.STRING },
              priorityReason: { type: Type.STRING },
              duplicateCandidates: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    ticketNumber: { type: Type.STRING },
                    reason: { type: Type.STRING },
                    similarityScore: { type: Type.INTEGER },
                  },
                },
              },
            },
            required: [
              "summary",
              "clusterLabel",
              "recommendedPriority",
              "priorityReason",
              "duplicateCandidates",
            ],
          },
        },
      });

      const parsed = JSON.parse((response.text ?? "{}").trim());
      res.json({
        ...parsed,
        source: "gemini",
        model: MODEL_NAME,
        analyzedAt: new Date().toISOString(),
      });
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Gagal memanggil Asisten Laporan Gemini.";
      res.status(502).json({
        error: message,
        code: "GEMINI_UPSTREAM_ERROR",
      });
    }
  });

  // C. AI Flood Risk Assistant
  app.post("/api/ai/flood-risk", async (req, res) => {
    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        error: "GEMINI_API_KEY belum dikonfigurasi di server.",
        code: "GEMINI_UNAVAILABLE",
      });
      return;
    }

    try {
      const {
        district,
        waterLevelCm,
        roadCondition,
        roadAccess,
        recentFloodCount,
        nearbyWasteBlockedCount,
      } = req.body as {
        district: string;
        waterLevelCm: number;
        roadCondition: string;
        roadAccess: string;
        recentFloodCount: number;
        nearbyWasteBlockedCount: number;
      };

      const prompt = `Anda adalah Asisten Evaluasi Risiko Genangan Sidoarjo EcoRescue.
PENTING: Jangan mengklaim ini sebagai prediksi cuaca/banjir resmi BMKG atau pembacaan sensor otomatis. Jelaskan keterbatasan analisis secara jujur.

Data input (gabungan laporan warga & simulasi sistem):
- Kecamatan: ${district}
- Ketinggian air terlapor: ${waterLevelCm} cm
- Kondisi jalan: ${roadCondition}
- Akses jalan: ${roadAccess}
- Frekuensi laporan banjir di kecamatan ini: ${recentFloodCount} laporan aktif
- Laporan sampah saluran/sungai di sekitar kecamatan: ${nearbyWasteBlockedCount} titik

Berikan rekomendasi tingkat kewaspadaan ("Normal", "Waspada", "Siaga", atau "Darurat"), analisis ringkas, 3 langkah keselamatan praktis bagi warga, dan catatan keterbatasan analisis.`;

      const response = await ai.models.generateContent({
        model: MODEL_NAME,
        contents: prompt,
        config: {
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              alertLevel: { type: Type.STRING },
              assessment: { type: Type.STRING },
              safetyActions: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
              },
              limitations: { type: Type.STRING },
            },
            required: ["alertLevel", "assessment", "safetyActions", "limitations"],
          },
        },
      });

      const parsed = JSON.parse((response.text ?? "{}").trim());
      res.json({
        ...parsed,
        source: "gemini",
        model: MODEL_NAME,
        analyzedAt: new Date().toISOString(),
      });
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Gagal memanggil Asisten Risiko Banjir Gemini.";
      res.status(502).json({
        error: message,
        code: "GEMINI_UPSTREAM_ERROR",
      });
    }
  });

  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, "dist");
    app.use(express.static(distPath));
    app.get("/{*path}", (_req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Sidoarjo EcoRescue server running at http://localhost:${PORT}`);
  });
}

startServer();
