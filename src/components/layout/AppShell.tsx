import React, { useEffect, useMemo, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import {
  Activity,
  BarChart3,
  Bell,
  ChevronDown,
  ClipboardCheck,
  Database,
  Droplets,
  FileCheck2,
  LayoutDashboard,
  Menu,
  Moon,
  PanelLeftClose,
  PanelLeftOpen,
  Search,
  Settings,
  ShieldAlert,
  Sun,
  Truck,
  Users,
  X,
} from 'lucide-react';
import { useBloodStore } from '../../store/useBloodStore';
import { getRoleDefinition, hasPermission, ROLES } from '../../store/permissions';
import { BrandLogo } from '../common/BrandLogo';
import { Modal } from '../common/Modal';
import { ToastContainer } from '../common/ToastAndConfirm';
import { cn, formatDateTime } from '../../utils/format';
import type { ModuleKey } from '../../types/domain';

interface NavItem {
  to: string;
  label: string;
  module: ModuleKey;
  icon: React.ComponentType<{ className?: string }>;
  group: 'Overview' | 'Registry & Traceability' | 'Analytics & Admin';
}

const NAV_ITEMS: NavItem[] = [
  { to: '/', label: 'Dashboard', module: 'dashboard', icon: LayoutDashboard, group: 'Overview' },
  { to: '/donors', label: 'Donor Directory', module: 'donors', icon: Users, group: 'Registry & Traceability' },
  { to: '/donations', label: 'Donation Events', module: 'donations', icon: Droplets, group: 'Registry & Traceability' },
  { to: '/units', label: 'Unit Inventory', module: 'units', icon: Database, group: 'Registry & Traceability' },
  { to: '/reviews', label: 'Review & Hold Log', module: 'reviews', icon: ShieldAlert, group: 'Registry & Traceability' },
  { to: '/requests', label: 'Requests & Allocation', module: 'requests', icon: ClipboardCheck, group: 'Registry & Traceability' },
  { to: '/distributions', label: 'Distribution Audit', module: 'distributions', icon: Truck, group: 'Registry & Traceability' },
  { to: '/reports', label: 'Reports & Analytics', module: 'reports', icon: BarChart3, group: 'Analytics & Admin' },
  { to: '/settings', label: 'Settings', module: 'settings', icon: Settings, group: 'Analytics & Admin' },
];

export const AppShell: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const location = useLocation();
  const navigate = useNavigate();

  const activeRole = useBloodStore((s) => s.activeRole);
  const setActiveRole = useBloodStore((s) => s.setActiveRole);
  const theme = useBloodStore((s) => s.settings.theme);
  const toggleTheme = useBloodStore((s) => s.toggleTheme);
  const notifications = useBloodStore((s) => s.notifications);
  const markNotificationRead = useBloodStore((s) => s.markNotificationRead);
  const markAllNotificationsRead = useBloodStore((s) => s.markAllNotificationsRead);
  const donors = useBloodStore((s) => s.donors);
  const donations = useBloodStore((s) => s.donations);
  const units = useBloodStore((s) => s.units);
  const reviews = useBloodStore((s) => s.reviews);
  const requests = useBloodStore((s) => s.requests);
  const distributions = useBloodStore((s) => s.distributions);
  const pushToast = useBloodStore((s) => s.pushToast);

  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [notifOpen, setNotifOpen] = useState(false);
  const [roleOpen, setRoleOpen] = useState(false);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark');
  }, [theme]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen(true);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const unreadCount = notifications.filter((n) => !n.read).length;
  const currentRoleDef = getRoleDefinition(activeRole);
  const pendingHoldCount = units.filter((u) => !u.archived && u.status === 'hold').length;

  const searchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return [];
    const results: { type: string; label: string; sub: string; to: string }[] = [];
    for (const d of donors) {
      if (
        d.donorAlias.toLowerCase().includes(q) ||
        d.referenceId.toLowerCase().includes(q) ||
        d.donorReference.toLowerCase().includes(q)
      ) {
        results.push({ type: 'Donor', label: `${d.referenceId} — ${d.donorAlias}`, sub: d.eligibilityStatus, to: `/donors/${d.id}` });
      }
    }
    for (const d of donations) {
      if (
        d.referenceId.toLowerCase().includes(q) ||
        d.donationReference.toLowerCase().includes(q) ||
        d.groupLabel.toLowerCase().includes(q)
      ) {
        results.push({ type: 'Donation', label: `${d.referenceId} — ${d.donationReference}`, sub: `${d.groupLabel} • ${d.volumeMl} mL`, to: `/donations/${d.id}` });
      }
    }
    for (const u of units) {
      if (
        u.unitId.toLowerCase().includes(q) ||
        u.referenceId.toLowerCase().includes(q) ||
        u.groupLabel.toLowerCase().includes(q)
      ) {
        results.push({ type: 'Unit', label: `${u.unitId} (${u.referenceId})`, sub: `${u.groupLabel} • ${u.componentLabel} • ${u.status}`, to: `/units/${u.id}` });
      }
    }
    for (const r of reviews) {
      if (r.referenceId.toLowerCase().includes(q) || r.holdReason.toLowerCase().includes(q)) {
        results.push({ type: 'Review', label: r.referenceId, sub: r.holdReason, to: `/reviews/${r.id}` });
      }
    }
    for (const r of requests) {
      if (
        r.referenceId.toLowerCase().includes(q) ||
        r.requestId.toLowerCase().includes(q) ||
        r.requiredGroupLabel.toLowerCase().includes(q)
      ) {
        results.push({ type: 'Request', label: `${r.referenceId} — ${r.requestId}`, sub: `${r.requiredGroupLabel} • ${r.status}`, to: `/requests/${r.id}` });
      }
    }
    for (const d of distributions) {
      if (
        d.referenceId.toLowerCase().includes(q) ||
        d.receiverAlias.toLowerCase().includes(q) ||
        d.receiptRecord.toLowerCase().includes(q)
      ) {
        results.push({ type: 'Distribution', label: `${d.referenceId} — ${d.receiptRecord}`, sub: d.receiverAlias, to: `/distributions/${d.id}` });
      }
    }
    return results.slice(0, 18);
  }, [searchQuery, donors, donations, units, reviews, requests, distributions]);

  const currentNav = NAV_ITEMS.find((item) =>
    item.to === '/' ? location.pathname === '/' : location.pathname.startsWith(item.to)
  );

  const groupedNav = useMemo(() => {
    const groups: { name: string; items: NavItem[] }[] = [
      { name: 'Overview', items: [] },
      { name: 'Registry & Traceability', items: [] },
      { name: 'Analytics & Admin', items: [] },
    ];
    for (const item of NAV_ITEMS) {
      if (item.module === 'settings' && !hasPermission(activeRole, 'settings', 'read')) {
        continue;
      }
      const g = groups.find((x) => x.name === item.group);
      g?.items.push(item);
    }
    return groups.filter((g) => g.items.length > 0);
  }, [activeRole]);

  const renderSidebarContent = (isMobile = false) => (
    <div className="flex h-full flex-col">
      <div className="flex h-15 items-center justify-between border-b border-slate-200 px-3.5 dark:border-slate-800">
        <Link to="/" onClick={() => setMobileOpen(false)} className="min-w-0">
          <BrandLogo collapsed={!isMobile && collapsed} />
        </Link>
        {isMobile ? (
          <button
            type="button"
            onClick={() => setMobileOpen(false)}
            className="rounded-lg p-1 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
            aria-label="Close navigation menu"
          >
            <X className="h-5 w-5" />
          </button>
        ) : null}
      </div>

      <nav className="flex-1 space-y-5 overflow-y-auto px-2.5 py-4" aria-label="Primary navigation">
        {groupedNav.map((group) => (
          <div key={group.name}>
            {(!collapsed || isMobile) && (
              <div className="mb-1.5 px-2.5 text-[10px] font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                {group.name}
              </div>
            )}
            <div className="space-y-0.5">
              {group.items.map((item) => {
                const Icon = item.icon;
                const badge = item.module === 'reviews' && pendingHoldCount > 0 ? pendingHoldCount : null;
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    end={item.to === '/'}
                    onClick={() => setMobileOpen(false)}
                    title={!isMobile && collapsed ? item.label : undefined}
                    className={({ isActive }) =>
                      cn(
                        'group flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-[13px] font-medium transition-colors',
                        isActive
                          ? 'bg-burgundy-700 text-white shadow-xs'
                          : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white',
                        !isMobile && collapsed && 'justify-center px-2'
                      )
                    }
                  >
                    <Icon className="h-4 w-4 shrink-0" />
                    {(!collapsed || isMobile) && (
                      <>
                        <span className="flex-1 truncate">{item.label}</span>
                        {badge !== null && (
                          <span className="rounded-full bg-amber-100 px-1.5 py-0.5 text-[10px] font-semibold text-amber-800 group-[.bg-burgundy-700]:bg-white/20 group-[.bg-burgundy-700]:text-white dark:bg-amber-900/50 dark:text-amber-300">
                            {badge}
                          </span>
                        )}
                      </>
                    )}
                  </NavLink>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      {/* Subtle Branding & Collapse */}
      <div className="border-t border-slate-200 p-3 dark:border-slate-800">
        {(!collapsed || isMobile) && (
          <div className="mb-2 rounded-lg bg-burgundy-50/70 px-2.5 py-2 text-[10px] leading-snug text-burgundy-900 dark:bg-burgundy-950/30 dark:text-burgundy-200">
            <div className="flex items-center gap-1.5 font-semibold">
              <FileCheck2 className="h-3.5 w-3.5 text-burgundy-700 dark:text-burgundy-400" />
              Administrative Demo
            </div>
            <div className="mt-0.5 text-[10px] opacity-80">
              Synthetic data stored locally in browser. Not clinical software.
            </div>
          </div>
        )}
        <div className="flex items-center justify-between gap-1">
          {(!collapsed || isMobile) && (
            <a
              href="https://www.legendaryone.in"
              target="_blank"
              rel="noreferrer"
              className="truncate text-[10px] font-medium text-slate-400 hover:text-burgundy-700 dark:hover:text-burgundy-400"
            >
              Powered by Legendary One
            </a>
          )}
          {!isMobile && (
            <button
              type="button"
              onClick={() => setCollapsed((c) => !c)}
              className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200"
              aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            >
              {collapsed ? <PanelLeftOpen className="h-4 w-4" /> : <PanelLeftClose className="h-4 w-4" />}
            </button>
          )}
        </div>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-[#F6F7F9] text-slate-900 dark:bg-[#0B1120] dark:text-slate-100">
      {/* Desktop Sidebar */}
      <aside
        className={cn(
          'no-print sticky top-0 hidden h-screen shrink-0 border-r border-slate-200 bg-white transition-all duration-200 lg:block dark:border-slate-800 dark:bg-slate-900',
          collapsed ? 'w-[68px]' : 'w-60'
        )}
      >
        {renderSidebarContent(false)}
      </aside>

      {/* Mobile Sidebar Drawer */}
      {mobileOpen && (
        <div className="no-print fixed inset-0 z-50 flex lg:hidden">
          <div className="fixed inset-0 bg-slate-950/50" onClick={() => setMobileOpen(false)} />
          <aside className="relative z-10 h-full w-64 bg-white shadow-xl dark:bg-slate-900">
            {renderSidebarContent(true)}
          </aside>
        </div>
      )}

      {/* Main Column */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Header */}
        <header className="no-print sticky top-0 z-30 flex h-15 items-center justify-between gap-3 border-b border-slate-200 bg-white/95 px-4 backdrop-blur-xs lg:px-6 dark:border-slate-800 dark:bg-slate-900/95">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 lg:hidden dark:hover:bg-slate-800"
              aria-label="Open menu"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="min-w-0">
              <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                <Link to="/" className="hover:text-burgundy-700 dark:hover:text-burgundy-400">
                  LEO BloodConnect
                </Link>
                {currentNav && currentNav.to !== '/' && (
                  <>
                    <span>/</span>
                    <span className="truncate font-medium text-slate-900 dark:text-white">
                      {currentNav.label}
                    </span>
                  </>
                )}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {/* Global Search Trigger */}
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs text-slate-500 hover:border-slate-300 hover:text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-400"
            >
              <Search className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Search records...</span>
              <kbd className="hidden rounded border border-slate-300 bg-white px-1 text-[10px] font-medium text-slate-500 sm:inline dark:border-slate-600 dark:bg-slate-900">
                Ctrl K
              </kbd>
            </button>

            <span className="hidden items-center gap-1 rounded-full border border-burgundy-200 bg-burgundy-50 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-burgundy-800 md:inline-flex dark:border-burgundy-800 dark:bg-burgundy-950/50 dark:text-burgundy-300">
              <Activity className="h-3 w-3" />
              Demo Mode
            </span>

            {/* Theme Toggle */}
            <button
              type="button"
              onClick={toggleTheme}
              aria-label="Toggle color theme"
              className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-800 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100"
            >
              {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>

            {/* Notifications */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setNotifOpen((v) => !v)}
                aria-label="Notifications"
                className="relative rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-800 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100"
              >
                <Bell className="h-4 w-4" />
                {unreadCount > 0 && (
                  <span className="absolute right-1 top-1 h-2 w-2 rounded-full bg-burgundy-600" />
                )}
              </button>
              {notifOpen && (
                <>
                  <div className="fixed inset-0 z-20" onClick={() => setNotifOpen(false)} />
                  <div className="absolute right-0 top-10 z-30 w-80 rounded-xl border border-slate-200 bg-white shadow-xl dark:border-slate-700 dark:bg-slate-900">
                    <div className="flex items-center justify-between border-b border-slate-200 px-3.5 py-2.5 dark:border-slate-800">
                      <span className="text-xs font-semibold text-slate-900 dark:text-white">
                        Alerts &amp; Work Queue ({unreadCount})
                      </span>
                      <button
                        type="button"
                        onClick={() => markAllNotificationsRead()}
                        className="text-[11px] font-medium text-burgundy-700 hover:underline dark:text-burgundy-400"
                      >
                        Mark all read
                      </button>
                    </div>
                    <div className="max-h-72 divide-y divide-slate-100 overflow-y-auto dark:divide-slate-800">
                      {notifications.length === 0 ? (
                        <div className="px-4 py-6 text-center text-xs text-slate-400">
                          No notifications.
                        </div>
                      ) : (
                        notifications.slice(0, 12).map((n) => (
                          <button
                            key={n.id}
                            type="button"
                            onClick={() => {
                              markNotificationRead(n.id);
                              setNotifOpen(false);
                              if (n.module === 'units' && n.entityId) navigate(`/units/${n.entityId}`);
                              else if (n.module === 'reviews') navigate('/reviews');
                              else if (n.module === 'requests') navigate('/requests');
                              else if (n.module === 'distributions') navigate('/distributions');
                            }}
                            className={cn(
                              'block w-full px-3.5 py-2.5 text-left transition-colors hover:bg-slate-50 dark:hover:bg-slate-800',
                              !n.read && 'bg-burgundy-50/40 dark:bg-burgundy-950/20'
                            )}
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-xs font-semibold text-slate-900 dark:text-white">
                                {n.title}
                              </span>
                              {!n.read && <span className="h-1.5 w-1.5 rounded-full bg-burgundy-600" />}
                            </div>
                            <div className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                              {n.message}
                            </div>
                            <div className="mt-1 text-[10px] text-slate-400">
                              {formatDateTime(n.timestamp)}
                            </div>
                          </button>
                        ))
                      )}
                    </div>
                  </div>
                </>
              )}
            </div>

            {/* Role Switcher */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setRoleOpen((v) => !v)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
              >
                <span className={cn('h-2 w-2 rounded-full', currentRoleDef.badgeColor.split(' ')[0])} />
                <span className="hidden max-w-[120px] truncate sm:inline">
                  {currentRoleDef.shortLabel}
                </span>
                <ChevronDown className="h-3 w-3 text-slate-400" />
              </button>
              {roleOpen && (
                <>
                  <div className="fixed inset-0 z-20" onClick={() => setRoleOpen(false)} />
                  <div className="absolute right-0 top-10 z-30 w-72 rounded-xl border border-slate-200 bg-white p-2 shadow-xl dark:border-slate-700 dark:bg-slate-900">
                    <div className="px-2 py-1 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                      Switch Demo Role (Simulated)
                    </div>
                    <div className="mt-1 space-y-0.5">
                      {ROLES.map((role) => (
                        <button
                          key={role.id}
                          type="button"
                          onClick={() => {
                            setActiveRole(role.id);
                            setRoleOpen(false);
                            pushToast({
                              title: `Switched to ${role.shortLabel}`,
                              description: 'Simulated frontend-only permissions applied.',
                              variant: 'info',
                            });
                          }}
                          className={cn(
                            'w-full rounded-lg px-2.5 py-2 text-left transition-colors',
                            role.id === activeRole
                              ? 'bg-burgundy-50 text-burgundy-900 dark:bg-burgundy-950/50 dark:text-burgundy-200'
                              : 'hover:bg-slate-50 dark:hover:bg-slate-800'
                          )}
                        >
                          <div className="flex items-center justify-between text-xs font-semibold">
                            <span>{role.label}</span>
                            {role.id === activeRole && (
                              <span className="text-[10px] text-burgundy-700 dark:text-burgundy-400">
                                Active
                              </span>
                            )}
                          </div>
                          <div className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                            {role.description}
                          </div>
                        </button>
                      ))}
                    </div>
                  </div>
                </>
              )}
            </div>
          </div>
        </header>

        {/* Page Content */}
        <main className="mx-auto w-full max-w-[1440px] flex-1 p-4 lg:p-6">{children}</main>
      </div>

      {/* Global Search Modal */}
      <Modal
        open={searchOpen}
        onClose={() => {
          setSearchOpen(false);
          setSearchQuery('');
        }}
        title="Global Record Search"
        description="Search across synthetic donors, donation events, unit IDs, reviews, requests and distribution audits."
        size="md"
      >
        <div className="relative mb-3">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            autoFocus
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Try: BLD-O+, Ananya, REQ-2026, COL-CHN..."
            className="w-full rounded-lg border border-slate-200 bg-slate-50 py-2 pl-9 pr-3 text-sm focus:border-burgundy-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-burgundy-500/15 dark:border-slate-700 dark:bg-slate-800"
          />
        </div>
        {searchQuery.trim() === '' ? (
          <div className="py-6 text-center text-xs text-slate-400">
            Start typing a reference code, alias, unit ID or group label.
          </div>
        ) : searchResults.length === 0 ? (
          <div className="py-6 text-center text-xs text-slate-400">
            No records matched &ldquo;{searchQuery}&rdquo;.
          </div>
        ) : (
          <div className="max-h-80 divide-y divide-slate-100 overflow-y-auto dark:divide-slate-800">
            {searchResults.map((res, idx) => (
              <button
                key={`${res.to}-${idx}`}
                type="button"
                onClick={() => {
                  navigate(res.to);
                  setSearchOpen(false);
                  setSearchQuery('');
                }}
                className="flex w-full items-center justify-between gap-3 px-2 py-2.5 text-left hover:bg-slate-50 dark:hover:bg-slate-800"
              >
                <div className="min-w-0">
                  <div className="truncate text-xs font-semibold text-slate-900 dark:text-white">
                    {res.label}
                  </div>
                  <div className="truncate text-[11px] text-slate-500 dark:text-slate-400">
                    {res.sub}
                  </div>
                </div>
                <span className="shrink-0 rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-medium text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                  {res.type}
                </span>
              </button>
            ))}
          </div>
        )}
      </Modal>

      <ToastContainer />
    </div>
  );
};
