import {
  BarChart3,
  Bell,
  ChevronDown,
  ClipboardCheck,
  Droplets,
  FilePlus2,
  Home,
  LayoutDashboard,
  LogOut,
  Map,
  Menu,
  Recycle,
  RotateCcw,
  User as UserIcon,
  X,
} from "lucide-react";
import { useEffect, useState } from "react";
import { Link, NavLink, Outlet, useNavigate } from "react-router-dom";
import { useApp } from "../context/AppContext";
import { formatIndonesianDate, ROLE_LABELS } from "../utils/formatters";

function getGreeting(hour: number): string {
  if (hour < 11) return "Selamat pagi";
  if (hour < 15) return "Selamat siang";
  if (hour < 18) return "Selamat sore";
  return "Selamat malam";
}

export function DashboardLayout() {
  const navigate = useNavigate();
  const {
    currentUser,
    logout,
    userNotifications,
    unreadCount,
    markNotificationRead,
    markAllNotificationsRead,
    resetDemoState,
  } = useApp();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 30000);
    return () => clearInterval(timer);
  }, []);

  if (!currentUser) {
    return null;
  }

  const navItems = [
    { to: "/app", label: "Dashboard Utama", icon: LayoutDashboard, end: true },
    { to: "/app/lapor", label: "Lapor & Lacak Tiket", icon: FilePlus2, end: false },
    { to: "/app/sampah", label: "Manajemen Sampah", icon: Recycle, end: false },
    { to: "/app/banjir", label: "FloodWatch", icon: Droplets, end: false },
    { to: "/app/peta", label: "Peta Lingkungan", icon: Map, end: false },
    ...(currentUser.role === "petugas" || currentUser.role === "admin"
      ? [{ to: "/app/petugas", label: "Petugas Lapangan", icon: ClipboardCheck, end: false }]
      : []),
    ...(currentUser.role === "admin"
      ? [{ to: "/app/admin", label: "Analitik Admin", icon: BarChart3, end: false }]
      : []),
  ];

  const handleLogout = () => {
    logout();
    navigate("/");
  };

  const formattedNow = new Intl.DateTimeFormat("id-ID", {
    weekday: "long",
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(now);

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex">
      {/* Desktop Dark Command Sidebar */}
      <aside className="hidden lg:flex lg:flex-col lg:w-64 lg:shrink-0 bg-slate-900 text-slate-100 border-r border-slate-800 sticky top-0 h-screen">
        <div className="px-5 py-5 border-b border-slate-800">
          <Link to="/" className="text-base font-bold tracking-tight text-white block">
            Sidoarjo EcoRescue
          </Link>
          <p className="text-[11px] text-slate-400 mt-0.5">
            Pusat Kendali Lingkungan Daerah
          </p>
        </div>

        <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  `flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-sm font-medium transition-colors whitespace-nowrap ${
                    isActive
                      ? "bg-emerald-600 text-white"
                      : "text-slate-300 hover:bg-slate-800 hover:text-white"
                  }`
                }
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span className="truncate">{item.label}</span>
              </NavLink>
            );
          })}
        </nav>

        <div className="p-4 border-t border-slate-800 space-y-3">
          <div className="p-3 rounded-xl bg-slate-800/70 border border-slate-700/80 text-xs">
            <p className="font-semibold text-white truncate">{currentUser.name}</p>
            <p className="text-emerald-400 mt-0.5">{ROLE_LABELS[currentUser.role]}</p>
          </div>
          <Link
            to="/"
            className="flex items-center gap-2 px-3 py-2 rounded-lg text-xs text-slate-300 hover:bg-slate-800 hover:text-white transition-colors"
          >
            <Home className="w-3.5 h-3.5" />
            Halaman Depan Publik
          </Link>
        </div>
      </aside>

      {/* Mobile Drawer Sidebar */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-950/60"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="relative w-72 max-w-[80vw] bg-slate-900 text-slate-100 h-full flex flex-col z-10">
            <div className="px-5 py-4 border-b border-slate-800 flex items-center justify-between">
              <span className="font-bold text-white">Sidoarjo EcoRescue</span>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                aria-label="Tutup menu"
                className="p-1.5 rounded-lg text-slate-400 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
              {navItems.map((item) => {
                const Icon = item.icon;
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    end={item.end}
                    onClick={() => setMobileMenuOpen(false)}
                    className={({ isActive }) =>
                      `flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-sm font-medium ${
                        isActive
                          ? "bg-emerald-600 text-white"
                          : "text-slate-300 hover:bg-slate-800"
                      }`
                    }
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    <span>{item.label}</span>
                  </NavLink>
                );
              })}
            </nav>
            <div className="p-4 border-t border-slate-800">
              <button
                type="button"
                onClick={handleLogout}
                className="w-full flex items-center justify-center gap-2 py-2.5 rounded-lg bg-slate-800 text-slate-200 text-xs font-medium"
              >
                <LogOut className="w-4 h-4" />
                Keluar Akun
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* Main Content Shell */}
      <div className="flex-1 flex flex-col min-w-0 pb-16 lg:pb-0">
        {/* Top Header */}
        <header className="sticky top-0 z-20 bg-white border-b border-slate-200 px-4 sm:px-6 py-3 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Buka menu navigasi"
              className="lg:hidden p-2 rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-50"
            >
              <Menu className="w-4 h-4" />
            </button>
            <div className="min-w-0">
              <p className="text-sm font-semibold text-slate-900 truncate">
                {getGreeting(now.getHours())}, {currentUser.name}
              </p>
              <p className="text-xs text-slate-500 truncate tabular-nums">
                Kabupaten Sidoarjo, Jawa Timur · {formattedNow}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            {/* Notification Menu */}
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setNotifOpen((o) => !o);
                  setProfileOpen(false);
                }}
                aria-label="Notifikasi"
                className="relative p-2.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 cursor-pointer"
              >
                <Bell className="w-4 h-4" />
                {unreadCount > 0 && (
                  <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-rose-600 text-white text-[10px] font-bold flex items-center justify-center tabular-nums">
                    {unreadCount}
                  </span>
                )}
              </button>

              {notifOpen && (
                <div className="absolute right-0 mt-2 w-80 sm:w-96 bg-white rounded-xl border border-slate-200 shadow-xl z-40 overflow-hidden">
                  <div className="px-4 py-3 border-b border-slate-100 flex items-center justify-between">
                    <span className="text-xs font-bold text-slate-900">
                      Notifikasi ({unreadCount} belum dibaca)
                    </span>
                    {unreadCount > 0 && (
                      <button
                        type="button"
                        onClick={markAllNotificationsRead}
                        className="text-[11px] font-medium text-emerald-700 hover:underline cursor-pointer"
                      >
                        Tandai semua dibaca
                      </button>
                    )}
                  </div>
                  <div className="max-h-80 overflow-y-auto divide-y divide-slate-100">
                    {userNotifications.length === 0 ? (
                      <div className="p-6 text-center text-xs text-slate-500">
                        Belum ada notifikasi baru.
                      </div>
                    ) : (
                      userNotifications.slice(0, 10).map((n) => (
                        <button
                          key={n.id}
                          type="button"
                          onClick={() => {
                            markNotificationRead(n.id);
                            setNotifOpen(false);
                            if (n.ticketNumber) {
                              navigate(`/app/lapor?tiket=${encodeURIComponent(n.ticketNumber)}`);
                            }
                          }}
                          className={`w-full text-left p-3.5 hover:bg-slate-50 transition-colors cursor-pointer ${
                            !n.isRead ? "bg-emerald-50/40" : "bg-white"
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-semibold text-slate-900">
                              {n.title}
                            </span>
                            {!n.isRead && (
                              <span className="text-[10px] font-medium text-emerald-700">
                                Baru
                              </span>
                            )}
                          </div>
                          <p className="text-xs text-slate-600 mt-0.5 line-clamp-2">{n.message}</p>
                          <p className="text-[10px] text-slate-400 mt-1 tabular-nums">
                            {formatIndonesianDate(n.createdAt)}
                          </p>
                        </button>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Profile Dropdown */}
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setProfileOpen((o) => !o);
                  setNotifOpen(false);
                }}
                className="inline-flex items-center gap-2 px-3 py-2 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-medium text-slate-800 cursor-pointer"
              >
                <UserIcon className="w-4 h-4 text-emerald-600 shrink-0" />
                <span className="hidden sm:inline max-w-[120px] truncate">{currentUser.name}</span>
                <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
              </button>

              {profileOpen && (
                <div className="absolute right-0 mt-2 w-64 bg-white rounded-xl border border-slate-200 shadow-xl z-40 overflow-hidden">
                  <div className="p-3.5 border-b border-slate-100">
                    <p className="text-xs font-bold text-slate-900">{currentUser.name}</p>
                    <p className="text-[11px] text-slate-500">{currentUser.email}</p>
                    <p className="text-[11px] font-semibold text-emerald-700 mt-1">
                      Peran: {ROLE_LABELS[currentUser.role]}
                    </p>
                  </div>
                  <div className="p-1.5 space-y-0.5 text-xs">
                    <button
                      type="button"
                      onClick={() => {
                        resetDemoState();
                        setProfileOpen(false);
                      }}
                      className="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-slate-700 hover:bg-slate-50 cursor-pointer"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      Reset Data Simulasi Demo
                    </button>
                    <Link
                      to="/"
                      onClick={() => setProfileOpen(false)}
                      className="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-slate-700 hover:bg-slate-50"
                    >
                      <Home className="w-3.5 h-3.5" />
                      Lihat Landing Page
                    </Link>
                    <button
                      type="button"
                      onClick={handleLogout}
                      className="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-rose-700 hover:bg-rose-50 cursor-pointer"
                    >
                      <LogOut className="w-3.5 h-3.5" />
                      Keluar Akun
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Main Viewport */}
        <main className="flex-1 p-4 sm:p-6 max-w-[1440px] w-full mx-auto">
          <Outlet />
        </main>
      </div>

      {/* Mobile Bottom Navigation (Compact <= 15% viewport height) */}
      <nav className="fixed bottom-0 inset-x-0 z-30 lg:hidden bg-slate-900 text-slate-200 border-t border-slate-800 grid grid-cols-5 h-14">
        <NavLink
          to="/app"
          end
          className={({ isActive }) =>
            `flex flex-col items-center justify-center text-[10px] gap-0.5 ${
              isActive ? "text-emerald-400 font-semibold" : "text-slate-400"
            }`
          }
        >
          <LayoutDashboard className="w-4 h-4" />
          <span>Beranda</span>
        </NavLink>
        <NavLink
          to="/app/lapor"
          className={({ isActive }) =>
            `flex flex-col items-center justify-center text-[10px] gap-0.5 ${
              isActive ? "text-emerald-400 font-semibold" : "text-slate-400"
            }`
          }
        >
          <FilePlus2 className="w-4 h-4" />
          <span>Lapor</span>
        </NavLink>
        <NavLink
          to="/app/sampah"
          className={({ isActive }) =>
            `flex flex-col items-center justify-center text-[10px] gap-0.5 ${
              isActive ? "text-emerald-400 font-semibold" : "text-slate-400"
            }`
          }
        >
          <Recycle className="w-4 h-4" />
          <span>Sampah</span>
        </NavLink>
        <NavLink
          to="/app/banjir"
          className={({ isActive }) =>
            `flex flex-col items-center justify-center text-[10px] gap-0.5 ${
              isActive ? "text-sky-400 font-semibold" : "text-slate-400"
            }`
          }
        >
          <Droplets className="w-4 h-4" />
          <span>Banjir</span>
        </NavLink>
        <NavLink
          to="/app/peta"
          className={({ isActive }) =>
            `flex flex-col items-center justify-center text-[10px] gap-0.5 ${
              isActive ? "text-emerald-400 font-semibold" : "text-slate-400"
            }`
          }
        >
          <Map className="w-4 h-4" />
          <span>Peta</span>
        </NavLink>
      </nav>
    </div>
  );
}
