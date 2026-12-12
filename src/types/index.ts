export type UserRole = "masyarakat" | "petugas" | "admin";

export type ReportCategory = "sampah" | "banjir";

export type WasteType =
  | "rumah_tangga"
  | "plastik"
  | "organik"
  | "industri"
  | "liar"
  | "sungai"
  | "lainnya";

export type RoadCondition =
  | "normal"
  | "tergenang_ringan"
  | "tergenang_sedang"
  | "tergenang_berat";

export type UrgencyLevel = "rendah" | "sedang" | "tinggi" | "darurat";

export type ReportStatus =
  | "menunggu_verifikasi"
  | "terverifikasi"
  | "menunggu_petugas"
  | "sedang_ditangani"
  | "selesai"
  | "ditolak";

export type FloodAlertLevel = "Normal" | "Waspada" | "Siaga" | "Darurat";

export type DataSourceType = "simulasi" | "laporan_warga" | "otoritas_daerah";

export interface District {
  id: string;
  code: string;
  name: string;
  latitude: number;
  longitude: number;
  populationEstimate: number;
}

export interface WasteCategoryItem {
  id: WasteType;
  label: string;
  description: string;
}

export interface User {
  id: string;
  name: string;
  email: string;
  password: string;
  role: UserRole;
  phone: string;
  districtId: string;
  avatarUrl?: string;
  isActive: boolean;
  createdAt: string;
}

export interface OfficerProfile {
  id: string;
  userId: string;
  badgeNumber: string;
  unitName: string;
  assignedDistrictIds: string[];
  isAvailable: boolean;
}

export interface ReportImage {
  id: string;
  reportId: string;
  imageUrl: string;
  stage: "awal" | "sebelum" | "sesudah";
  uploadedBy: string;
  uploadedAt: string;
}

export interface ReportStatusHistory {
  id: string;
  reportId: string;
  status: ReportStatus;
  changedByUserId: string;
  changedByName: string;
  changedByRole: UserRole;
  note: string;
  createdAt: string;
}

export interface Assignment {
  id: string;
  reportId: string;
  officerUserId: string;
  officerName: string;
  assignedAt: string;
  startedAt?: string;
  completedAt?: string;
  officerNotes?: string;
}

export interface Report {
  id: string;
  ticketNumber: string;
  reporterId: string;
  reporterName: string;
  category: ReportCategory;
  title: string;
  description: string;
  districtId: string;
  districtName: string;
  address: string;
  latitude: number;
  longitude: number;
  urgency: UrgencyLevel;
  status: ReportStatus;
  // Waste specific
  wasteType?: WasteType;
  aiClassification?: WasteClassificationResult;
  // Flood specific
  waterLevelCm?: number;
  roadCondition?: RoadCondition;
  roadAccess?: string;
  // Assignment & lifecycle
  assignedOfficerId?: string;
  assignedOfficerName?: string;
  images: ReportImage[];
  statusHistories: ReportStatusHistory[];
  assignment?: Assignment;
  isSimulated: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface FloodAlert {
  id: string;
  title: string;
  districtId: string;
  districtName: string;
  level: FloodAlertLevel;
  waterCondition: string;
  safetyRecommendation: string;
  sourceType: DataSourceType;
  isActive: boolean;
  updatedBy: string;
  updatedAt: string;
}

export interface AppNotification {
  id: string;
  userId: string; // "all" or specific userId or role key
  targetRole?: UserRole;
  reportId?: string;
  ticketNumber?: string;
  title: string;
  message: string;
  isRead: boolean;
  createdAt: string;
}

export interface WasteClassificationResult {
  detectedClass: string;
  mappedWasteType: WasteType;
  confidence: number;
  suggestedUrgency: UrgencyLevel;
  reasoning: string;
  source: "gemini" | "fallback";
  fallbackReason?: string;
  analyzedAt: string;
}

export interface ReportAssistantResult {
  summary: string;
  clusterLabel: string;
  recommendedPriority: UrgencyLevel;
  priorityReason: string;
  duplicateCandidates: Array<{
    ticketNumber: string;
    reason: string;
    similarityScore: number;
  }>;
  source: "gemini" | "fallback";
  fallbackReason?: string;
  analyzedAt: string;
}

export interface FloodRiskAssistantResult {
  alertLevel: FloodAlertLevel;
  assessment: string;
  safetyActions: string[];
  limitations: string;
  source: "gemini" | "fallback";
  fallbackReason?: string;
  analyzedAt: string;
}
