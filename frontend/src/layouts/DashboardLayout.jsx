import { useState } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  Bell,
  ChevronDown,
  FileText,
  History,
  LayoutDashboard,
  LogOut,
  Menu,
  PlusCircle,
  Settings,
  Shield,
  User,
  X,
} from 'lucide-react';
import BrandLogo from '../components/BrandLogo';
import { useAppContext } from '../context/AppContext';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { resolveAssetUrl } from '../services/api';

const SIDEBAR_ITEMS = [
  { label: 'Overview', to: '/dashboard', icon: LayoutDashboard, end: true },
  {
    label: 'New Verification',
    to: '/dashboard/new-verification',
    icon: PlusCircle,
  },
  { label: 'Verification History', to: '/dashboard/history', icon: History },
  { label: 'Trust Reports', to: '/dashboard/reports', icon: FileText },
  { label: 'My Profile', to: '/dashboard/profile', icon: User },
  { label: 'Settings', to: '/dashboard/settings', icon: Settings },
];

const ROUTE_TITLES = {
  '/dashboard': 'Overview',
  '/dashboard/new-verification': 'New Verification',
  '/dashboard/history': 'Verification History',
  '/dashboard/reports': 'Trust Reports',
  '/dashboard/profile': 'My Profile',
  '/dashboard/settings': 'Settings',
  '/dashboard/admin': 'Admin Dashboard',
};

