# Sidoarjo EcoRescue — Rencana Implementasi Platform Smart City

Platform terpadu pengelolaan sampah (*Waste Management*) dan pemantauan banjir (*FloodWatch*) untuk Kabupaten Sidoarjo yang menghubungkan Masyarakat, Petugas Lapangan, dan Administrator Pemerintah dalam satu alur pelaporan, pemetaan spasial, penanganan lapangan, dan asistensi AI yang aman.

---

## User Review & Critical Decisions

> [!IMPORTANT]
> Keputusan berikut telah dikonfirmasi pada tahap klarifikasi dan menjadi acuan utama arsitektur serta antarmuka aplikasi.

- **Strategi Data & Backend**: Menggunakan **Mode Demo Lokal** berbasis `localStorage` dan *service layer* modular (siap disambungkan ke API nyata), dilengkapi **dokumentasi skema database 10 tabel & spesifikasi REST API Laravel/MySQL** di dalam panel Administrator.
- **Alur Masuk Pengguna**: Pengunjung disambut oleh **Landing Page publik** (*"Together, We Build a Cleaner and Safer Sidoarjo."*) terlebih dahulu, dengan jalur langsung menuju **Peta Lingkungan**, **Mulai Melapor**, dan **Login / Registrasi** berbasis peran.
- **Arah Visual Dashboard**: Mengusung **Kombinasi Sidebar Gelap Pusat Kendali** (`#0F172A` / `#1E293B`) dengan **Area Konten Terang** (`#F8FAFC` dan kartu `#FFFFFF`), dipadukan aksen Hijau Emerald (`#059669`) untuk modul Sampah, Biru (`#0284C7`) untuk *FloodWatch*, serta Oranye/Merah untuk indikator peringatan.
- **Integrasi Kecerdasan Buatan**: Mengaktifkan **Gemini AI** (`gemini-4-hydrogen`) melalui **server proxy Express (`/api/*`)** agar kunci API tetap terlindungi di server, dengan **fallback berbasis aturan lokal** secara otomatis bila layanan AI tidak tersedia.

---

## 1. Overview & Core Concept

- **Tujuan Utama**: Menyediakan siklus penanganan masalah lingkungan dari hulu ke hilir di 8 kecamatan Kabupaten Sidoarjo (Sidoarjo, Taman, Waru, Candi, Tulangan, Sukodono, Sedati, Krian)—mulai dari pelaporan warga berkoordinat GPS, klasifikasi dan validasi AI, penugasan petugas lapangan dengan bukti foto sebelum-sesudah, hingga analitik pemerintah dan peringatan dini banjir.
- **Pengguna & Hak Akses**:
  - **Masyarakat**: Melapor sampah/banjir, melacak nomor tiket, memantau peta & peringatan banjir, dan melihat riwayat laporan pribadi.
  - **Petugas Lapangan**: Mengambil tugas baru, mengubah status (*Ambil Tugas* $\rightarrow$ *Mulai Penanganan* $\rightarrow$ *Selesaikan Tugas*), mengunggah foto sebelum & sesudah penanganan, serta menulis catatan tindakan (dilindungi pembatasan kepemilikan tugas).
  - **Administrator**: Memverifikasi/menolak laporan, menetapkan prioritas, mengelola pengguna & petugas, mengelola status peringatan banjir, mengekspor laporan ke CSV, memantau performa petugas, dan meninjau cetak biru API Laravel/MySQL.
- **Kejelasan Data Simulasi**: Seluruh data awal demonstrasi untuk 8 kecamatan ditandai secara eksplisit dengan label **DATA SIMULASI**, serta sistem peringatan banjir membedakan secara tegas antara laporan warga, skenario simulasi, dan data resmi/BMKG.

---

## 2. User Experience & Visual Design

### Alur Pengguna Utama (End-to-End Flows)

