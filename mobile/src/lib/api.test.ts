import { describe, expect, it, vi } from 'vitest';
import { fakeServer } from '../test/http';
import { ApiError, hr, login, logout, messageFrom, onSignedOut, query } from './api';
import { readSession } from './storage';

describe('messageFrom — one readable sentence from either backend', () => {
  it('reads the ERP login error ({"error": …})', () => {
    expect(messageFrom({ error: 'Invalid credentials' }, 400)).toBe('Invalid credentials');
  });
  it('reads the HR / standalone error ({"detail": …})', () => {
    expect(messageFrom({ detail: 'You punched less than a minute ago.' }, 400)).toBe('You punched less than a minute ago.');
  });
  it('reads field errors', () => {
    expect(messageFrom({ due_date: ['The due date is before the start date.'] }, 400)).toBe('due date: The due date is before the start date.');
    expect(messageFrom({ non_field_errors: ['Nope'] }, 400)).toBe('Nope');
  });
  it('never shows server HTML or crash pages', () => {
    expect(messageFrom('<!DOCTYPE html><h1>Server Error</h1>', 500)).toMatch(/HR server had a problem/);
    expect(messageFrom('<html>bad gateway</html>', 400)).toBe('Request failed (400).');
  });
});

describe('request', () => {
  it('sends the token and company id the HR API needs', async () => {
    const s = fakeServer();
    localStorage.setItem('apohr.access', 'AAA');
    localStorage.setItem('apohr.tenant', '42');
    s.on('GET /api/hr/me/', { body: { ok: true } });
    await hr.get('me/');
    expect(s.calls[0].headers.get('Authorization')).toBe('Bearer AAA');
    expect(s.calls[0].headers.get('X-Tenant-ID')).toBe('42');
  });

  it('builds query strings and skips empty values', () => {
    expect(query({ scope: 'mine', from: '2026-11-01', to: '', x: undefined, y: null })).toBe('?scope=mine&from=2026-11-01');
    expect(query({})).toBe('');
  });

  it('turns a server refusal into an ApiError with the server message', async () => {
    const s = fakeServer();
    s.on('POST /api/hr/attendance/punch/', { status: 400, body: { detail: 'You are 4.2 km away from Pune HQ.' } });
    await expect(hr.post('attendance/punch/', { kind: 'IN' })).rejects.toMatchObject({ status: 400, message: 'You are 4.2 km away from Pune HQ.' });
  });

  it('standalone HR: refreshes an expired token once and repeats the request', async () => {
    const s = fakeServer();
    localStorage.setItem('apohr.access', 'OLD');
    localStorage.setItem('apohr.refresh', 'R1');
    s.on('GET /api/hr/home/', ({ headers }) => (headers.get('Authorization') === 'Bearer NEW' ? { body: { fine: 1 } } : { status: 401, body: { detail: 'expired' } }));
    s.on('POST /api/accounts/token/refresh/', { body: { access: 'NEW' } });
    await expect(hr.get('home/')).resolves.toEqual({ fine: 1 });
    expect(readSession('access')).toBe('NEW');
  });

  it('ERP (no refresh endpoint): an expired sign-in ends the session and tells the app', async () => {
    const s = fakeServer();
    localStorage.setItem('apohr.access', 'OLD');
    localStorage.setItem('apohr.refresh', 'R1');
    localStorage.setItem('apohr.tenant', '1');
    s.on('GET /api/hr/home/', { status: 401, body: { detail: 'Token is invalid or expired' } });
    const listener = vi.fn();
    const stop = onSignedOut(listener);
    await expect(hr.get('home/')).rejects.toMatchObject({ status: 401 });
    expect(listener).toHaveBeenCalledOnce();
    expect(readSession('access')).toBeNull();
    expect(readSession('tenant')).toBeNull();
    stop();
  });

  it('explains when the server cannot be reached', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('Failed to fetch')));
    await expect(hr.get('me/')).rejects.toThrow(/Cannot reach the HR server|offline/);
  });
});

describe('login / logout', () => {
  it('keeps the sign-in on a personal phone (localStorage)', async () => {
    const s = fakeServer();
    s.on('POST /api/accounts/login/', { body: { access: 'A', refresh: 'R', tenant_id: 'T-1', role: 'employee' } });
    await login(' hrdemo ', ' emp.neha ', 'secret', 'device');
    expect(s.calls[0].body).toEqual({ company_code: 'hrdemo', username: 'emp.neha', password: 'secret' });
    expect(localStorage.getItem('apohr.access')).toBe('A');
    expect(sessionStorage.getItem('apohr.access')).toBeNull();
  });

  it('keeps the sign-in only for this tab on a shared phone (sessionStorage)', async () => {
    const s = fakeServer();
    s.on('POST /api/accounts/login/', { body: { access: 'A', refresh: 'R', tenant_id: 'T-1' } });
    await login('hrdemo', 'emp.neha', 'secret', 'shared');
    expect(sessionStorage.getItem('apohr.access')).toBe('A');
    expect(localStorage.getItem('apohr.access')).toBeNull();
  });

  it('shows the ERP\'s wrong-password message', async () => {
    const s = fakeServer();
    s.on('POST /api/accounts/login/', { status: 400, body: { error: 'Invalid credentials' } });
    await expect(login('hrdemo', 'x', 'y', 'device')).rejects.toThrow('Invalid credentials');
  });

  it('says clearly when the app points at the wrong server', async () => {
    fakeServer();
    await expect(login('hrdemo', 'x', 'y', 'device')).rejects.toThrow(/not connected to an HR server/);
  });

  it('logout removes everything from the phone even if the server call fails', async () => {
    const s = fakeServer();
    localStorage.setItem('apohr.access', 'A');
    localStorage.setItem('apohr.refresh', 'R');
    localStorage.setItem('apohr.me', '{}');
    s.on('POST /api/accounts/logout/', { status: 400, body: { error: 'Invalid token' } });
    await logout();
    expect(s.calls[0].body).toEqual({ refresh: 'R' });
    expect(localStorage.getItem('apohr.access')).toBeNull();
    expect(localStorage.getItem('apohr.me')).toBeNull();
  });

  it('ApiError keeps the status', () => {
    expect(new ApiError('x', 403).status).toBe(403);
  });
});
