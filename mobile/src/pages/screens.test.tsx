// Screen tests: the whole app (router, sign-in, screens) driven like a worker would, against REAL answers saved from
// each HR backend by the contract test. Runs once per backend found in src/test/fixtures/.
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import App from '../App';
import { clearMemory } from '../lib/useApi';
import { BACKENDS, fixtures } from '../test/fixtures';
import { fakeServer, signedIn, type FakeServer } from '../test/http';

function stubGps(result: { lat: number; lng: number; accuracy?: number } | 'denied', permission: PermissionState = 'prompt') {
  Object.defineProperty(window, 'isSecureContext', { value: true, configurable: true });
  Object.defineProperty(navigator, 'geolocation', {
    configurable: true,
    value: {
      getCurrentPosition: (ok: PositionCallback, fail: PositionErrorCallback) => {
        if (result === 'denied') fail({ code: 1, message: 'denied' } as GeolocationPositionError);
        else ok({ coords: { latitude: result.lat, longitude: result.lng, accuracy: result.accuracy ?? 15 } } as GeolocationPosition);
      },
    },
  });
  Object.defineProperty(navigator, 'permissions', { configurable: true, value: { query: async () => ({ state: permission }) } });
}

function open(path: string) {
  window.history.pushState({}, '', path);
  return render(<App />);
}

beforeEach(() => {
  clearMemory();
  window.history.pushState({}, '', '/');
});

it('has saved answers from at least one backend', () => {
  expect(BACKENDS.length).toBeGreaterThan(0);
});

