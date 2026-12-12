import {
  AlertCircle,
  CheckCircle2,
  LocateFixed,
  Send,
  Sparkles,
  Upload,
} from "lucide-react";
import React, { useState } from "react";
import { useApp } from "../context/AppContext";
import { DISTRICTS, WASTE_CATEGORIES } from "../data/sidoarjoSeed";
import { aiService } from "../services/aiService";
import {
  Report,
  ReportAssistantResult,
  ReportCategory,
  RoadCondition,
  UrgencyLevel,
  WasteClassificationResult,
  WasteType,
} from "../types";
import {
  readAndResizeImageAsDataUrl,
  URGENCY_LABELS,
  WASTE_TYPE_LABELS,
} from "../utils/formatters";
import { LeafletMap } from "./LeafletMap";

interface UnifiedReportFormProps {
  lockedCategory?: ReportCategory;
  onSuccess?: (report: Report) => void;
}

export function UnifiedReportForm({
  lockedCategory,
  onSuccess,
}: UnifiedReportFormProps) {
  const { createReport, reports, currentUser, showToast } = useApp();

  const defaultDistrict =
    DISTRICTS.find((d) => d.id === currentUser?.districtId) || DISTRICTS[0];

  const [category, setCategory] = useState<ReportCategory>(lockedCategory || "sampah");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [districtId, setDistrictId] = useState(defaultDistrict.id);
  const [address, setAddress] = useState("");
  const [latitude, setLatitude] = useState<number>(defaultDistrict.latitude);
  const [longitude, setLongitude] = useState<number>(defaultDistrict.longitude);
  const [urgency, setUrgency] = useState<UrgencyLevel>("sedang");

  // Waste fields
  const [wasteType, setWasteType] = useState<WasteType>("rumah_tangga");

  // Flood fields
  const [waterLevelCm, setWaterLevelCm] = useState<number>(20);
  const [roadCondition, setRoadCondition] =
    useState<RoadCondition>("tergenang_ringan");
  const [roadAccess, setRoadAccess] = useState(
    "Masih dapat dilalui kendaraan bermotor dengan hati-hati"
  );

  // Image & AI states
  const [imageDataUrl, setImageDataUrl] = useState<string | undefined>(undefined);
  const [imageMimeType, setImageMimeType] = useState<string>("image/jpeg");
  const [imageFileName, setImageFileName] = useState<string>("");
  const [aiWasteResult, setAiWasteResult] =
    useState<WasteClassificationResult | null>(null);
  const [aiWasteLoading, setAiWasteLoading] = useState(false);

  const [aiReportResult, setAiReportResult] =
    useState<ReportAssistantResult | null>(null);
  const [aiReportLoading, setAiReportLoading] = useState(false);

  const [geoLoading, setGeoLoading] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [submittedTicket, setSubmittedTicket] = useState<string | null>(null);

  const handleDistrictChange = (newDistId: string) => {
    setDistrictId(newDistId);
    const d = DISTRICTS.find((item) => item.id === newDistId);
    if (d) {
      setLatitude(d.latitude);
      setLongitude(d.longitude);
    }
  };

  const handleUseCurrentLocation = () => {
    if (!navigator.geolocation) {
      showToast("Browser Anda tidak mendukung Geolocation API.", "error");
      return;
    }
    setGeoLoading(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setGeoLoading(false);
        setLatitude(Number(pos.coords.latitude.toFixed(6)));
        setLongitude(Number(pos.coords.longitude.toFixed(6)));
        showToast("Koordinat lokasi Anda berhasil diambil.", "success");
      },
      (err) => {
        setGeoLoading(false);
        showToast(
          err.code === err.PERMISSION_DENIED
            ? "Izin lokasi ditolak. Anda tetap dapat memilih titik pada peta."
            : "Gagal mengambil lokasi perangkat.",
          "error"
        );
      },
      { enableHighAccuracy: true, timeout: 8000 }
    );
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const { dataUrl, mimeType } = await readAndResizeImageAsDataUrl(file);
      setImageDataUrl(dataUrl);
      setImageMimeType(mimeType);
      setImageFileName(file.name);
      setAiWasteResult(null);
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : "Gagal memproses foto.",
        "error"
      );
    }
  };

  const handleRunWasteAI = async () => {
    if (!imageDataUrl && !description.trim() && !title.trim()) {
      showToast("Unggah foto atau isi deskripsi terlebih dahulu.", "error");
      return;
    }
    setAiWasteLoading(true);
    const result = await aiService.classifyWaste({
      imageBase64: imageDataUrl,
      mimeType: imageMimeType,
      fileName: imageFileName,
      title,
      description,
    });
    setAiWasteLoading(false);
    setAiWasteResult(result);
    setWasteType(result.mappedWasteType);
    setUrgency(result.suggestedUrgency);
    showToast(
      result.source === "gemini"
        ? "Klasifikasi Gemini AI selesai."
        : "Klasifikasi menggunakan mode fallback aturan lokal.",
      "info"
    );
  };

  const handleRunReportAssistant = async () => {
    if (!title.trim() || !description.trim()) {
      showToast("Isi judul dan deskripsi laporan untuk analisis AI.", "error");
      return;
    }
    const districtName =
      DISTRICTS.find((d) => d.id === districtId)?.name || "Kecamatan Sidoarjo";
    setAiReportLoading(true);
    const result = await aiService.runReportAssistant({
      title,
      description,
      category,
      district: districtName,
      latitude,
      longitude,
      existingReports: reports,
    });
    setAiReportLoading(false);
    setAiReportResult(result);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setSubmittedTicket(null);

    if (title.trim().length < 5) {
      setFormError("Judul laporan minimal 5 karakter.");
      return;
    }
    if (description.trim().length < 10) {
      setFormError("Deskripsi kondisi minimal 10 karakter.");
      return;
    }
    if (address.trim().length < 5) {
      setFormError("Alamat atau patokan lokasi kejadian wajib diisi.");
      return;
    }
    if (Number.isNaN(latitude) || Number.isNaN(longitude)) {
      setFormError("Koordinat latitude dan longitude harus valid.");
      return;
    }

    const res = createReport({
      category,
      title,
      description,
      districtId,
      address,
      latitude,
      longitude,
      urgency,
      imageUrl: imageDataUrl,
      wasteType: category === "sampah" ? wasteType : undefined,
      aiClassification: category === "sampah" ? aiWasteResult || undefined : undefined,
      waterLevelCm: category === "banjir" ? waterLevelCm : undefined,
      roadCondition: category === "banjir" ? roadCondition : undefined,
      roadAccess: category === "banjir" ? roadAccess : undefined,
    });

    if (!res.ok || !res.report) {
      setFormError(res.error || "Gagal menyimpan laporan.");
      return;
    }

    setSubmittedTicket(res.report.ticketNumber);
    setTitle("");
    setDescription("");
    setAddress("");
    setImageDataUrl(undefined);
    setImageFileName("");
    setAiWasteResult(null);
    setAiReportResult(null);
    onSuccess?.(res.report);
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {submittedTicket && (
        <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 flex items-start gap-3">
          <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
          <div className="text-xs text-emerald-900 space-y-1">
            <p className="font-bold text-sm">Laporan Berhasil Dikirim</p>
            <p>
              Nomor tiket Anda:{" "}
              <span className="font-mono font-bold text-emerald-800">
                {submittedTicket}
              </span>
              . Simpan nomor ini untuk melacak status penanganan.
            </p>
          </div>
        </div>
      )}

      {formError && (
        <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-700 flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          {formError}
        </div>
      )}

      {/* Category Switcher (unless locked) */}
      {!lockedCategory && (
        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-2">
            Kategori Laporan
          </label>
          <div className="grid grid-cols-2 gap-3 max-w-md">
            <button
              type="button"
              onClick={() => setCategory("sampah")}
              className={`py-2.5 px-4 rounded-lg border text-xs font-semibold transition-colors cursor-pointer ${
                category === "sampah"
                  ? "bg-emerald-600 text-white border-emerald-600"
                  : "bg-white text-slate-700 border-slate-200 hover:bg-slate-50"
              }`}
            >
              Laporan Sampah
            </button>
            <button
              type="button"
              onClick={() => setCategory("banjir")}
              className={`py-2.5 px-4 rounded-lg border text-xs font-semibold transition-colors cursor-pointer ${
                category === "banjir"
                  ? "bg-sky-600 text-white border-sky-600"
                  : "bg-white text-slate-700 border-slate-200 hover:bg-slate-50"
              }`}
            >
              Laporan Banjir / Genangan
            </button>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Inputs */}
        <div className="lg:col-span-7 space-y-4">
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Judul {category === "sampah" ? "Laporan Sampah" : "Kejadian Banjir"}
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={
                category === "sampah"
                  ? "Contoh: Tumpukan sampah plastik di tepi saluran Sidokare"
                  : "Contoh: Genangan setinggi 35 cm di Jl. Raya Waru"
              }
              required
              className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-200 bg-white focus:outline-none focus:ring-2 focus:ring-emerald-600"
            />
          </div>

          {category === "sampah" ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Jenis Sampah (Dapat diubah manual)
                </label>
                <select
                  value={wasteType}
                  onChange={(e) => setWasteType(e.target.value as WasteType)}
                  className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-200 bg-white"
                >
                  {WASTE_CATEGORIES.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.label}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Tingkat Urgensi
                </label>
                <select
                  value={urgency}
                  onChange={(e) => setUrgency(e.target.value as UrgencyLevel)}
                  className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-200 bg-white"
                >
                  <option value="rendah">Rendah</option>
                  <option value="sedang">Sedang</option>
                  <option value="tinggi">Tinggi</option>
                  <option value="darurat">Darurat</option>
                </select>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Ketinggian Air (cm)
                </label>
                <input
                  type="number"
                  min={0}
                  max={300}
                  value={waterLevelCm}
                  onChange={(e) => setWaterLevelCm(Number(e.target.value))}
                  className="w-full px-3 py-2.5 text-sm font-mono tabular-nums rounded-lg border border-slate-200 bg-white"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Kondisi Jalan
                </label>
                <select
                  value={roadCondition}
                  onChange={(e) => setRoadCondition(e.target.value as RoadCondition)}
                  className="w-full px-3 py-2.5 text-sm rounded-lg border border-slate-200 bg-white"
                >
                  <option value="normal">Normal</option>
                  <option value="tergenang_ringan">Tergenang Ringan</option>
                  <option value="tergenang_sedang">Tergenang Sedang</option>
                  <option value="tergenang_berat">Tergenang Berat</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Tingkat Urgensi
                </label>
                <select
                  value={urgency}
                  onChange={(e) => setUrgency(e.target.value as UrgencyLevel)}
                  className="w-full px-3 py-2.5 text-sm rounded-lg border border-slate-200 bg-white"
                >
                  <option value="rendah">Rendah</option>
                  <option value="sedang">Sedang</option>
                  <option value="tinggi">Tinggi</option>
                  <option value="darurat">Darurat</option>
                </select>
              </div>
            </div>
          )}

          {category === "banjir" && (
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Kondisi Akses Jalan
              </label>
              <input
                type="text"
                value={roadAccess}
                onChange={(e) => setRoadAccess(e.target.value)}
                placeholder="Contoh: Motor tidak disarankan melintas, gunakan jalur alternatif"
                className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-200 bg-white"
              />
            </div>
          )}

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Deskripsi Kondisi Lapangan
            </label>
            <textarea
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Jelaskan kondisi detail, perkiraan luas terdampak, atau hambatan di lokasi..."
              required
              className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-200 bg-white focus:outline-none focus:ring-2 focus:ring-emerald-600"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Kecamatan
              </label>
              <select
                value={districtId}
                onChange={(e) => handleDistrictChange(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-200 bg-white"
              >
                {DISTRICTS.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Lokasi / Alamat Kejadian
              </label>
              <input
                type="text"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder="Nama jalan, desa/kelurahan, atau patokan"
                required
                className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-200 bg-white"
              />
            </div>
          </div>

          {/* Photo Upload + AI Waste Classifier */}
          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label className="text-xs font-semibold text-slate-800">
                Unggah Foto Dokumentasi
              </label>
              {category === "sampah" && (
                <button
                  type="button"
                  onClick={handleRunWasteAI}
                  disabled={aiWasteLoading}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-medium cursor-pointer disabled:opacity-60"
                >
                  <Sparkles className="w-3.5 h-3.5 text-emerald-400" />
                  {aiWasteLoading ? "Menganalisis Foto..." : "Klasifikasi Sampah AI"}
                </button>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <label className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-xs font-medium text-slate-700 cursor-pointer">
                <Upload className="w-3.5 h-3.5" />
                Pilih Foto (JPG/PNG)
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleImageUpload}
                  className="hidden"
                />
              </label>
              {imageFileName && (
                <span className="text-xs text-slate-600 truncate max-w-[220px]">
                  {imageFileName}
                </span>
              )}
            </div>

            {imageDataUrl && (
              <img
                src={imageDataUrl}
                alt="Pratinjau foto laporan"
                className="w-full h-44 object-cover rounded-lg border border-slate-200"
              />
            )}

            {aiWasteResult && (
              <div className="p-3 rounded-lg bg-white border border-emerald-200 text-xs space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-bold text-emerald-800">
                    Hasil Klasifikasi: {aiWasteResult.detectedClass} (
                    {aiWasteResult.confidence}% keyakinan)
                  </span>
                  <span className="font-mono text-[10px] text-slate-500">
                    {aiWasteResult.source === "gemini"
                      ? "Gemini AI"
                      : "Fallback Aturan Lokal"}
                  </span>
                </div>
                <p className="text-slate-600">{aiWasteResult.reasoning}</p>
                <p className="text-slate-500">
                  Dipetakan ke:{" "}
                  <strong className="text-slate-800">
                    {WASTE_TYPE_LABELS[aiWasteResult.mappedWasteType]}
                  </strong>{" "}
                  (Anda tetap dapat mengubahnya manual di atas).
                </p>
                {aiWasteResult.fallbackReason && (
                  <p className="text-[11px] text-amber-700">
                    Catatan fallback: {aiWasteResult.fallbackReason}
                  </p>
                )}
              </div>
            )}
          </div>

          {/* AI Report Assistant */}
          <div className="p-4 rounded-xl bg-white border border-slate-200 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="text-xs font-bold text-slate-900">
                  AI Report Assistant (Ringkasan, Prioritas &amp; Cek Duplikat)
                </p>
                <p className="text-[11px] text-slate-500">
                  Membantu merangkum keluhan dan memeriksa kesamaan dengan laporan aktif.
                </p>
              </div>
              <button
                type="button"
                onClick={handleRunReportAssistant}
                disabled={aiReportLoading}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 bg-slate-50 hover:bg-slate-100 text-xs font-semibold text-slate-800 cursor-pointer disabled:opacity-60"
              >
                <Sparkles className="w-3.5 h-3.5 text-sky-600" />
                {aiReportLoading ? "Memeriksa..." : "Analisis Laporan"}
              </button>
            </div>

            {aiReportResult && (
              <div className="p-3 rounded-lg bg-slate-50 border border-slate-200 text-xs space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-slate-900">
                    Kelompok: {aiReportResult.clusterLabel}
                  </span>
                  <span className="font-mono text-[10px] text-slate-500">
                    {aiReportResult.source === "gemini"
                      ? "Gemini AI"
                      : "Fallback Aturan Lokal"}
                  </span>
                </div>
                <p className="text-slate-700">
                  <strong>Ringkasan:</strong> {aiReportResult.summary}
                </p>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-slate-700">
                    <strong>Rekomendasi Prioritas:</strong>{" "}
                    {URGENCY_LABELS[aiReportResult.recommendedPriority]} —{" "}
                    {aiReportResult.priorityReason}
                  </span>
                  <button
                    type="button"
                    onClick={() => setUrgency(aiReportResult.recommendedPriority)}
                    className="px-2.5 py-1 rounded bg-emerald-600 text-white text-[11px] font-medium cursor-pointer"
                  >
                    Terapkan Prioritas
                  </button>
                </div>
                {aiReportResult.duplicateCandidates.length > 0 ? (
                  <div className="p-2.5 rounded bg-amber-50 border border-amber-200 text-amber-900 space-y-1">
                    <p className="font-semibold">Potensi Laporan Serupa / Duplikat:</p>
                    {aiReportResult.duplicateCandidates.map((dup) => (
                      <p key={dup.ticketNumber} className="text-[11px]">
                        • <span className="font-mono font-bold">{dup.ticketNumber}</span> (
                        {dup.similarityScore}%): {dup.reason}
                      </p>
                    ))}
                  </div>
                ) : (
                  <p className="text-[11px] text-emerald-700">
                    Tidak ditemukan indikasi laporan duplikat pada radius terdekat.
                  </p>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Right Column: Coordinates & Interactive Picker Map */}
        <div className="lg:col-span-5 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <label className="text-xs font-semibold text-slate-800">
              Koordinat Lokasi Kejadian
            </label>
            <button
              type="button"
              onClick={handleUseCurrentLocation}
              disabled={geoLoading}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-sky-600 hover:bg-sky-700 text-white text-xs font-medium cursor-pointer disabled:opacity-60"
            >
              <LocateFixed className="w-3.5 h-3.5" />
              {geoLoading ? "Mengambil GPS..." : "Gunakan Lokasi Saya"}
            </button>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] text-slate-500 mb-1">Latitude</label>
              <input
                type="number"
                step="0.000001"
                value={latitude}
                onChange={(e) => setLatitude(Number(e.target.value))}
                className="w-full px-3 py-2 text-xs font-mono tabular-nums rounded-lg border border-slate-200 bg-white"
              />
            </div>
            <div>
              <label className="block text-[11px] text-slate-500 mb-1">Longitude</label>
              <input
                type="number"
                step="0.000001"
                value={longitude}
                onChange={(e) => setLongitude(Number(e.target.value))}
                className="w-full px-3 py-2 text-xs font-mono tabular-nums rounded-lg border border-slate-200 bg-white"
              />
            </div>
          </div>

          <LeafletMap
            reports={[]}
            heightClass="h-[340px]"
            interactivePicker
            pickedCoords={{ lat: latitude, lng: longitude }}
            focusCoords={{ lat: latitude, lng: longitude }}
            onPickCoords={(lat, lng) => {
              setLatitude(lat);
              setLongitude(lng);
            }}
          />

          <button
            type="submit"
            className={`w-full inline-flex items-center justify-center gap-2 py-3 px-5 rounded-xl text-sm font-semibold text-white transition-colors cursor-pointer ${
              category === "sampah"
                ? "bg-emerald-600 hover:bg-emerald-700"
                : "bg-sky-600 hover:bg-sky-700"
            }`}
          >
            <Send className="w-4 h-4" />
            Kirim Laporan Sekarang
          </button>
        </div>
      </div>
    </form>
  );
}