const DashboardLayout = () => {
  const { sidebarOpen, toggleSidebar, closeSidebar } = useAppContext();
  const { user, logout } = useAuth();
  const { addToast } = useToast();

  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [accountMenuOpen, setAccountMenuOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();

  const currentTitle = ROUTE_TITLES[location.pathname] || 'Dashboard';
  const avatarUrl = resolveAssetUrl(user?.profileImage);
  const initials = (user?.fullName || 'U')
    .split(' ')
    .map((part) => part[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  const handleLogout = async () => {
    closeSidebar();
    setAccountMenuOpen(false);
    await logout();
    addToast({
      type: 'info',
      title: 'Logged Out',
      message: 'Your session has been securely terminated.',
    });
    navigate('/login', { replace: true });
  };

  return (
    <div className="flex min-h-screen bg-clarivo-bg text-clarivo-text">
      {/* Mobile Backdrop */}
      {sidebarOpen && (
        <div
          onClick={closeSidebar}
          className="fixed inset-0 z-40 bg-black/60 backdrop-blur-sm lg:hidden"
          aria-hidden="true"
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-72 flex-col border-r border-clarivo-border bg-clarivo-sidebar transition-transform duration-300 lg:static lg:translate-x-0 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex items-center justify-between border-b border-clarivo-border px-5 py-5">
          <BrandLogo to="/dashboard" showTagline />
          <button
            type="button"
            onClick={closeSidebar}
            className="rounded-lg p-1.5 text-clarivo-muted hover:text-clarivo-text lg:hidden"
            aria-label="Close sidebar"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <nav className="flex-1 space-y-1.5 px-3 py-5" aria-label="Dashboard">
          {SIDEBAR_ITEMS.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                onClick={closeSidebar}
                className={({ isActive }) =>
                  `flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-all duration-200 ${
                    isActive
                      ? 'bg-clarivo-darkPurple text-clarivo-text border border-clarivo-violet/50 shadow-neon-purple'
                      : 'text-clarivo-muted hover:bg-clarivo-surface/70 hover:text-clarivo-text border border-transparent'
                  }`
                }
              >
                <Icon className="h-4 w-4 shrink-0 text-clarivo-cyan" />
                <span>{item.label}</span>
              </NavLink>
            );
          })}

          {user?.role === 'admin' && (
            <NavLink
              to="/dashboard/admin"
              onClick={closeSidebar}
              className={({ isActive }) =>
                `flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-all duration-200 ${
                  isActive
                    ? 'bg-clarivo-darkPurple text-clarivo-text border border-clarivo-violet/50 shadow-neon-purple'
                    : 'text-clarivo-muted hover:bg-clarivo-surface/70 hover:text-clarivo-text border border-transparent'
                }`
              }
            >
              <Shield className="h-4 w-4 shrink-0 text-clarivo-violet" />
              <span>Admin Dashboard</span>
            </NavLink>
          )}
        </nav>

        <div className="border-t border-clarivo-border p-3">
          <button
            type="button"
            onClick={handleLogout}
            className="flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium text-clarivo-muted transition-colors hover:bg-clarivo-darkPurple/60 hover:text-clarivo-text"
          >
            <LogOut className="h-4 w-4 text-clarivo-violet" />
            <span>Logout</span>
          </button>
        </div>
      </aside>

      {/* Main Content Shell */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top Navigation Bar */}
        <header className="sticky top-0 z-30 flex items-center justify-between border-b border-clarivo-border bg-clarivo-bg/85 px-4 py-3.5 backdrop-blur-lg sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={toggleSidebar}
              className="inline-flex items-center justify-center rounded-xl border border-clarivo-border bg-clarivo-surface p-2 text-clarivo-text lg:hidden hover:border-clarivo-cyan/60"
              aria-label="Open sidebar"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-clarivo-muted">
                CLARIVO Workspace
              </p>
              <h1 className="text-lg font-semibold text-clarivo-text">
                {currentTitle}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-3">
            {/* Notification Icon */}
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setNotificationsOpen((prev) => !prev);
                  setAccountMenuOpen(false);
                }}
                className="relative flex h-10 w-10 items-center justify-center rounded-xl border border-clarivo-border bg-clarivo-surface text-clarivo-muted transition-colors hover:border-clarivo-cyan/60 hover:text-clarivo-cyan"
                aria-label="Notifications"
                aria-expanded={notificationsOpen}
              >
                <Bell className="h-4 w-4" />
              </button>

              {notificationsOpen && (
                <div className="glass-card absolute right-0 mt-2 w-72 p-4 z-50 border-clarivo-border">
                  <div className="flex items-center justify-between border-b border-clarivo-border pb-2.5">
                    <span className="text-xs font-semibold uppercase tracking-wider text-clarivo-text">
                      Notifications
                    </span>
                    <button
                      type="button"
                      onClick={() => setNotificationsOpen(false)}
                      className="text-xs text-clarivo-muted hover:text-clarivo-cyan"
                    >
                      Close
                    </button>
                  </div>
                  <p className="py-5 text-center text-xs text-clarivo-muted">
                    No notifications yet. Security and verification alerts will
                    appear here.
                  </p>
                </div>
              )}
            </div>

            {/* User Profile & Account Menu */}
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setAccountMenuOpen((prev) => !prev);
                  setNotificationsOpen(false);
                }}
                className="flex items-center gap-2.5 rounded-xl border border-clarivo-border bg-clarivo-surface px-3 py-1.5 transition-colors hover:border-clarivo-violet/60"
                aria-expanded={accountMenuOpen}
              >
                {avatarUrl ? (
                  <img
                    src={avatarUrl}
                    alt={user?.fullName || 'User avatar'}
                    className="h-8 w-8 rounded-lg object-cover border border-clarivo-border"
                  />
                ) : (
                  <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-clarivo-darkPurple text-xs font-semibold text-clarivo-cyan border border-clarivo-border">
                    {initials}
                  </div>
                )}
                <div className="hidden text-left sm:block">
                  <p className="max-w-[140px] truncate text-xs font-semibold text-clarivo-text">
                    {user?.fullName || 'User'}
                  </p>
                  <p className="text-[11px] capitalize text-clarivo-muted">
                    {user?.role || 'user'}
                  </p>
                </div>
                <ChevronDown className="h-3.5 w-3.5 text-clarivo-muted" />
              </button>

              {accountMenuOpen && (
                <div className="glass-card absolute right-0 mt-2 w-52 p-2 z-50 border-clarivo-border">
                  <div className="border-b border-clarivo-border px-3 py-2">
                    <p className="truncate text-xs font-semibold text-clarivo-text">
                      {user?.fullName}
                    </p>
                    <p className="truncate text-[11px] text-clarivo-muted">
                      {user?.email}
                    </p>
                  </div>
                  <div className="mt-1 space-y-1">
                    <button
                      type="button"
                      onClick={() => {
                        setAccountMenuOpen(false);
                        navigate('/dashboard/profile');
                      }}
                      className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-xs text-clarivo-muted transition-colors hover:bg-clarivo-darkPurple/60 hover:text-clarivo-text"
                    >
                      <User className="h-3.5 w-3.5 text-clarivo-cyan" />
                      My Profile
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setAccountMenuOpen(false);
                        navigate('/dashboard/settings');
                      }}
                      className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-xs text-clarivo-muted transition-colors hover:bg-clarivo-darkPurple/60 hover:text-clarivo-text"
                    >
                      <Settings className="h-3.5 w-3.5 text-clarivo-violet" />
                      Settings
                    </button>
                    <button
                      type="button"
                      onClick={handleLogout}
                      className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-xs text-red-300 transition-colors hover:bg-red-950/40"
                    >
                      <LogOut className="h-3.5 w-3.5" />
                      Logout
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Main Content Area */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8">
          <div className="mx-auto max-w-6xl">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
};

export default DashboardLayout;