describe.each(BACKENDS)('with real answers from the %s HR backend', (backend) => {
  let f: ReturnType<typeof fixtures>;
  let s: FakeServer;

  beforeEach(() => {
    f = fixtures(backend);
    s = fakeServer();
    s.on('GET /api/hr/me/', { body: f.me });
  });

  function notPunchedHome(rule = 'OFFICE') {
    const home = f.home;
    Object.assign(home.attendance, { punched_in: false, punches: [], first_in: null, last_out: null, worked_minutes: 0, late_minutes: 0, status: null, status_label: 'Not punched in', punch_rule: rule });
    return home;
  }

  it('signs in and opens Today', async () => {
    s.on('POST /api/accounts/login/', { body: { access: 'A', refresh: 'R', tenant_id: '9', role: 'employee' } });
    s.on('GET /api/hr/home/', { body: notPunchedHome() });
    stubGps('denied');
    const user = userEvent.setup();
    open('/');
    await user.type(screen.getByLabelText('Company code'), 'hrdemo');
    await user.type(screen.getByLabelText('Username'), 'emp.neha');
    await user.type(screen.getByLabelText('Password'), 'Demo@12345');
    await user.click(screen.getByRole('button', { name: 'Sign in' }));
    expect(await screen.findByRole('heading', { name: new RegExp(f.me.employee.first_name) })).toBeInTheDocument();
    expect(await screen.findByRole('button', { name: /punch in/i })).toBeInTheDocument();
    expect(s.calls.find((c) => c.path === '/api/hr/me/')?.headers.get('X-Tenant-ID')).toBe('9');
  });

  it('punches in at the office with GPS and shows the server\'s answer', async () => {
    signedIn(f.me);
    const home = notPunchedHome('OFFICE');
    const office = home.attendance.office;
    s.on('GET /api/hr/home/', { body: home });
    s.on('POST /api/hr/attendance/punch/', { body: f.punch_ok });
    stubGps({ lat: office.lat, lng: office.lng, accuracy: 12 }, 'granted');
    const user = userEvent.setup();
    open('/');
    expect(await screen.findByText(new RegExp(`You are at ${office.name.slice(0, 8)}`))).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /punch in/i }));
    expect(await screen.findByText(f.punch_ok.detail)).toBeInTheDocument();
    const punch = s.calls.find((c) => c.path === '/api/hr/attendance/punch/');
    expect(punch?.body).toEqual({ kind: 'IN', lat: office.lat.toFixed(6), lng: office.lng.toFixed(6), accuracy: 12 });
  });

  it('shows the server\'s refusal when the worker is far from the office', async () => {
    signedIn(f.me);
    const home = notPunchedHome('OFFICE');
    s.on('GET /api/hr/home/', { body: home });
    s.on('POST /api/hr/attendance/punch/', { status: 400, body: f.punch_refused });
    stubGps({ lat: 19.07609, lng: 72.877426 }, 'granted');
    const user = userEvent.setup();
    open('/');
    expect(await screen.findByText(/move inside to punch/)).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /punch in/i }));
    expect(await screen.findByText(f.punch_refused.detail)).toBeInTheDocument();
  });

  it('does not send a punch without GPS when the office rule applies', async () => {
    signedIn(f.me);
    s.on('GET /api/hr/home/', { body: notPunchedHome('OFFICE') });
    stubGps('denied');
    const user = userEvent.setup();
    open('/');
    await user.click(await screen.findByRole('button', { name: /punch in/i }));
    expect(await screen.findByText(/need your location/)).toBeInTheDocument();
    expect(s.calls.some((c) => c.path === '/api/hr/attendance/punch/')).toBe(false);
  });

  it('asks before punching out', async () => {
    signedIn(f.me);
    const home = f.home_punched_in;
    home.attendance.punch_rule = 'ANYWHERE';
    s.on('GET /api/hr/home/', { body: home });
    s.on('POST /api/hr/attendance/punch/', { body: { ...f.punch_ok, detail: 'Punched out at 06:10 PM' } });
    stubGps('denied');
    const user = userEvent.setup();
    open('/');
    await user.click(await screen.findByRole('button', { name: /punch out/i }));
    const dialog = await screen.findByRole('dialog', { name: 'Punch out now?' });
    await user.click(within(dialog).getByRole('button', { name: 'Punch out' }));
    expect(await screen.findByText('Punched out at 06:10 PM')).toBeInTheDocument();
    expect(s.calls.find((c) => c.path === '/api/hr/attendance/punch/')?.body).toEqual({ kind: 'OUT' });  // "anywhere" rule: GPS failed → no location
  });

  it('hides the punch button when HR switched punching off', async () => {
    signedIn(f.me);
    const home = notPunchedHome('DISABLED');
    home.attendance.punch_rule_text = 'Your attendance is recorded by HR / the biometric machine';
    s.on('GET /api/hr/home/', { body: home });
    open('/');
    expect(await screen.findByText(/biometric machine/)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /punch in/i })).toBeNull();
  });

  it('draws the attendance calendar from the real month', async () => {
    signedIn(f.me);
    s.on('GET /api/hr/attendance/', { body: f.attendance });
    s.on('GET /api/hr/holidays/', { body: f.holidays || [] });
    s.on('GET /api/hr/leave/requests/', { body: f.leave_requests_month || [] });
    const user = userEvent.setup();
    open('/calendar');
    const [y, m] = f.me.today.split('-').map(Number);
    const monthName = new Date(y, m - 1, 1).toLocaleString('en-US', { month: 'long' });
    expect(await screen.findByRole('heading', { name: `${monthName} ${y}` })).toBeInTheDocument();
    await waitFor(() => expect(s.calls.some((c) => c.path === '/api/hr/attendance/')).toBe(true));
    const att = s.calls.find((c) => c.path === '/api/hr/attendance/')!;
    expect(att.search.get('from')).toBe(`${f.me.today.slice(0, 7)}-01`);
    expect(att.search.get('to')).toBe(f.me.today);
    // Every worked-out day shows up with the server's status in its label.
    const present = f.attendance.rows.filter((r: { status: string; late_minutes: number }) => ['P', 'OD', 'WFH'].includes(r.status));
    const legend = screen.getByRole('list', { name: 'This month' });
    await waitFor(() => expect(legend.textContent).toMatch(new RegExp(`Present ${present.length}(?!\\d)`)));
    // Tap the first worked-out day → details.
    const first = f.attendance.rows[0];
    const d = Number(first.date.slice(8, 10));
    const cell = screen.getAllByRole('button', { pressed: false }).find((b) => b.textContent === String(d) && b.getAttribute('aria-label')?.includes(String(y)));
    if (cell) {
      await user.click(cell);
      expect(cell).toHaveAttribute('aria-pressed', 'true');
    }
    // Back one month asks the server for that month.
    await user.click(screen.getByRole('button', { name: 'Previous month' }));
    await waitFor(() => expect(s.calls.filter((c) => c.path === '/api/hr/attendance/').length).toBe(2));
  });

  it('shows leave balances and requests, and applies for leave', async () => {
    signedIn(f.me);
    s.on('GET /api/hr/leave/balances/', { body: f.balances });
    s.on('GET /api/hr/leave/requests/', { body: f.leave_requests });
    s.on('POST /api/hr/leave/requests/preview/', { body: f.leave_preview });
    s.on('POST /api/hr/leave/requests/', { status: 201, body: f.leave_created });
    const user = userEvent.setup();
    open('/leave');
    const usable = f.balances.types.find((t: { applicable: boolean; unlimited: boolean }) => t.applicable && !t.unlimited);
    expect(await screen.findAllByText(usable.name)).not.toHaveLength(0);
    await user.click(screen.getByRole('link', { name: /apply for leave/i }));
    const select = await screen.findByLabelText('Leave type');
    await user.selectOptions(select, String(usable.leave_type));
    const from = screen.getByLabelText('From');
    await user.clear(from);
    await user.type(from, f.leave_created.start_date);
    expect(await screen.findByText(/This takes/)).toBeInTheDocument();
    await user.type(screen.getByLabelText('Reason'), 'Family function');
    await user.click(screen.getByRole('button', { name: 'Send request' }));
    await waitFor(() => expect(s.calls.some((c) => c.method === 'POST' && c.path === '/api/hr/leave/requests/')).toBe(true));
    expect(s.calls.find((c) => c.method === 'POST' && c.path === '/api/hr/leave/requests/')?.body).toEqual({
      leave_type: String(usable.leave_type), start_date: f.leave_created.start_date, end_date: f.leave_created.start_date, half: '', reason: 'Family function',
    });
    expect(await screen.findByText('Leave request sent to your manager.')).toBeInTheDocument();
  });

  it('cancels a waiting leave request', async () => {
    signedIn(f.me);
    s.on('GET /api/hr/leave/balances/', { body: f.balances });
    s.on('GET /api/hr/leave/requests/', { body: [f.leave_created] });
    s.on(`POST /api/hr/leave/requests/${f.leave_created.id}/cancel/`, { body: f.leave_cancelled });
    const user = userEvent.setup();
    open('/leave');
    await user.click(await screen.findByRole('button', { name: 'Cancel request' }));
    await user.click(within(await screen.findByRole('dialog')).getByRole('button', { name: 'Cancel leave' }));
    expect(await screen.findByText('Leave request cancelled.')).toBeInTheDocument();
  });

  it('lists my goals and opens one', async () => {
    signedIn(f.me);
    s.on('GET /api/hr/performance/goals/', { body: f.goals });
    s.on(`GET /api/hr/performance/goals/${f.goal_detail.id}/`, { body: f.goal_detail });
    const user = userEvent.setup();
    open('/goals');
    expect(await screen.findByText(f.goals[0].title)).toBeInTheDocument();
    expect(s.calls.find((c) => c.path === '/api/hr/performance/goals/')?.search.get('scope')).toBe('mine');
    await user.click(screen.getByText(f.goal_detail.title));
    expect(await screen.findByRole('heading', { name: f.goal_detail.title })).toBeInTheDocument();
    expect(screen.getByText('Updates')).toBeInTheDocument();
  });
});

