import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { DISTRICTS } from "../data/sidoarjoSeed";
import { storageService } from "../services/storageService";
import {
  AppNotification,
  DataSourceType,
  FloodAlert,
  FloodAlertLevel,
  OfficerProfile,
  Report,
  ReportCategory,
  ReportStatus,
  RoadCondition,
  UrgencyLevel,
  User,
  UserRole,
  WasteClassificationResult,
  WasteType,
} from "../types";
import { generateTicketNumber, STATUS_LABELS } from "../utils/formatters";

export interface ToastItem {
  id: string;
  type: "success" | "error" | "info";
  message: string;
}

export interface CreateReportInput {
  category: ReportCategory;
  title: string;
  description: string;
  districtId: string;
  address: string;
  latitude: number;
  longitude: number;
  urgency: UrgencyLevel;
  imageUrl?: string;
  wasteType?: WasteType;
  aiClassification?: WasteClassificationResult;
  waterLevelCm?: number;
  roadCondition?: RoadCondition;
  roadAccess?: string;
}

interface AppContextValue {
  users: User[];
  officers: OfficerProfile[];
  reports: Report[];
  alerts: FloodAlert[];
  notifications: AppNotification[];
  userNotifications: AppNotification[];
  unreadCount: number;
  currentUser: User | null;
  toasts: ToastItem[];
  showToast: (message: string, type?: "success" | "error" | "info") => void;
  dismissToast: (id: string) => void;
  // Auth
  login: (email: string, password: string) => { ok: boolean; error?: string; user?: User };
  register: (input: {
    name: string;
    email: string;
    password: string;
    phone: string;
    districtId: string;
  }) => { ok: boolean; error?: string; user?: User };
  logout: () => void;
  // Reports
  createReport: (input: CreateReportInput) => { ok: boolean; report?: Report; error?: string };
  verifyReport: (
    reportId: string,
    nextStatus: "terverifikasi" | "menunggu_petugas" | "ditolak",
    urgency: UrgencyLevel,
    note: string
  ) => { ok: boolean; error?: string };
  claimReportTask: (reportId: string) => { ok: boolean; error?: string };
  assignOfficer: (reportId: string, officerUserId: string) => { ok: boolean; error?: string };
  startHandlingReport: (
    reportId: string,
    note: string,
    beforeImageUrl?: string
  ) => { ok: boolean; error?: string };
  completeReportTask: (
    reportId: string,
    note: string,
    afterImageUrl?: string
  ) => { ok: boolean; error?: string };
  deleteReport: (reportId: string) => { ok: boolean; error?: string };
  // Alerts
  upsertFloodAlert: (input: {
    id?: string;
    title: string;
    districtId: string;
    level: FloodAlertLevel;
    waterCondition: string;
    safetyRecommendation: string;
    sourceType: DataSourceType;
    isActive: boolean;
  }) => { ok: boolean; error?: string };
  deleteFloodAlert: (alertId: string) => void;
  // Users / Officers (Admin)
  toggleUserStatus: (userId: string) => void;
  updateUserRole: (userId: string, role: UserRole) => void;
  createOfficerAccount: (input: {
    name: string;
    email: string;
    password: string;
    phone: string;
    districtId: string;
    unitName: string;
    badgeNumber: string;
  }) => { ok: boolean; error?: string };
  // Notifications & Demo
  markNotificationRead: (id: string) => void;
  markAllNotificationsRead: () => void;
  resetDemoState: () => void;
}

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [users, setUsers] = useState<User[]>([]);
  const [officers, setOfficers] = useState<OfficerProfile[]>([]);
  const [reports, setReports] = useState<Report[]>([]);
  const [alerts, setAlerts] = useState<FloodAlert[]>([]);
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [currentUserId, setCurrentUserId] = useState<string | null>(null);
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  useEffect(() => {
    storageService.initIfNeeded();
    setUsers(storageService.getUsers());
    setOfficers(storageService.getOfficers());
    setReports(storageService.getReports());
    setAlerts(storageService.getAlerts());
    setNotifications(storageService.getNotifications());
    setCurrentUserId(storageService.getSessionUserId());
  }, []);

  const showToast = useCallback(
    (message: string, type: "success" | "error" | "info" = "info") => {
      const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      setToasts((prev) => [...prev, { id, type, message }]);
      setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 4200);
    },
    []
  );

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const currentUser = useMemo(
    () => users.find((u) => u.id === currentUserId) || null,
    [users, currentUserId]
  );

  const pushNotification = useCallback(
    (notif: Omit<AppNotification, "id" | "isRead" | "createdAt">) => {
      const newNotif: AppNotification = {
        ...notif,
        id: `notif-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        isRead: false,
        createdAt: new Date().toISOString(),
      };
      setNotifications((prev) => {
        const next = [newNotif, ...prev].slice(0, 60);
        storageService.saveNotifications(next);
        return next;
      });
    },
    []
  );

  const login = useCallback(
    (email: string, password: string) => {
      const normalized = email.trim().toLowerCase();
      const found = users.find(
        (u) => u.email.toLowerCase() === normalized && u.password === password
      );
      if (!found) {
        return { ok: false, error: "Email atau kata sandi tidak sesuai." };
      }
      if (!found.isActive) {
        return { ok: false, error: "Akun Anda dinonaktifkan oleh administrator." };
      }
      setCurrentUserId(found.id);
      storageService.setSessionUserId(found.id);
      showToast(`Selamat datang kembali, ${found.name}.`, "success");
      return { ok: true, user: found };
    },
    [users, showToast]
  );

  const register = useCallback(
    (input: {
      name: string;
      email: string;
      password: string;
      phone: string;
      districtId: string;
    }) => {
      const normalizedEmail = input.email.trim().toLowerCase();
      if (users.some((u) => u.email.toLowerCase() === normalizedEmail)) {
        return { ok: false, error: "Email sudah terdaftar. Silakan masuk." };
      }
      const newUser: User = {
        id: `usr-${Date.now()}`,
        name: input.name.trim(),
        email: normalizedEmail,
        password: input.password,
        role: "masyarakat",
        phone: input.phone.trim(),
        districtId: input.districtId,
        isActive: true,
        createdAt: new Date().toISOString(),
      };
      const updatedUsers = [...users, newUser];
      setUsers(updatedUsers);
      storageService.saveUsers(updatedUsers);
      setCurrentUserId(newUser.id);
      storageService.setSessionUserId(newUser.id);
      showToast("Pendaftaran berhasil. Anda masuk sebagai Masyarakat.", "success");
      return { ok: true, user: newUser };
    },
    [users, showToast]
  );

  const logout = useCallback(() => {
    setCurrentUserId(null);
    storageService.setSessionUserId(null);
    showToast("Anda telah keluar dari sesi.", "info");
  }, [showToast]);

  const createReport = useCallback(
    (input: CreateReportInput) => {
      if (!currentUser) {
        return { ok: false, error: "Silakan masuk terlebih dahulu untuk melapor." };
      }
      const district = DISTRICTS.find((d) => d.id === input.districtId);
      if (!district) {
        return { ok: false, error: "Kecamatan tidak valid." };
      }

      const now = new Date().toISOString();
      const reportId = `rep-${Date.now()}`;
      const ticketNumber = generateTicketNumber(reports.length);

      const newReport: Report = {
        id: reportId,
        ticketNumber,
        reporterId: currentUser.id,
        reporterName: currentUser.name,
        category: input.category,
        title: input.title.trim(),
        description: input.description.trim(),
        districtId: district.id,
        districtName: district.name,
        address: input.address.trim(),
        latitude: input.latitude,
        longitude: input.longitude,
        urgency: input.urgency,
        status: "menunggu_verifikasi",
        wasteType: input.category === "sampah" ? input.wasteType || "lainnya" : undefined,
        aiClassification: input.aiClassification,
        waterLevelCm: input.category === "banjir" ? input.waterLevelCm : undefined,
        roadCondition: input.category === "banjir" ? input.roadCondition : undefined,
        roadAccess: input.category === "banjir" ? input.roadAccess : undefined,
        isSimulated: false,
        createdAt: now,
        updatedAt: now,
        images: input.imageUrl
          ? [
              {
                id: `img-${Date.now()}`,
                reportId,
                imageUrl: input.imageUrl,
                stage: "awal",
                uploadedBy: currentUser.name,
                uploadedAt: now,
              },
            ]
          : [],
        statusHistories: [
          {
            id: `hist-${Date.now()}`,
            reportId,
            status: "menunggu_verifikasi",
            changedByUserId: currentUser.id,
            changedByName: currentUser.name,
            changedByRole: currentUser.role,
            note: "Laporan baru dikirimkan oleh pelapor.",
            createdAt: now,
          },
        ],
      };

      const nextReports = [newReport, ...reports];
      setReports(nextReports);
      storageService.saveReports(nextReports);

      pushNotification({
        userId: "all",
        targetRole: "admin",
        reportId,
        ticketNumber,
        title: "Laporan Baru Masuk",
        message: `${ticketNumber}: ${newReport.title} (${district.name})`,
      });

      if (input.urgency === "darurat" || input.urgency === "tinggi") {
        pushNotification({
          userId: "all",
          targetRole: "petugas",
          reportId,
          ticketNumber,
          title: `Laporan Prioritas ${input.urgency.toUpperCase()}`,
          message: `${ticketNumber} di ${district.name} menunggu verifikasi & penanganan.`,
        });
      }

      showToast(`Laporan ${ticketNumber} berhasil dikirim.`, "success");
      return { ok: true, report: newReport };
    },
    [currentUser, reports, pushNotification, showToast]
  );

  const verifyReport = useCallback(
    (
      reportId: string,
      nextStatus: "terverifikasi" | "menunggu_petugas" | "ditolak",
      urgency: UrgencyLevel,
      note: string
    ) => {
      if (!currentUser || currentUser.role !== "admin") {
        return { ok: false, error: "Hanya Administrator yang dapat memverifikasi laporan." };
      }
      const now = new Date().toISOString();
      let targetReport: Report | undefined;
      const nextReports = reports.map((r) => {
        if (r.id !== reportId) return r;
        targetReport = {
          ...r,
          status: nextStatus,
          urgency,
          updatedAt: now,
          statusHistories: [
            ...r.statusHistories,
            {
              id: `hist-${Date.now()}`,
              reportId,
              status: nextStatus,
              changedByUserId: currentUser.id,
              changedByName: currentUser.name,
              changedByRole: currentUser.role,
              note: note || `Status diubah menjadi ${STATUS_LABELS[nextStatus]}.`,
              createdAt: now,
            },
          ],
        };
        return targetReport;
      });
      setReports(nextReports);
      storageService.saveReports(nextReports);

      if (targetReport) {
        pushNotification({
          userId: targetReport.reporterId,
          targetRole: "masyarakat",
          reportId: targetReport.id,
          ticketNumber: targetReport.ticketNumber,
          title: `Status Tiket ${targetReport.ticketNumber}`,
          message: `Laporan Anda kini berstatus: ${STATUS_LABELS[nextStatus]}.`,
        });
        if (nextStatus === "menunggu_petugas" || nextStatus === "terverifikasi") {
          pushNotification({
            userId: "all",
            targetRole: "petugas",
            reportId: targetReport.id,
            ticketNumber: targetReport.ticketNumber,
            title: "Tugas Siap Ditangani",
            message: `${targetReport.ticketNumber} (${targetReport.districtName}) siap diambil petugas.`,
          });
        }
      }
      showToast("Status verifikasi laporan diperbarui.", "success");
      return { ok: true };
    },
    [currentUser, reports, pushNotification, showToast]
  );

  const claimReportTask = useCallback(
    (reportId: string) => {
      if (!currentUser || (currentUser.role !== "petugas" && currentUser.role !== "admin")) {
        return { ok: false, error: "Akses ditolak. Hanya petugas atau admin yang dapat mengambil tugas." };
      }
      const target = reports.find((r) => r.id === reportId);
      if (!target) return { ok: false, error: "Laporan tidak ditemukan." };
      if (target.assignedOfficerId && target.assignedOfficerId !== currentUser.id && currentUser.role !== "admin") {
        return {
          ok: false,
          error: `Tugas ini sudah diambil oleh ${target.assignedOfficerName}. Hubungi admin untuk pengalihan.`,
        };
      }

      const now = new Date().toISOString();
      const nextStatus: ReportStatus =
        target.status === "menunggu_verifikasi" || target.status === "terverifikasi"
          ? "menunggu_petugas"
          : target.status;

      const nextReports = reports.map((r) => {
        if (r.id !== reportId) return r;
        return {
          ...r,
          status: nextStatus,
          assignedOfficerId: currentUser.id,
          assignedOfficerName: currentUser.name,
          updatedAt: now,
          assignment: {
            id: r.assignment?.id || `asg-${Date.now()}`,
            reportId,
            officerUserId: currentUser.id,
            officerName: currentUser.name,
            assignedAt: now,
          },
          statusHistories: [
            ...r.statusHistories,
            {
              id: `hist-${Date.now()}`,
              reportId,
              status: nextStatus,
              changedByUserId: currentUser.id,
              changedByName: currentUser.name,
              changedByRole: currentUser.role,
              note: `Tugas diambil oleh petugas ${currentUser.name}.`,
              createdAt: now,
            },
          ],
        };
      });
      setReports(nextReports);
      storageService.saveReports(nextReports);

      pushNotification({
        userId: target.reporterId,
        targetRole: "masyarakat",
        reportId: target.id,
        ticketNumber: target.ticketNumber,
        title: "Petugas Ditugaskan",
        message: `${currentUser.name} telah mengambil tugas penanganan ${target.ticketNumber}.`,
      });
      showToast(`Tugas ${target.ticketNumber} berhasil diambil.`, "success");
      return { ok: true };
    },
    [currentUser, reports, pushNotification, showToast]
  );

  const assignOfficer = useCallback(
    (reportId: string, officerUserId: string) => {
      if (!currentUser || currentUser.role !== "admin") {
        return { ok: false, error: "Hanya Administrator yang dapat menugaskan petugas lain." };
      }
      const officer = users.find((u) => u.id === officerUserId && u.role === "petugas");
      const target = reports.find((r) => r.id === reportId);
      if (!officer || !target) {
        return { ok: false, error: "Petugas atau laporan tidak ditemukan." };
      }

      const now = new Date().toISOString();
      const nextReports = reports.map((r) => {
        if (r.id !== reportId) return r;
        return {
          ...r,
          status: r.status === "menunggu_verifikasi" ? "menunggu_petugas" : r.status,
          assignedOfficerId: officer.id,
          assignedOfficerName: officer.name,
          updatedAt: now,
          assignment: {
            id: r.assignment?.id || `asg-${Date.now()}`,
            reportId,
            officerUserId: officer.id,
            officerName: officer.name,
            assignedAt: now,
          },
          statusHistories: [
            ...r.statusHistories,
            {
              id: `hist-${Date.now()}`,
              reportId,
              status: r.status === "menunggu_verifikasi" ? "menunggu_petugas" : r.status,
              changedByUserId: currentUser.id,
              changedByName: currentUser.name,
              changedByRole: currentUser.role,
              note: `Administrator menugaskan ${officer.name}.`,
              createdAt: now,
            },
          ],
        };
      });
      setReports(nextReports);
      storageService.saveReports(nextReports);

      pushNotification({
        userId: officer.id,
        targetRole: "petugas",
        reportId: target.id,
        ticketNumber: target.ticketNumber,
        title: "Penugasan Baru dari Admin",
        message: `Anda ditugaskan menangani ${target.ticketNumber} di ${target.districtName}.`,
      });
      showToast(`Petugas ${officer.name} berhasil ditugaskan.`, "success");
      return { ok: true };
    },
    [currentUser, users, reports, pushNotification, showToast]
  );

  const startHandlingReport = useCallback(
    (reportId: string, note: string, beforeImageUrl?: string) => {
      if (!currentUser) return { ok: false, error: "Sesi tidak valid." };
      const target = reports.find((r) => r.id === reportId);
      if (!target) return { ok: false, error: "Laporan tidak ditemukan." };

      if (
        currentUser.role !== "admin" &&
        target.assignedOfficerId &&
        target.assignedOfficerId !== currentUser.id
      ) {
        return {
          ok: false,
          error: `Laporan ini sedang ditugaskan kepada ${target.assignedOfficerName}. Anda tidak memiliki izin mengubahnya.`,
        };
      }

      const now = new Date().toISOString();
      const nextReports = reports.map((r) => {
        if (r.id !== reportId) return r;
        const images = beforeImageUrl
          ? [
              ...r.images,
              {
                id: `img-${Date.now()}`,
                reportId,
                imageUrl: beforeImageUrl,
                stage: "sebelum" as const,
                uploadedBy: currentUser.name,
                uploadedAt: now,
              },
            ]
          : r.images;

        return {
          ...r,
          status: "sedang_ditangani" as const,
          assignedOfficerId: r.assignedOfficerId || currentUser.id,
          assignedOfficerName: r.assignedOfficerName || currentUser.name,
          updatedAt: now,
          images,
          assignment: {
            id: r.assignment?.id || `asg-${Date.now()}`,
            reportId,
            officerUserId: r.assignedOfficerId || currentUser.id,
            officerName: r.assignedOfficerName || currentUser.name,
            assignedAt: r.assignment?.assignedAt || now,
            startedAt: now,
            officerNotes: note || r.assignment?.officerNotes,
          },
          statusHistories: [
            ...r.statusHistories,
            {
              id: `hist-${Date.now()}`,
              reportId,
              status: "sedang_ditangani" as const,
              changedByUserId: currentUser.id,
              changedByName: currentUser.name,
              changedByRole: currentUser.role,
              note: note || "Petugas memulai penanganan di lokasi.",
              createdAt: now,
            },
          ],
        };
      });

      setReports(nextReports);
      storageService.saveReports(nextReports);
      pushNotification({
        userId: target.reporterId,
        targetRole: "masyarakat",
        reportId: target.id,
        ticketNumber: target.ticketNumber,
        title: "Penanganan Dimulai",
        message: `${currentUser.name} sedang menangani laporan ${target.ticketNumber}.`,
      });
      showToast(`Penanganan ${target.ticketNumber} dimulai.`, "success");
      return { ok: true };
    },
    [currentUser, reports, pushNotification, showToast]
  );

  const completeReportTask = useCallback(
    (reportId: string, note: string, afterImageUrl?: string) => {
      if (!currentUser) return { ok: false, error: "Sesi tidak valid." };
      const target = reports.find((r) => r.id === reportId);
      if (!target) return { ok: false, error: "Laporan tidak ditemukan." };

      if (
        currentUser.role !== "admin" &&
        target.assignedOfficerId !== currentUser.id
      ) {
        return {
          ok: false,
          error: `Hanya petugas pemilik tugas (${target.assignedOfficerName || "belum diambil"}) atau Admin yang dapat menyelesaikan laporan ini.`,
        };
      }

      const now = new Date().toISOString();
      const nextReports = reports.map((r) => {
        if (r.id !== reportId) return r;
        const images = afterImageUrl
          ? [
              ...r.images,
              {
                id: `img-${Date.now()}`,
                reportId,
                imageUrl: afterImageUrl,
                stage: "sesudah" as const,
                uploadedBy: currentUser.name,
                uploadedAt: now,
              },
            ]
          : r.images;

        return {
          ...r,
          status: "selesai" as const,
          updatedAt: now,
          images,
          assignment: {
            id: r.assignment?.id || `asg-${Date.now()}`,
            reportId,
            officerUserId: r.assignedOfficerId || currentUser.id,
            officerName: r.assignedOfficerName || currentUser.name,
            assignedAt: r.assignment?.assignedAt || now,
            startedAt: r.assignment?.startedAt || now,
            completedAt: now,
            officerNotes: note || r.assignment?.officerNotes,
          },
          statusHistories: [
            ...r.statusHistories,
            {
              id: `hist-${Date.now()}`,
              reportId,
              status: "selesai" as const,
              changedByUserId: currentUser.id,
              changedByName: currentUser.name,
              changedByRole: currentUser.role,
              note: note || "Penanganan selesai dan lokasi telah diverifikasi.",
              createdAt: now,
            },
          ],
        };
      });

      setReports(nextReports);
      storageService.saveReports(nextReports);
      pushNotification({
        userId: target.reporterId,
        targetRole: "masyarakat",
        reportId: target.id,
        ticketNumber: target.ticketNumber,
        title: "Laporan Selesai Ditangani",
        message: `Tiket ${target.ticketNumber} telah selesai ditangani oleh ${currentUser.name}.`,
      });
      pushNotification({
        userId: "all",
        targetRole: "admin",
        reportId: target.id,
        ticketNumber: target.ticketNumber,
        title: "Tugas Selesai",
        message: `${target.ticketNumber} diselesaikan oleh ${currentUser.name}.`,
      });
      showToast(`Laporan ${target.ticketNumber} ditandai Selesai.`, "success");
      return { ok: true };
    },
    [currentUser, reports, pushNotification, showToast]
  );

  const deleteReport = useCallback(
    (reportId: string) => {
      if (!currentUser) return { ok: false, error: "Harap masuk terlebih dahulu." };
      const target = reports.find((r) => r.id === reportId);
      if (!target) return { ok: false, error: "Laporan tidak ditemukan." };
      const canDelete =
        currentUser.role === "admin" ||
        (target.reporterId === currentUser.id && target.status === "menunggu_verifikasi");
      if (!canDelete) {
        return {
          ok: false,
          error: "Anda hanya dapat menghapus laporan Anda sendiri yang belum diverifikasi.",
        };
      }
      const nextReports = reports.filter((r) => r.id !== reportId);
      setReports(nextReports);
      storageService.saveReports(nextReports);
      showToast(`Laporan ${target.ticketNumber} dihapus.`, "info");
      return { ok: true };
    },
    [currentUser, reports, showToast]
  );

  const upsertFloodAlert = useCallback(
    (input: {
      id?: string;
      title: string;
      districtId: string;
      level: FloodAlertLevel;
      waterCondition: string;
      safetyRecommendation: string;
      sourceType: DataSourceType;
      isActive: boolean;
    }) => {
      if (!currentUser || currentUser.role !== "admin") {
        return { ok: false, error: "Hanya Administrator yang dapat mengelola peringatan banjir." };
      }
      const district = DISTRICTS.find((d) => d.id === input.districtId);
      if (!district) return { ok: false, error: "Kecamatan tidak valid." };
      const now = new Date().toISOString();

      let nextAlerts: FloodAlert[];
      if (input.id) {
        nextAlerts = alerts.map((a) =>
          a.id === input.id
            ? {
                ...a,
                title: input.title,
                districtId: district.id,
                districtName: district.name,
                level: input.level,
                waterCondition: input.waterCondition,
                safetyRecommendation: input.safetyRecommendation,
                sourceType: input.sourceType,
                isActive: input.isActive,
                updatedBy: `${currentUser.name} (Admin)`,
                updatedAt: now,
              }
            : a
        );
      } else {
        const newAlert: FloodAlert = {
          id: `alt-${Date.now()}`,
          title: input.title,
          districtId: district.id,
          districtName: district.name,
          level: input.level,
          waterCondition: input.waterCondition,
          safetyRecommendation: input.safetyRecommendation,
          sourceType: input.sourceType,
          isActive: input.isActive,
          updatedBy: `${currentUser.name} (Admin)`,
          updatedAt: now,
        };
        nextAlerts = [newAlert, ...alerts];
      }

      setAlerts(nextAlerts);
      storageService.saveAlerts(nextAlerts);
      showToast("Informasi peringatan banjir berhasil disimpan.", "success");
      return { ok: true };
    },
    [currentUser, alerts, showToast]
  );

  const deleteFloodAlert = useCallback(
    (alertId: string) => {
      if (!currentUser || currentUser.role !== "admin") return;
      const nextAlerts = alerts.filter((a) => a.id !== alertId);
      setAlerts(nextAlerts);
      storageService.saveAlerts(nextAlerts);
      showToast("Peringatan banjir dihapus.", "info");
    },
    [currentUser, alerts, showToast]
  );

  const toggleUserStatus = useCallback(
    (userId: string) => {
      if (!currentUser || currentUser.role !== "admin") return;
      if (userId === currentUser.id) {
        showToast("Tidak dapat menonaktifkan akun Anda sendiri.", "error");
        return;
      }
      const next = users.map((u) => (u.id === userId ? { ...u, isActive: !u.isActive } : u));
      setUsers(next);
      storageService.saveUsers(next);
      showToast("Status akun pengguna diperbarui.", "success");
    },
    [currentUser, users, showToast]
  );

  const updateUserRole = useCallback(
    (userId: string, role: UserRole) => {
      if (!currentUser || currentUser.role !== "admin") return;
      const next = users.map((u) => (u.id === userId ? { ...u, role } : u));
      setUsers(next);
      storageService.saveUsers(next);
      if (role === "petugas" && !officers.some((o) => o.userId === userId)) {
        const targetUser = users.find((u) => u.id === userId);
        const newOfficer: OfficerProfile = {
          id: `off-${Date.now()}`,
          userId,
          badgeNumber: `ECO-SDA-${Math.floor(100 + Math.random() * 899)}`,
          unitName: "Tim Lapangan Terpadu",
          assignedDistrictIds: [targetUser?.districtId || "dist-sidoarjo"],
          isAvailable: true,
        };
        const nextOff = [...officers, newOfficer];
        setOfficers(nextOff);
        storageService.saveOfficers(nextOff);
      }
      showToast("Peran pengguna diperbarui.", "success");
    },
    [currentUser, users, officers, showToast]
  );

  const createOfficerAccount = useCallback(
    (input: {
      name: string;
      email: string;
      password: string;
      phone: string;
      districtId: string;
      unitName: string;
      badgeNumber: string;
    }) => {
      if (!currentUser || currentUser.role !== "admin") {
        return { ok: false, error: "Akses ditolak." };
      }
      const normEmail = input.email.trim().toLowerCase();
      if (users.some((u) => u.email.toLowerCase() === normEmail)) {
        return { ok: false, error: "Email sudah digunakan." };
      }
      const userId = `usr-petugas-${Date.now()}`;
      const newUser: User = {
        id: userId,
        name: input.name.trim(),
        email: normEmail,
        password: input.password,
        role: "petugas",
        phone: input.phone.trim(),
        districtId: input.districtId,
        isActive: true,
        createdAt: new Date().toISOString(),
      };
      const newOfficer: OfficerProfile = {
        id: `off-${Date.now()}`,
        userId,
        badgeNumber: input.badgeNumber.trim() || `DLH-SDA-${Math.floor(100 + Math.random() * 899)}`,
        unitName: input.unitName.trim() || "Tim Reaksi Cepat Lapangan",
        assignedDistrictIds: [input.districtId],
        isAvailable: true,
      };
      const nextUsers = [...users, newUser];
      const nextOfficers = [...officers, newOfficer];
      setUsers(nextUsers);
      setOfficers(nextOfficers);
      storageService.saveUsers(nextUsers);
      storageService.saveOfficers(nextOfficers);
      showToast(`Akun petugas ${newUser.name} berhasil ditambahkan.`, "success");
      return { ok: true };
    },
    [currentUser, users, officers, showToast]
  );

  const userNotifications = useMemo(() => {
    if (!currentUser) return [];
    return notifications.filter(
      (n) =>
        n.userId === currentUser.id ||
        (n.userId === "all" && (!n.targetRole || n.targetRole === currentUser.role))
    );
  }, [notifications, currentUser]);

  const unreadCount = useMemo(
    () => userNotifications.filter((n) => !n.isRead).length,
    [userNotifications]
  );

  const markNotificationRead = useCallback((id: string) => {
    setNotifications((prev) => {
      const next = prev.map((n) => (n.id === id ? { ...n, isRead: true } : n));
      storageService.saveNotifications(next);
      return next;
    });
  }, []);

  const markAllNotificationsRead = useCallback(() => {
    setNotifications((prev) => {
      const next = prev.map((n) => ({ ...n, isRead: true }));
      storageService.saveNotifications(next);
      return next;
    });
  }, []);

  const resetDemoState = useCallback(() => {
    storageService.resetDemoData();
    setUsers(storageService.getUsers());
    setOfficers(storageService.getOfficers());
    setReports(storageService.getReports());
    setAlerts(storageService.getAlerts());
    setNotifications(storageService.getNotifications());
    showToast("Data simulasi hackathon telah diatur ulang.", "info");
  }, [showToast]);

  const value: AppContextValue = {
    users,
    officers,
    reports,
    alerts,
    notifications,
    userNotifications,
    unreadCount,
    currentUser,
    toasts,
    showToast,
    dismissToast,
    login,
    register,
    logout,
    createReport,
    verifyReport,
    claimReportTask,
    assignOfficer,
    startHandlingReport,
    completeReportTask,
    deleteReport,
    upsertFloodAlert,
    deleteFloodAlert,
    toggleUserStatus,
    updateUserRole,
    createOfficerAccount,
    markNotificationRead,
    markAllNotificationsRead,
    resetDemoState,
  };

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error("useApp harus digunakan di dalam AppProvider.");
  return ctx;
}