```
┌───────────────────┐     CTA "Mulai Melapor" / "Masuk"     ┌──────────────────────┐
│   Landing Page    │ ────────────────────────────────────▶ │  Login / Registrasi  │
│  (Publik + Peta)  │                                       │  (+ 3 Akun Demo RBAC)│
└───────────────────┘                                       └──────────┬───────────┘
         │                                                             │
         │ CTA "Pantau Peta Lingkungan"                                ▼
         ▼                                                  ┌──────────────────────┐
┌───────────────────┐                                       │  Command Workspace   │
│  Peta Interaktif  │ ◀──────────────────────────────────── │  (Sidebar Gelap +    │
│  Sidoarjo (OSM)   │                                       │   Konten Terang)     │
└───────────────────┘                                       └──────────┬───────────┘
                                                                       │
        ┌──────────────────────────┬──────────────────────────┬────────┴──────────────────┐
        ▼                          ▼                          ▼                           ▼
┌────────────────┐        ┌─────────────────┐       ┌──────────────────┐        ┌──────────────────┐
│ Smart Report & │        │   Waste Mgmt    │       │    FloodWatch    │        │  Petugas & Admin │
│ Ticket Tracker │        │  & AI Classifier│       │  & Risk Assist   │        │  Workflow + CSV  │
└────────────────┘        └─────────────────┘       └──────────────────┘        └──────────────────┘
```

### Identitas Visual & Tata Letak

- **Arah Estetika**: *Civic Command & Environmental Precision* — bersih, berwibawa, mudah dipindai cepat dalam kondisi darurat, dan bebas dari ornamen dekoratif berlebihan.
- **Sistem Warna (60-30-10)**:
  - **60% Kanvas Netral**: `#F8FAFC` pada area konten utama dashboard & `#FFFFFF` pada permukaan landing page.
  - **30% Permukaan Struktural**: Sidebar navigasi gelap `#0F172A` (teks `#F1F5F9` dengan kompensasi optik ringan), kartu konten `#FFFFFF` berbatas garis tipis `1px solid #E2E8F0` tanpa kartu bertumpuk maupun garis aksen kiri tebal.
  - **10% Aksen Fungsional**: Emerald `#059669` (aksi utama & modul Sampah), Ocean Blue `#0284C7` (modul *FloodWatch*), Amber/Orange `#D97706` (Waspada / Sedang Ditangani), Crimson `#DC2626` (Darurat / Belum Ditangani). Setiap status selalu disertai label teks atau ikon agar aksesibel.
- **Tipografi & Hierarki**:
  - **Display & Judul**: `Plus Jakarta Sans` (`tracking-tight`, `text-wrap: balance`, skala `clamp(2.25rem, 4vw, 3.5rem)` di hero dan `20px–28px` di dashboard).
  - **Teks Isi**: `DM Sans` (14px–16px, line-height 1.5–1.65) untuk keterbacaan tabel dan formulir.
  - **Data & Telemetri**: `JetBrains Mono` dengan `tabular-nums` untuk nomor tiket (`ECO-2026-...`), koordinat lat/lng, ketinggian air (`cm`), tanggal, dan metrik KPI.
- **Disiplin Antarmuka**:
  - Top bar landing page mematuhi kontrak 3 zona (Wordmark, 4–5 tautan tunggal `whitespace-nowrap`, 1 tombol aksi utama).
  - Metadata laporan (kecamatan, waktu, kategori) menggunakan teks polos dengan pemisah `·` tanpa *pill/capsule* statis berlebihan; *segmented control* hanya dipakai untuk tombol filter interaktif.
  - Responsif penuh: sidebar penuh (`260px`) di desktop, laci geser + navigasi bawah ringkas yang tidak melebihi batas tinggi layar di perangkat seluler.
- **Umpan Balik & Kelengkapan State**: Setiap tampilan memiliki status *loading* (skeleton sejajar), *empty state* dengan tombol aksi lanjutan, *error state* yang informatif, validasi form ketat, dan notifikasi toast serta riwayat notifikasi perubahan status laporan.

---

## 3. Key Product Decisions & Trade-Offs

