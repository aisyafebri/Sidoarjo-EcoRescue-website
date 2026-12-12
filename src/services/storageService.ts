import {
  INITIAL_FLOOD_ALERTS,
  INITIAL_NOTIFICATIONS,
  INITIAL_OFFICERS,
  INITIAL_REPORTS,
  INITIAL_USERS,
} from "../data/sidoarjoSeed";
import {
  AppNotification,
  FloodAlert,
  OfficerProfile,
  Report,
  User,
} from "../types";

const STORAGE_KEYS = {
  USERS: "ecorescue_users_v1",
  OFFICERS: "ecorescue_officers_v1",
  REPORTS: "ecorescue_reports_v1",
  ALERTS: "ecorescue_alerts_v1",
  NOTIFICATIONS: "ecorescue_notifications_v1",
  SESSION: "ecorescue_session_user_id_v1",
};

function safeRead<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function safeWrite<T>(key: string, data: T): void {
  try {
    localStorage.setItem(key, JSON.stringify(data));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export const storageService = {
  initIfNeeded(): void {
    if (!localStorage.getItem(STORAGE_KEYS.USERS)) {
      safeWrite(STORAGE_KEYS.USERS, INITIAL_USERS);
    }
    if (!localStorage.getItem(STORAGE_KEYS.OFFICERS)) {
      safeWrite(STORAGE_KEYS.OFFICERS, INITIAL_OFFICERS);
    }
    if (!localStorage.getItem(STORAGE_KEYS.REPORTS)) {
      safeWrite(STORAGE_KEYS.REPORTS, INITIAL_REPORTS);
    }
    if (!localStorage.getItem(STORAGE_KEYS.ALERTS)) {
      safeWrite(STORAGE_KEYS.ALERTS, INITIAL_FLOOD_ALERTS);
    }
    if (!localStorage.getItem(STORAGE_KEYS.NOTIFICATIONS)) {
      safeWrite(STORAGE_KEYS.NOTIFICATIONS, INITIAL_NOTIFICATIONS);
    }
  },

  resetDemoData(): void {
    safeWrite(STORAGE_KEYS.USERS, INITIAL_USERS);
    safeWrite(STORAGE_KEYS.OFFICERS, INITIAL_OFFICERS);
    safeWrite(STORAGE_KEYS.REPORTS, INITIAL_REPORTS);
    safeWrite(STORAGE_KEYS.ALERTS, INITIAL_FLOOD_ALERTS);
    safeWrite(STORAGE_KEYS.NOTIFICATIONS, INITIAL_NOTIFICATIONS);
  },

  getUsers(): User[] {
    return safeRead(STORAGE_KEYS.USERS, INITIAL_USERS);
  },
  saveUsers(users: User[]): void {
    safeWrite(STORAGE_KEYS.USERS, users);
  },

  getOfficers(): OfficerProfile[] {
    return safeRead(STORAGE_KEYS.OFFICERS, INITIAL_OFFICERS);
  },
  saveOfficers(officers: OfficerProfile[]): void {
    safeWrite(STORAGE_KEYS.OFFICERS, officers);
  },

  getReports(): Report[] {
    return safeRead(STORAGE_KEYS.REPORTS, INITIAL_REPORTS);
  },
  saveReports(reports: Report[]): void {
    safeWrite(STORAGE_KEYS.REPORTS, reports);
  },

  getAlerts(): FloodAlert[] {
    return safeRead(STORAGE_KEYS.ALERTS, INITIAL_FLOOD_ALERTS);
  },
  saveAlerts(alerts: FloodAlert[]): void {
    safeWrite(STORAGE_KEYS.ALERTS, alerts);
  },

  getNotifications(): AppNotification[] {
    return safeRead(STORAGE_KEYS.NOTIFICATIONS, INITIAL_NOTIFICATIONS);
  },
  saveNotifications(notifications: AppNotification[]): void {
    safeWrite(STORAGE_KEYS.NOTIFICATIONS, notifications);
  },

  getSessionUserId(): string | null {
    return localStorage.getItem(STORAGE_KEYS.SESSION);
  },
  setSessionUserId(userId: string | null): void {
    if (userId) {
      localStorage.setItem(STORAGE_KEYS.SESSION, userId);
    } else {
      localStorage.removeItem(STORAGE_KEYS.SESSION);
    }
  },
};
