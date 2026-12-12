export const MYSQL_SCHEMA_SQL = `-- Sidoarjo EcoRescue — Skema Database Relasional MySQL (10 Tabel)
CREATE TABLE districts (
  id VARCHAR(36) PRIMARY KEY,
  code VARCHAR(20) NOT NULL UNIQUE,
  name VARCHAR(100) NOT NULL,
  latitude DECIMAL(10, 7) NOT NULL,
  longitude DECIMAL(10, 7) NOT NULL
);

CREATE TABLE waste_categories (
  id VARCHAR(36) PRIMARY KEY,
  slug VARCHAR(40) NOT NULL UNIQUE,
  label VARCHAR(80) NOT NULL,
  description TEXT
);

CREATE TABLE users (
  id VARCHAR(36) PRIMARY KEY,
  name VARCHAR(120) NOT NULL,
  email VARCHAR(150) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  role ENUM('masyarakat', 'petugas', 'admin') NOT NULL DEFAULT 'masyarakat',
  phone VARCHAR(25),
  district_id VARCHAR(36),
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (district_id) REFERENCES districts(id)
);

CREATE TABLE officers (
  id VARCHAR(36) PRIMARY KEY,
  user_id VARCHAR(36) NOT NULL UNIQUE,
  badge_number VARCHAR(40) NOT NULL UNIQUE,
  unit_name VARCHAR(150) NOT NULL,
  is_available BOOLEAN NOT NULL DEFAULT TRUE,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE TABLE reports (
  id VARCHAR(36) PRIMARY KEY,
  ticket_number VARCHAR(32) NOT NULL UNIQUE,
  reporter_id VARCHAR(36) NOT NULL,
  category ENUM('sampah', 'banjir') NOT NULL,
  waste_category_id VARCHAR(36) NULL,
  district_id VARCHAR(36) NOT NULL,
  title VARCHAR(200) NOT NULL,
  description TEXT NOT NULL,
  address VARCHAR(255) NOT NULL,
  latitude DECIMAL(10, 7) NOT NULL,
  longitude DECIMAL(10, 7) NOT NULL,
  urgency ENUM('rendah', 'sedang', 'tinggi', 'darurat') NOT NULL DEFAULT 'sedang',
  status ENUM('menunggu_verifikasi','terverifikasi','menunggu_petugas','sedang_ditangani','selesai','ditolak') NOT NULL DEFAULT 'menunggu_verifikasi',
  water_level_cm INT NULL,
  road_condition ENUM('normal','tergenang_ringan','tergenang_sedang','tergenang_berat') NULL,
  road_access VARCHAR(200) NULL,
  is_simulated BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (reporter_id) REFERENCES users(id),
  FOREIGN KEY (waste_category_id) REFERENCES waste_categories(id),
  FOREIGN KEY (district_id) REFERENCES districts(id)
);

CREATE TABLE report_images (
  id VARCHAR(36) PRIMARY KEY,
  report_id VARCHAR(36) NOT NULL,
  image_url TEXT NOT NULL,
  stage ENUM('awal', 'sebelum', 'sesudah') NOT NULL DEFAULT 'awal',
  uploaded_by VARCHAR(36) NOT NULL,
  uploaded_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (report_id) REFERENCES reports(id) ON DELETE CASCADE,
  FOREIGN KEY (uploaded_by) REFERENCES users(id)
);

CREATE TABLE report_status_histories (
  id VARCHAR(36) PRIMARY KEY,
  report_id VARCHAR(36) NOT NULL,
  status VARCHAR(40) NOT NULL,
  changed_by_user_id VARCHAR(36) NOT NULL,
  note TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (report_id) REFERENCES reports(id) ON DELETE CASCADE,
  FOREIGN KEY (changed_by_user_id) REFERENCES users(id)
);

CREATE TABLE assignments (
  id VARCHAR(36) PRIMARY KEY,
  report_id VARCHAR(36) NOT NULL UNIQUE,
  officer_id VARCHAR(36) NOT NULL,
  assigned_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  started_at TIMESTAMP NULL,
  completed_at TIMESTAMP NULL,
  officer_notes TEXT,
  FOREIGN KEY (report_id) REFERENCES reports(id) ON DELETE CASCADE,
  FOREIGN KEY (officer_id) REFERENCES officers(id)
);

CREATE TABLE flood_alerts (
  id VARCHAR(36) PRIMARY KEY,
  district_id VARCHAR(36) NOT NULL,
  title VARCHAR(180) NOT NULL,
  level ENUM('Normal', 'Waspada', 'Siaga', 'Darurat') NOT NULL,
  water_condition TEXT NOT NULL,
  safety_recommendation TEXT NOT NULL,
  source_type ENUM('simulasi', 'laporan_warga', 'otoritas_daerah') NOT NULL,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (district_id) REFERENCES districts(id)
);

CREATE TABLE notifications (
  id VARCHAR(36) PRIMARY KEY,
  user_id VARCHAR(36) NOT NULL,
  report_id VARCHAR(36) NULL,
  title VARCHAR(150) NOT NULL,
  message TEXT NOT NULL,
  is_read BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (report_id) REFERENCES reports(id) ON DELETE SET NULL
);`;

export const LARAVEL_API_ENDPOINTS = [
  {
    method: "POST",
    path: "/api/v1/auth/login",
    role: "Publik",
    description: "Autentikasi Sanctum token dengan email & password, mengembalikan profil dan role.",
  },
  {
    method: "POST",
    path: "/api/v1/auth/register",
    role: "Publik",
    description: "Registrasi akun masyarakat baru dengan validasi form & kecamatan domisili.",
  },
  {
    method: "GET",
    path: "/api/v1/reports",
    role: "Terautentikasi",
    description: "Daftar laporan dengan filter query (?category=&status=&district_id=&date_from=&q=).",
  },
  {
    method: "GET",
    path: "/api/v1/reports/ticket/{ticketNumber}",
    role: "Publik / Warga",
    description: "Pelacakan status & riwayat kronologis laporan berdasarkan nomor tiket.",
  },
  {
    method: "POST",
    path: "/api/v1/reports",
    role: "Masyarakat / Admin",
    description: "Kirim laporan sampah atau banjir baru beserta koordinat GPS dan lampiran foto.",
  },
  {
    method: "PATCH",
    path: "/api/v1/reports/{id}/verify",
    role: "Administrator",
    description: "Verifikasi atau tolak laporan serta penetapan tingkat urgensi.",
  },
  {
    method: "POST",
    path: "/api/v1/assignments/{reportId}/claim",
    role: "Petugas Lapangan",
    description: "Mengambil tugas laporan (mengunci kepemilikan agar tidak diubah petugas lain).",
  },
  {
    method: "PATCH",
    path: "/api/v1/assignments/{reportId}/progress",
    role: "Petugas Pemilik / Admin",
    description: "Memulai penanganan atau menyelesaikan tugas beserta foto sebelum/sesudah & catatan.",
  },
  {
    method: "GET / POST / PATCH",
    path: "/api/v1/flood-alerts",
    role: "Publik (GET) / Admin (Write)",
    description: "Manajemen peringatan banjir per kecamatan lengkap dengan label sumber data.",
  },
  {
    method: "GET",
    path: "/api/v1/admin/export-csv",
    role: "Administrator",
    description: "Ekspor seluruh data laporan terfilter dalam format CSV.",
  },
];
