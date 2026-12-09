import React, { useEffect, useRef, useState } from 'react';
import { Link, Navigate, NavLink, useLocation, useNavigate } from 'react-router-dom';
import {
  Bell,
  Camera,
  Crown,
  ChevronDown,
  ChevronRight,
  LogOut,
  Menu,
  X,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { UserRole } from '../types';
import { BrandLogo } from './BrandLogo';
import { ThemeToggle } from './ThemeToggle';
import { supabase } from '../lib/supabase';

export interface NavItem {
  label: string;
  to: string;
  icon: React.ComponentType<{ className?: string }>;
  badge?: number;
}

interface DashboardLayoutProps {
  role: UserRole;
  roleLabel: string;
  navItems: NavItem[];
  children: React.ReactNode;
}

export const DashboardLayout: React.FC<DashboardLayoutProps> = ({
  role,
  roleLabel,
  navItems,
  children,
}) => {
  const {
    session,
    logout,
    notifications,
    markNotificationRead,
    markAllNotificationsRead,
    activeStudent,
    updateStudentProfile,
    activeCompany,
    activeCollege,
  } = useApp();
  const navigate = useNavigate();
  const location = useLocation();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [avatarUrl, setAvatarUrl] = useState('');
  const [avatarUploading, setAvatarUploading] = useState(false);
  const [isProjectOwner, setIsProjectOwner] = useState(false);
  const [accessState, setAccessState] = useState<'checking' | 'allowed' | 'denied'>('checking');
  const avatarInputRef = useRef<HTMLInputElement>(null);
  const mobileNavRef = useRef<HTMLElement>(null);
  const mobileNavTriggerRef = useRef<HTMLButtonElement>(null);

  // Allow keyboard users to dismiss overlays and dropdowns consistently.
  useEffect(() => {
    const handleEscape = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      if (sidebarOpen) setSidebarOpen(false);
      if (notifOpen) setNotifOpen(false);
      if (userMenuOpen) setUserMenuOpen(false);
    };
    window.addEventListener('keydown', handleEscape);
    return () => window.removeEventListener('keydown', handleEscape);
  }, [sidebarOpen, notifOpen, userMenuOpen]);

  // Keep keyboard focus inside the mobile navigation while it is open, then return focus to its trigger.
  useEffect(() => {
    if (!sidebarOpen) return;
    const navigation = mobileNavRef.current;
    if (!navigation) return;
    const getFocusable = () => Array.from(navigation.querySelectorAll<HTMLElement>(
      'a[href], button:not([disabled]), input:not([disabled]), [tabindex]:not([tabindex="-1"])'
    ));
    getFocusable()[0]?.focus();
    const trapFocus = (event: KeyboardEvent) => {
      if (event.key !== 'Tab') return;
      const focusable = getFocusable();
      if (focusable.length === 0) {
        event.preventDefault();
        navigation.focus();
        return;
      }
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };
    navigation.addEventListener('keydown', trapFocus);
    return () => {
      navigation.removeEventListener('keydown', trapFocus);
      mobileNavTriggerRef.current?.focus();
    };
  }, [sidebarOpen]);

  // Every role workspace requires a real Supabase session whose profile role matches the route.
  // This blocks local/demo role impersonation and direct URL access without authentication.
  useEffect(() => {
    let active = true;
    setAccessState('checking');
    const verifyWorkspaceAccess = async () => {
      const { data: { user }, error: authError } = await supabase.auth.getUser();
      if (!active) return;
      if (authError || !user) { setAccessState('denied'); return; }
      const { data: profile, error: profileError } = await supabase
        .from('profiles').select('role, account_status').eq('id', user.id).maybeSingle();
      if (!active) return;
      if (profileError || profile?.role !== role || profile.account_status !== 'Active') {
        setAccessState('denied');
        return;
      }
      // On a page refresh, Supabase restores its session before AppContext finishes
      // loading the matching profile. Wait for that context session instead of
      // incorrectly redirecting a legitimate signed-in user.
      if (!session?.userId) {
        setAccessState('checking');
        return;
      }
      if (session.userId !== user.id || session.role !== role) {
        setAccessState('denied');
        return;
      }
      setAccessState('allowed');
    };
    void verifyWorkspaceAccess();
    return () => { active = false; };
  }, [role, session?.role, session?.userId]);

  useEffect(() => {
    let active = true;
    if (!session?.userId) { setAvatarUrl(''); return; }
    void supabase.from('profiles').select('avatar_url').eq('id', session.userId).maybeSingle()
      .then(({ data }) => { if (active) setAvatarUrl(data?.avatar_url || ''); });
    return () => { active = false; };
  }, [session?.userId]);

  useEffect(() => {
    let active = true;
    if (!session?.userId) { setIsProjectOwner(false); return; }
    void (supabase as any).rpc('is_project_owner').then(({ data, error }: { data: boolean | null; error: unknown }) => {
      if (active) setIsProjectOwner(!error && data === true);
    });
    return () => { active = false; };
  }, [session?.userId]);

  const handleAvatarChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file || !session?.userId) return;
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type) || file.size > 5 * 1024 * 1024) {
      window.alert('Choose a JPG, PNG or WEBP image under 5 MB.');
      return;
    }
    setAvatarUploading(true);
    try {
      const extension = file.type === 'image/jpeg' ? 'jpg' : file.type.split('/')[1];
      const path = session.userId + '/avatar-' + Date.now() + '.' + extension;
      const { error: uploadError } = await supabase.storage.from('profile-avatars').upload(path, file, { contentType: file.type, upsert: false });
      if (uploadError) throw uploadError;
      const { data } = supabase.storage.from('profile-avatars').getPublicUrl(path);
      const { error: profileError } = await (supabase as any).from('profiles').update({ avatar_url: data.publicUrl }).eq('id', session.userId);
      if (profileError) throw profileError;
      if (session.role === 'student') {
        updateStudentProfile(activeStudent.id, { avatarUrl: data.publicUrl });
      }
      setAvatarUrl(data.publicUrl);
      window.dispatchEvent(new CustomEvent('hirevia:avatar-updated', { detail: data.publicUrl }));
    } catch (error) {
      window.alert(error instanceof Error ? error.message : 'Could not update your profile picture.');
    } finally {
      setAvatarUploading(false);
    }
  };

  const roleNotifications = notifications.filter((n) => n.recipientRole === role);
  const unreadCount = roleNotifications.filter((n) => !n.read).length;

  const currentNav = navItems.find((item) => location.pathname === item.to) || navItems[0];

  const identity = (() => {
    if (role === 'student') {
      return {
        name: session?.role === 'student' ? session.name : activeStudent.name,
        subtitle: activeStudent.collegeName,
        avatar: avatarUrl,
        initials: activeStudent.name
          .split(' ')
          .map((n) => n[0])
          .join('')
          .slice(0, 2),
      };
    }
    if (role === 'recruiter') {
      return {
        name: session?.role === 'recruiter' ? session.name : activeCompany.recruiterName,
        subtitle: activeCompany.name,
        avatar: avatarUrl,
        initials: activeCompany.initials,
      };
    }
    if (role === 'college') {
      return {
        name: session?.role === 'college' ? session.name : activeCollege.coordinatorName,
        subtitle: activeCollege.shortName,
        avatar: avatarUrl,
        initials: activeCollege.shortName
          .split(' ')
          .map((w) => w[0])
          .join('')
          .slice(0, 2),
      };
    }
    return {
      name: roleLabel === 'Project Owner' ? (session?.name || 'Project Owner') : session?.role === 'admin' ? session.name : 'Platform Administrator',
      subtitle: roleLabel === 'Project Owner' ? (session?.email || 'Project governance') : session?.role === 'admin' ? session.email : 'Hirevia Operations',
      avatar: avatarUrl,
      initials: (roleLabel === 'Project Owner' ? (session?.name || 'Project Owner') : session?.role === 'admin' ? session.name : 'Admin').split(' ').map((part) => part[0]).join('').slice(0, 2).toUpperCase(),
    };
  })();

  const handleSignOut = () => {
    logout();
    setUserMenuOpen(false);
    navigate('/');
  };

  const renderSidebarLinks = () => (
    <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto" aria-label={`${roleLabel} navigation`}>
      {navItems.map((item) => {
        const Icon = item.icon;
        return (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.to === `/${role}`}
            onClick={() => setSidebarOpen(false)}
            className={({ isActive }) =>
              `flex items-center justify-between gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors whitespace-nowrap ${
                isActive ? '' : 'hover:opacity-90'
              }`
            }
            style={({ isActive }) => ({
              backgroundColor: isActive ? 'var(--accent-primary)' : 'transparent',
              color: isActive ? 'var(--accent-contrast)' : 'var(--text-secondary)',
              border: isActive ? '1px solid var(--accent-primary)' : '1px solid transparent',
            })}
          >
            <span className="flex items-center gap-3 min-w-0">
              <Icon className="w-4 h-4 shrink-0" />
              <span className="truncate">{item.label}</span>
            </span>
            {typeof item.badge === 'number' && item.badge > 0 && (
              <span
                className="font-mono tabular-nums text-xs font-bold px-1.5 py-0.5 rounded"
                style={{
                  backgroundColor: 'var(--accent-neon)',
                  color: 'var(--neon-contrast)',
                }}
              >
                {item.badge}
              </span>
            )}
          </NavLink>
        );
      })}
    </nav>
  );

  if (accessState === 'checking') {
    return <div className="min-h-screen grid place-items-center" style={{ backgroundColor: 'var(--bg-main)', color: 'var(--text-secondary)' }}>Verifying your account…</div>;
  }
  if (accessState === 'denied') return <Navigate to="/login" replace />;

  return (
    <div
      className="min-h-screen flex"
      style={{ backgroundColor: 'var(--bg-main)', color: 'var(--text-primary)' }}
    >
      <a href="#hirevia-main-content" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:rounded-lg focus:px-4 focus:py-3 focus:font-semibold" style={{ backgroundColor: "var(--accent-neon)", color: "var(--neon-contrast)" }}>
        Skip to main content
      </a>
      {/* Desktop Sidebar */}
      <aside
        className="hidden lg:flex lg:flex-col lg:w-64 lg:shrink-0 border-r sticky top-0 h-screen"
        style={{
          backgroundColor: 'var(--bg-sidebar)',
          borderColor: 'var(--border-color)',
        }}
      >
        <div
          className="h-16 px-5 flex items-center justify-between border-b shrink-0"
          style={{ borderColor: 'var(--border-color)' }}
        >
          <Link to="/" className="focus-visible:outline-2 rounded">
            <BrandLogo size="sm" />
          </Link>
          <span
            className="text-xs font-medium"
            style={{ color: 'var(--text-secondary)' }}
          >
            {roleLabel}
          </span>
        </div>

        {renderSidebarLinks()}

        <div
          className="p-4 border-t shrink-0"
          style={{ borderColor: 'var(--border-color)' }}
        >
          <p className="text-xs leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
            Workspace access is tied to your authenticated HireVia account.
          </p>
        </div>
      </aside>

      {/* Mobile Sidebar Overlay */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex" role="dialog" aria-modal="true" aria-label={`${roleLabel} navigation`}>
          <div
            className="fixed inset-0 bg-black/50"
            onClick={() => setSidebarOpen(false)}
            aria-hidden="true"
          />
          <aside
            ref={mobileNavRef}
            tabIndex={-1}
            id="hirevia-mobile-navigation"
            className="relative w-72 max-w-[82vw] h-full flex flex-col border-r z-10"
            style={{
              backgroundColor: 'var(--bg-sidebar)',
              borderColor: 'var(--border-color)',
            }}
          >
            <div
              className="h-16 px-5 flex items-center justify-between border-b"
              style={{ borderColor: 'var(--border-color)' }}
            >
              <Link to="/" onClick={() => setSidebarOpen(false)}>
                <BrandLogo size="sm" />
              </Link>
              <button
                type="button"
                onClick={() => setSidebarOpen(false)}
                aria-label="Close navigation menu"
                className="p-2 rounded-lg cursor-pointer"
                style={{ color: 'var(--text-secondary)' }}
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            {renderSidebarLinks()}
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Bar */}
        <header
          className="h-16 px-4 sm:px-6 flex items-center justify-between gap-4 border-b sticky top-0 z-30"
          style={{
            backgroundColor: 'var(--bg-secondary)',
            borderColor: 'var(--border-color)',
          }}
        >
          <div className="flex items-center gap-3 min-w-0">
            <button
              ref={mobileNavTriggerRef}
              type="button"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open navigation menu"
              aria-expanded={sidebarOpen}
              aria-controls="hirevia-mobile-navigation"
              className="lg:hidden p-2 rounded-lg border cursor-pointer"
              style={{
                borderColor: 'var(--border-color)',
                backgroundColor: 'var(--bg-card)',
                color: 'var(--text-primary)',
              }}
            >
              <Menu className="w-4 h-4" />
            </button>

            <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-xs sm:text-sm min-w-0">
              <span
                className="hidden sm:inline whitespace-nowrap"
                style={{ color: 'var(--text-secondary)' }}
              >
                {roleLabel}
              </span>
              <ChevronRight
                className="hidden sm:inline w-3.5 h-3.5 shrink-0"
                style={{ color: 'var(--text-secondary)' }}
              />
              <span
                className="font-semibold truncate"
                style={{ color: 'var(--text-primary)' }}
              >
                {currentNav.label}
              </span>
            </nav>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <ThemeToggle />

            {/* Notifications Dropdown */}
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setNotifOpen((prev) => !prev);
                  setUserMenuOpen(false);
                }}
                aria-label="Toggle notifications"
                aria-expanded={notifOpen}
                aria-controls="hirevia-notifications-panel"
                className="relative inline-flex items-center justify-center rounded-lg border p-2 transition-colors cursor-pointer"
                style={{
                  backgroundColor: 'var(--bg-card)',
                  borderColor: 'var(--border-color)',
                  color: 'var(--text-primary)',
                }}
              >
                <Bell className="w-4 h-4" />
                {unreadCount > 0 && (
                  <span
                    className="ml-1.5 font-mono tabular-nums text-[11px] font-bold"
                    style={{ color: 'var(--accent-primary)' }}
                  >
                    {unreadCount}
                  </span>
                )}
              </button>

              {notifOpen && (
                <div
                  id="hirevia-notifications-panel"
                  className="absolute right-0 mt-2 w-[min(24rem,calc(100vw-2rem))] rounded-xl border z-40 overflow-hidden"
                  style={{
                    backgroundColor: 'var(--bg-card)',
                    borderColor: 'var(--border-color)',
                    boxShadow: 'var(--shadow-elevated)',
                  }}
                >
                  <div
                    className="px-4 py-3 flex items-center justify-between border-b"
                    style={{ borderColor: 'var(--border-color)' }}
                  >
                    <span className="text-sm font-semibold">Notifications</span>
                    {unreadCount > 0 && (
                      <button
                        type="button"
                        onClick={() => markAllNotificationsRead(role)}
                        className="text-xs font-medium hover:underline cursor-pointer"
                        style={{ color: 'var(--accent-primary)' }}
                      >
                        Mark all read
                      </button>
                    )}
                  </div>
                  <div className="max-h-72 overflow-y-auto divide-y" style={{ borderColor: 'var(--border-color)' }}>
                    {roleNotifications.length === 0 ? (
                      <p className="p-4 text-xs" style={{ color: 'var(--text-secondary)' }}>
                        No notifications for this role yet.
                      </p>
                    ) : (
                      roleNotifications.slice(0, 6).map((n) => (
                        <button
                          key={n.id}
                          type="button"
                          onClick={() => markNotificationRead(n.id)}
                          className="w-full text-left px-4 py-3 transition-colors cursor-pointer block"
                          style={{
                            backgroundColor: n.read ? 'transparent' : 'var(--bg-secondary)',
                            borderColor: 'var(--border-color)',
                          }}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-semibold truncate">{n.title}</span>
                            <span
                              className="text-[11px] shrink-0"
                              style={{ color: 'var(--text-secondary)' }}
                            >
                              {n.timestamp}
                            </span>
                          </div>
                          <p
                            className="text-xs mt-1 line-clamp-2"
                            style={{ color: 'var(--text-secondary)' }}
                          >
                            {n.message}
                          </p>
                        </button>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Profile Menu */}
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setUserMenuOpen((prev) => !prev);
                  setNotifOpen(false);
                }}
                aria-label="Toggle account menu"
                aria-expanded={userMenuOpen}
                aria-controls="hirevia-account-menu"
                className="flex items-center gap-2.5 rounded-lg border px-2.5 py-1.5 transition-colors cursor-pointer"
                style={{
                  backgroundColor: 'var(--bg-card)',
                  borderColor: 'var(--border-color)',
                }}
              >
                {identity.avatar ? (
                  <img
                    src={identity.avatar}
                    alt={identity.name}
                    referrerPolicy="no-referrer"
                    className="w-6 h-6 rounded-md object-cover shrink-0"
                  />
                ) : (
                  <span
                    className="w-6 h-6 rounded-md flex items-center justify-center text-xs font-bold shrink-0"
                    style={{
                      backgroundColor: 'var(--accent-primary)',
                      color: 'var(--accent-contrast)',
                    }}
                  >
                    {identity.initials}
                  </span>
                )}
                <span className="hidden sm:block text-left max-w-[140px]">
                  <span className="block text-xs font-semibold truncate">{identity.name}</span>
                </span>
                <ChevronDown className="w-3.5 h-3.5 shrink-0" style={{ color: 'var(--text-secondary)' }} />
              </button>

              {userMenuOpen && (
                <div
                  id="hirevia-account-menu"
                  className="absolute right-0 mt-2 w-[min(16rem,calc(100vw-2rem))] rounded-xl border z-40 overflow-hidden"
                  style={{
                    backgroundColor: 'var(--bg-card)',
                    borderColor: 'var(--border-color)',
                    boxShadow: 'var(--shadow-elevated)',
                  }}
                >
                  <div className="px-4 py-3 border-b" style={{ borderColor: 'var(--border-color)' }}>
                    <p className="text-sm font-semibold truncate">{identity.name}</p>
                    <p className="text-xs truncate mt-0.5" style={{ color: 'var(--text-secondary)' }}>
                      {identity.subtitle}
                    </p>
                  </div>

                  <div className="px-3 py-2 border-b" style={{ borderColor: 'var(--border-color)' }}>
                    <input ref={avatarInputRef} type="file" accept="image/png,image/jpeg,image/webp" onChange={handleAvatarChange} className="hidden" />
                    <button type="button" disabled={avatarUploading} onClick={() => avatarInputRef.current?.click()} className="w-full flex items-center gap-2 rounded-lg px-2.5 py-2 text-xs font-semibold hover:opacity-80 disabled:opacity-50" style={{ color: 'var(--accent-primary)' }}>
                      <Camera className="w-3.5 h-3.5" />
                      {avatarUploading ? 'Uploading picture…' : avatarUrl ? 'Change profile picture' : 'Add profile picture'}
                    </button>
                  </div>
                  {isProjectOwner && (
                    <div className="p-2 border-b" style={{ borderColor: 'var(--border-color)' }}>
                      <Link to="/owner" onClick={() => setUserMenuOpen(false)} className="w-full flex items-center gap-2 rounded-lg px-2.5 py-2 text-xs font-semibold hover:opacity-80" style={{ color: 'var(--accent-primary)' }}>
                        <Crown className="w-3.5 h-3.5" /> Project Owner Workspace
                      </Link>
                    </div>
                  )}
                  <div className="p-2">
                    <button
                      type="button"
                      onClick={handleSignOut}
                      className="w-full flex items-center gap-2 px-2.5 py-2 rounded-lg text-xs font-medium cursor-pointer transition-colors"
                      style={{ color: 'var(--status-danger)' }}
                    >
                      <LogOut className="w-3.5 h-3.5" />
                      <span>Sign out</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Page Content */}
        <main id="hirevia-main-content" tabIndex={-1} className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1400px] w-full mx-auto outline-none">
          {children}
        </main>
      </div>
    </div>
  );
};
