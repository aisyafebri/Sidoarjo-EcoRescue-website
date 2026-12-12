import L from "leaflet";
import { LocateFixed, RotateCcw } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { SIDOARJO_CENTER } from "../data/sidoarjoSeed";
import { Report } from "../types";
import {
  formatIndonesianDate,
  ROAD_CONDITION_LABELS,
  STATUS_LABELS,
  URGENCY_LABELS,
  WASTE_TYPE_LABELS,
} from "../utils/formatters";

interface LeafletMapProps {
  reports: Report[];
  mode?: "all" | "waste" | "flood";
  heightClass?: string;
  onSelectReport?: (report: Report) => void;
  interactivePicker?: boolean;
  pickedCoords?: { lat: number; lng: number } | null;
  onPickCoords?: (lat: number, lng: number) => void;
  focusCoords?: { lat: number; lng: number } | null;
}

function getMarkerColor(report: Report, mode: "all" | "waste" | "flood"): string {
  if (mode === "flood" || (mode === "all" && report.category === "banjir")) {
    if (report.urgency === "darurat") return "#DC2626"; // Merah: Darurat
    if (report.urgency === "tinggi" || report.roadCondition === "tergenang_berat")
      return "#EA580C"; // Orange: Genangan tinggi
    if (report.roadCondition === "tergenang_sedang") return "#EAB308"; // Kuning: Genangan sedang
    return "#16A34A"; // Hijau: Normal / genangan ringan
  }

  // Waste marker colors based on handling status
  if (report.status === "selesai") return "#16A34A"; // Hijau: Selesai
  if (report.status === "sedang_ditangani") return "#EA580C"; // Orange: Sedang ditangani
  return "#DC2626"; // Merah: Belum ditangani
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export function LeafletMap({
  reports,
  mode = "all",
  heightClass = "h-[440px]",
  onSelectReport,
  interactivePicker = false,
  pickedCoords = null,
  onPickCoords,
  focusCoords = null,
}: LeafletMapProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const markersLayerRef = useRef<L.LayerGroup | null>(null);
  const pickerMarkerRef = useRef<L.CircleMarker | null>(null);
  const userLocationLayerRef = useRef<L.LayerGroup | null>(null);

  const [geoMessage, setGeoMessage] = useState<string | null>(null);
  const [locating, setLocating] = useState(false);

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const map = L.map(containerRef.current, {
      center: SIDOARJO_CENTER,
      zoom: 12,
      zoomControl: true,
    });

    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution: "&copy; Kontributor OpenStreetMap",
      maxZoom: 19,
    }).addTo(map);

    markersLayerRef.current = L.layerGroup().addTo(map);
    userLocationLayerRef.current = L.layerGroup().addTo(map);
    mapRef.current = map;

    return () => {
      map.remove();
      mapRef.current = null;
    };
  }, []);

  // Handle interactive map click when picking coordinates
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    const handleClick = (e: L.LeafletMouseEvent) => {
      if (interactivePicker && onPickCoords) {
        onPickCoords(
          Number(e.latlng.lat.toFixed(6)),
          Number(e.latlng.lng.toFixed(6))
        );
      }
    };

    map.on("click", handleClick);
    return () => {
      map.off("click", handleClick);
    };
  }, [interactivePicker, onPickCoords]);

  // Render picked marker
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    if (pickerMarkerRef.current) {
      pickerMarkerRef.current.remove();
      pickerMarkerRef.current = null;
    }

    if (interactivePicker && pickedCoords) {
      const marker = L.circleMarker([pickedCoords.lat, pickedCoords.lng], {
        radius: 10,
        color: "#0F172A",
        weight: 3,
        fillColor: "#059669",
        fillOpacity: 0.9,
      }).addTo(map);
      marker.bindTooltip("Lokasi Laporan Dipilih", { permanent: false });
      pickerMarkerRef.current = marker;
    }
  }, [interactivePicker, pickedCoords]);

  // Focus coordinates when changed
  useEffect(() => {
    if (mapRef.current && focusCoords) {
      mapRef.current.setView([focusCoords.lat, focusCoords.lng], 14, { animate: true });
    }
  }, [focusCoords]);

  // Render report markers
  useEffect(() => {
    const layer = markersLayerRef.current;
    if (!layer) return;

    layer.clearLayers();

    reports.forEach((report) => {
      const color = getMarkerColor(report, mode);
      const isFlood = report.category === "banjir";

      const marker = L.circleMarker([report.latitude, report.longitude], {
        radius: isFlood ? 10 : 8,
        color: "#FFFFFF",
        weight: 2.5,
        fillColor: color,
        fillOpacity: 0.92,
      });

      const firstImg = report.images[0]?.imageUrl;
      const categoryText = isFlood
        ? `Banjir · ${report.waterLevelCm ?? 0} cm · ${
            report.roadCondition ? ROAD_CONDITION_LABELS[report.roadCondition] : "-"
          }`
        : `Sampah · ${report.wasteType ? WASTE_TYPE_LABELS[report.wasteType] : "Lainnya"}`;

      const popupEl = document.createElement("div");
      popupEl.className = "w-64 text-slate-800";
      popupEl.innerHTML = `
        <div class="space-y-2">
          <div class="flex items-center justify-between gap-2 text-[11px] font-mono text-slate-500">
            <span>${escapeHtml(report.ticketNumber)}</span>
            <span>${report.isSimulated ? "DATA SIMULASI" : "LAPORAN WARGA"}</span>
          </div>
          ${
            firstImg
              ? `<img src="${escapeHtml(firstImg)}" alt="${escapeHtml(
                  report.title
                )}" class="w-full h-28 object-cover rounded-lg border border-slate-200" />`
              : ""
          }
          <div class="font-semibold text-sm text-slate-900 leading-snug">${escapeHtml(
            report.title
          )}</div>
          <div class="text-xs text-slate-600">${escapeHtml(categoryText)}</div>
          <div class="text-xs text-slate-500">${escapeHtml(report.address)} · ${escapeHtml(
        report.districtName
      )}</div>
          <div class="flex items-center justify-between text-xs pt-1 border-t border-slate-100">
            <span class="font-medium text-slate-700">${escapeHtml(
              STATUS_LABELS[report.status]
            )}</span>
            <span class="text-slate-500">${escapeHtml(URGENCY_LABELS[report.urgency])}</span>
          </div>
          <div class="text-[11px] text-slate-400">${escapeHtml(
            formatIndonesianDate(report.createdAt)
          )}</div>
        </div>
      `;

      if (onSelectReport) {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.textContent = "Lihat Detail Laporan";
        btn.className =
          "mt-2.5 w-full py-1.5 px-3 text-xs font-medium text-white bg-slate-900 hover:bg-slate-800 rounded-lg transition-colors cursor-pointer";
        btn.addEventListener("click", () => onSelectReport(report));
        popupEl.appendChild(btn);
      }

      marker.bindPopup(popupEl, { maxWidth: 280 });
      marker.addTo(layer);
    });
  }, [reports, mode, onSelectReport]);

  const handleLocateUser = () => {
    if (!navigator.geolocation) {
      setGeoMessage("Browser Anda tidak mendukung Geolocation API.");
      return;
    }
    setLocating(true);
    setGeoMessage(null);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLocating(false);
        const { latitude, longitude } = pos.coords;
        if (mapRef.current) {
          mapRef.current.setView([latitude, longitude], 14, { animate: true });
          if (userLocationLayerRef.current) {
            userLocationLayerRef.current.clearLayers();
            L.circleMarker([latitude, longitude], {
              radius: 8,
              color: "#FFFFFF",
              weight: 2,
              fillColor: "#0284C7",
              fillOpacity: 0.95,
            })
              .bindPopup("Lokasi Anda saat ini")
              .addTo(userLocationLayerRef.current);
          }
        }
        if (interactivePicker && onPickCoords) {
          onPickCoords(Number(latitude.toFixed(6)), Number(longitude.toFixed(6)));
        }
      },
      (err) => {
        setLocating(false);
        setGeoMessage(
          err.code === err.PERMISSION_DENIED
            ? "Izin lokasi ditolak oleh pengguna."
            : "Gagal mengambil koordinat perangkat."
        );
      },
      { enableHighAccuracy: true, timeout: 8000 }
    );
  };

  const handleResetCenter = () => {
    setGeoMessage(null);
    mapRef.current?.setView(SIDOARJO_CENTER, 12, { animate: true });
  };

  return (
    <div className="relative rounded-xl overflow-hidden border border-slate-200 bg-slate-100">
      <div className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5 bg-white border-b border-slate-200 text-xs">
        <div className="flex flex-wrap items-center gap-3 text-slate-600">
          {mode === "flood" ? (
            <>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-[#16A34A]" /> Normal / Ringan
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-[#EAB308]" /> Sedang
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-[#EA580C]" /> Tinggi
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-[#DC2626]" /> Darurat
              </span>
            </>
          ) : (
            <>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-[#DC2626]" /> Belum Ditangani / Darurat
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-[#EA580C]" /> Sedang Ditangani
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-[#16A34A]" /> Selesai / Normal
              </span>
            </>
          )}
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={handleLocateUser}
            disabled={locating}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 font-medium whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60"
          >
            <LocateFixed className="w-3.5 h-3.5 text-sky-600" />
            {locating ? "Mencari..." : "Lokasi Saya"}
          </button>
          <button
            type="button"
            onClick={handleResetCenter}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 font-medium whitespace-nowrap shrink-0 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Sidoarjo
          </button>
        </div>
      </div>

      {geoMessage && (
        <div className="px-3.5 py-2 bg-amber-50 border-b border-amber-200 text-xs text-amber-800">
          {geoMessage}
        </div>
      )}

      {interactivePicker && (
        <div className="px-3.5 py-1.5 bg-emerald-50 border-b border-emerald-200 text-xs text-emerald-800">
          Klik pada peta untuk memilih titik koordinat lokasi kejadian secara presisi.
        </div>
      )}

      <div ref={containerRef} className={`w-full ${heightClass}`} />
    </div>
  );
}