- **Keputusan 1: Express Server-Side Gemini Proxy + Rule-Based Fallback**
  - *Pendekatan*: Menjalankan server Express + Vite middleware (`server.ts`) untuk melayani endpoint `/api/ai/classify-waste`, `/api/ai/report-assistant`, dan `/api/ai/flood-risk` menggunakan SDK `@google/genai` (`gemini-4-hydrogen`). Jika `GEMINI_API_KEY` tidak tersedia atau panggilan gagal, layanan beralih mulus ke heuristik berbasis aturan dan mengembalikan indikator sumber analisis (`AI Gemini` vs `Analisis Berbasis Aturan`).
  - *Alasan*: Menjaga kunci API tetap aman di sisi server sekaligus menjamin aplikasi 100% fungsional saat demonstrasi luring/tanpa kunci.
- **Keputusan 2: Service Layer Terstruktur di Atas `localStorage` + Blueprint Laravel/MySQL**
  - *Pendekatan*: Memisahkan seluruh operasi CRUD autentikasi, laporan, penugasan, notifikasi, dan peringatan banjir ke dalam lapisan layanan asinkron (`AuthService`, `ReportService`, `AlertService`, `AIService`) dengan struktur data yang mencerminkan 10 tabel relasional MySQL (`users`, `reports`, `report_images`, `report_status_histories`, `officers`, `assignments`, `notifications`, `flood_alerts`, `waste_categories`, `districts`).
  - *Alasan*: Memungkinkan simulasi alur multi-role yang persisten antar penyegaran browser sekaligus mempermudah migrasi langsung ke endpoint REST API Laravel hanya dengan mengganti implementasi *adapter* di service layer.
- **Keputusan 3: Peta Leaflet + OpenStreetMap Terintegrasi dengan Geolocation API**
  - *Pendekatan*: Menggunakan Leaflet untuk Peta Utama, Peta Sampah, FloodMap, Peta Tugas Petugas, dan pemilih koordinat interaktif di form laporan dengan pusat peta di Kabupaten Sidoarjo (`-7.4478, 112.7183`) dan tombol *"Gunakan Lokasi Saya"* berbasis `navigator.geolocation`.
  - *Alasan*: Memberikan visualisasi geospasial nyata tanpa ketergantungan kunci peta berbayar dan memverifikasi bahwa semua marker berasal langsung dari data laporan aktif di state aplikasi.

---

## 4. Technical Architecture & Data Strategy

### Diagram Arsitektur Sistem

```
┌─────────────────────────────────────────────────────────────────────────┐
│                        KLIEN BROWSER (React + TS)                       │
│                                                                         │
│  ┌──────────────┐   ┌────────────────────────────────────────────────┐  │
│  │ Landing Page │   │           Authenticated Command Shell          │  │
│  │ & Peta Publik│   │  (Sidebar Gelap + Topbar Notifikasi & Profil)  │  │
│  └──────┬───────┘   └───────────────────────┬────────────────────────┘  │
│         │                                   │                           │
│         ▼                                   ▼                           │
│  ┌───────────────────────────────────────────────────────────────────┐  │
│  │ Modul Fungsional:                                                 │  │
│  │ • Dashboard Utama (KPI Dinamis, Grafik Recharts, Mini Map)        │  │
│  │ • Smart Reporting & Pelacakan Tiket (ECO-YYYY-XXXX)               │  │
│  │ • Manajemen Sampah (Form, Peta Status, Tabel/Card, Statistik)     │  │
│  │ • FloodWatch (Form, FloodMap Filter, Peringatan, Statistik)       │  │
│  │ • Petugas Lapangan (Ambil/Mulai/Selesai, Foto Sebelum-Sesudah)    │  │
│  │ • Admin Analytics (Filter, Verifikasi, User/Alert, CSV, API Docs) │  │
│  └──────────────────────────────┬────────────────────────────────────┘  │
│                                 │                                       │
│         ┌───────────────────────┴───────────────────────┐               │
│         ▼                                               ▼               │
│  ┌──────────────────────────────┐        ┌───────────────────────────┐  │
│  │  Local Repository & Services │        │    AI Client Adapter      │  │
│  │  (localStorage + Demo Seed   │        │  (Fetch /api/ai/* +       │  │
│  │   8 Kecamatan DATA SIMULASI) │        │   Local Rule Fallback)    │  │
│  └──────────────────────────────┘        └─────────────┬─────────────┘  │
└────────────────────────────────────────────────────────┼────────────────┘
                                                         │ HTTP POST
                                                         ▼
┌─────────────────────────────────────────────────────────────────────────┐
│                    SERVER EXPRESS + VITE (server.ts)                    │
│  • POST /api/ai/classify-waste   (Analisis Foto Sampah Multimodal)      │
│  • POST /api/ai/report-assistant (Ringkasan, Prioritas, Cek Duplikat)   │
│  • POST /api/ai/flood-risk       (Evaluasi Kewaspadaan & Keterbatasan)  │
│  └─▶ @google/genai SDK (model: gemini-4-hydrogen, GEMINI_API_KEY aman)  │
└─────────────────────────────────────────────────────────────────────────┘
```