describe('session safety', () => {
  it('goes back to sign-in when the server ends the session', async () => {
    const f = fixtures(BACKENDS[0]);
    const s = fakeServer();
    signedIn(f.me);
    s.on('GET /api/hr/me/', { status: 401, body: { detail: 'Token is invalid or expired' } });
    s.on('GET /api/hr/home/', { status: 401, body: { detail: 'Token is invalid or expired' } });
    s.on('POST /api/accounts/token/refresh/', { status: 401, body: { detail: 'expired' } });
    open('/');
    expect(await screen.findByText('Your session has ended. Please sign in again.')).toBeInTheDocument();
    expect(localStorage.getItem('apohr.access')).toBeNull();
  });

  it('a shared phone signs out after 5 idle minutes', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    const f = fixtures(BACKENDS[0]);
    const s = fakeServer();
    s.on('POST /api/accounts/login/', { body: { access: 'A', refresh: 'R', tenant_id: '9' } });
    s.on('POST /api/accounts/logout/', { body: {} });
    s.on('GET /api/hr/me/', { body: f.me });
    s.on('GET /api/hr/home/', { body: f.home });
    stubGps('denied');
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    open('/');
    await user.type(screen.getByLabelText('Company code'), 'hrdemo');
    await user.type(screen.getByLabelText('Username'), 'emp.neha');
    await user.type(screen.getByLabelText('Password'), 'Demo@12345');
    await user.click(screen.getByRole('checkbox', { name: /shared phone/i }));
    await user.click(screen.getByRole('button', { name: 'Sign in' }));
    await screen.findByRole('heading', { name: new RegExp(f.me.employee.first_name) });
    expect(sessionStorage.getItem('apohr.access')).toBe('A');
    expect(localStorage.getItem('apohr.access')).toBeNull();
    await vi.advanceTimersByTimeAsync(5 * 60 * 1000 + 50);
    expect(await screen.findByText(/Signed out after 5 minutes/)).toBeInTheDocument();
    expect(sessionStorage.getItem('apohr.access')).toBeNull();
    vi.useRealTimers();
  });
});
