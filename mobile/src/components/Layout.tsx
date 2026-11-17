// App frame: header with the worker's name, bottom tab bar on phones, side rail on wide screens.
import { useState } from 'react';
import { NavLink, Outlet } from 'react-router-dom';
import { APP_NAME } from '../config';
import { useAuth } from '../lib/auth';
import { initials } from '../lib/format';
import { applyUpdate, isIos, isStandalone, promptInstall, useOnline, usePwa } from '../lib/pwa';
import { Icon, type IconName } from './Icon';
import { Sheet } from './ui';

const TABS: { to: string; label: string; icon: IconName; end?: boolean }[] = [
  { to: '/', label: 'Today', icon: 'punch', end: true },
  { to: '/calendar', label: 'Attendance', icon: 'calendar' },
  { to: '/leave', label: 'Leave', icon: 'leave' },
  { to: '/goals', label: 'Goals', icon: 'goals' },
];

export function Layout() {
  const { me, signOut, shared } = useAuth();
  const online = useOnline();
  const { canInstall, updateReady } = usePwa();
  const [menu, setMenu] = useState(false);
  const [iosHelp, setIosHelp] = useState(false);
  const showIosHint = !canInstall && isIos() && !isStandalone();

  return (
    <div className="shell">
      <a href="#main" className="skip-link">Skip to content</a>
      <header className="topbar">
        <div className="brand">
          <img src={`${import.meta.env.BASE_URL}icons/wordmark.png`} alt="ApoCorp" className="brand-logo" width={92} height={24} />
          <div className="brand-text">
            <span className="brand-name">{APP_NAME.replace(/^ApoCorp\s*/i, '') || APP_NAME}</span>
            {me?.company && <span className="brand-company">{me.company}</span>}
          </div>
        </div>
        <button type="button" className="avatar-btn" onClick={() => setMenu(true)} aria-label="My account">
          <span className="avatar">{initials(me?.full_name)}</span>
        </button>
      </header>

      <nav className="rail" aria-label="Main">
        {TABS.map((t) => (
          <NavLink key={t.to} to={t.to} end={t.end} className={({ isActive }) => `rail-link${isActive ? ' active' : ''}`}>
            <Icon name={t.icon} />
            <span>{t.label}</span>
          </NavLink>
        ))}
      </nav>

      <main id="main" className="content" tabIndex={-1}>
        {!online && (
          <div className="offline-bar" role="status"><Icon name="offline" size={18} /> You are offline — punching and saving need internet.</div>
        )}
        {updateReady && (
          <div className="update-bar" role="status">
            A new version is ready.
            <button type="button" onClick={applyUpdate}>Update now</button>
          </div>
        )}
        <Outlet />
      </main>

      <nav className="tabbar" aria-label="Main">
        {TABS.map((t) => (
          <NavLink key={t.to} to={t.to} end={t.end} className={({ isActive }) => `tab${isActive ? ' active' : ''}`}>
            <Icon name={t.icon} size={24} />
            <span>{t.label}</span>
          </NavLink>
        ))}
      </nav>

      <Sheet open={menu} title="My account" onClose={() => setMenu(false)}>
        <div className="account">
          <span className="avatar avatar-lg">{initials(me?.full_name)}</span>
          <div>
            <p className="account-name">{me?.full_name || me?.username}</p>
            <p className="muted">
              {me?.employee ? [me.employee.designation, me.employee.department].filter(Boolean).join(' · ') : me?.role_label}
            </p>
            {me?.employee && <p className="muted small">Employee code {me.employee.code}{me.employee.manager ? ` · Manager: ${me.employee.manager}` : ''}</p>}
          </div>
        </div>
        {shared && <p className="muted small">Shared phone: you will be signed out after 5 minutes without use.</p>}
        <div className="stack">
          {canInstall && (
            <button type="button" className="menu-item" onClick={() => { void promptInstall(); setMenu(false); }}>
              <Icon name="install" /> Install app on this phone
            </button>
          )}
          {showIosHint && (
            <button type="button" className="menu-item" onClick={() => setIosHelp((v) => !v)}>
              <Icon name="install" /> Add to Home Screen (iPhone)
            </button>
          )}
          {iosHelp && (
            <p className="muted small">In Safari tap the Share button, then “Add to Home Screen”.</p>
          )}
          <button type="button" className="menu-item menu-danger" onClick={() => { setMenu(false); void signOut(); }}>
            <Icon name="logout" /> Sign out
          </button>
        </div>
      </Sheet>
    </div>
  );
}