### Model Data & Relasi (10 Entitas Relasional)

1. **`districts`**: 8 kecamatan Sidoarjo beserta koordinat pusat (`lat`, `lng`) dan kode wilayah.
2. **`waste_categories`**: Kategori standar (*Rumah Tangga, Plastik, Organik, Industri, Sampah Liar, Sampah Sungai, Lainnya*).
3. **`users` & `officers`**: Akun terdaftar dengan peran (`masyarakat`, `petugas`, `admin`), wilayah tugas petugas, dan status aktif.
4. **`reports`**: Entitas inti menyimpan `ticket_number`, `reporter_id`, `category` (`sampah` | `banjir`), `title`, `description`, `district_id`, `address`, `latitude`, `longitude`, `urgency`, `status` (`menunggu_verifikasi`, `terverifikasi`, `menunggu_petugas`, `sedang_ditangani`, `selesai`, `ditolak`), detail spesifik sampah/banjir (`water_level_cm`, `road_condition`, `road_access`), metadata AI, dan penanda `is_simulated: true` untuk data bawaan.
5. **`report_images`**: Dokumentasi foto laporan awal serta foto sebelum dan sesudah penanganan oleh petugas.
6. **`report_status_histories`**: Jejak audit kronologis setiap transisi status beserta aktor dan catatan.
7. **`assignments`**: Relasi tugas antara laporan dan petugas lapangan (`assigned_at`, `started_at`, `completed_at`, `officer_notes`).
8. **`flood_alerts`**: Peringatan banjir per kecamatan dengan tingkat (`Normal`, `Waspada`, `Siaga`, `Darurat`), sumber (*Simulasi Sistem* / *Laporan Warga* / *Otoritas Daerah*), dan rekomendasi keselamatan.
9. **`notifications`**: Notifikasi real-time di aplikasi yang tercipta otomatis saat laporan baru masuk, diverifikasi, ditugaskan, atau diselesaikan.

### Pemetaan Interaksi Kunci & Pemulihan Error

- **Unggah Foto & Klasifikasi AI**: Pengguna memilih foto sampah $\rightarrow$ gambar dikompresi/dikonversi ke base64 $\rightarrow$ dikirim ke `/api/ai/classify-waste` $\rightarrow$ menampilkan hasil kategori, skor keyakinan (*confidence*), dan tombol koreksi manual. Jika offline/limit, *fallback* lokal membaca konteks nama file/judul deskripsi dan memberi tahu pengguna bahwa mode aturan lokal digunakan.
- **Alur Tugas Petugas**: Petugas menekan *"Ambil Tugas"* (mengunci `assigned_officer_id` sehingga petugas lain tidak dapat mengubah kecuali oleh Admin) $\rightarrow$ *"Mulai Penanganan"* $\rightarrow$ mengisi catatan & foto sesudah $\rightarrow$ *"Selesaikan Tugas"* $\rightarrow$ memperbarui KPI Dashboard utama, grafik mingguan, warna marker peta, dan mengirim notifikasi ke pelapor secara langsung.
- **Asisten Risiko Banjir**: Menggabungkan ketinggian air yang dilaporkan, kepadatan laporan pada kecamatan yang sama, dan kondisi akses jalan; menampilkan hasil analisis beserta waktu pembaruan, sumber data, dan keterangan batas analisis (bukan prediksi cuaca BMKG resmi).
