import { describe, expect, it } from 'vitest';
import { attendanceRange, buildMonth, holidayApplies, monthBounds, shiftMonth } from './calendar';
import type { AttendanceDay, Holiday, LeaveRequest } from './types';

const row = (date: string, status: string, extra: Partial<AttendanceDay> = {}): AttendanceDay => ({
  id: Number(date.replace(/-/g, '')), date, status, status_label: status, first_in: null, last_out: null, worked_minutes: 0,
  late_minutes: 0, early_out_minutes: 0, overtime_minutes: 0, leave_name: '', remarks: '', source: 'SYSTEM', ...extra,
});
const leave = (start: string, end: string, status: LeaveRequest['status'], half: LeaveRequest['half'] = ''): LeaveRequest => ({
  id: 1, leave_type: 1, leave_name: 'Casual Leave', leave_color: '#7a2e98', start_date: start, end_date: end, half, days: '1',
  reason: '', status, status_label: status, approver_name: '', decision_note: '', created_at: '', attachment_url: null,
});

describe('month helpers', () => {
  it('knows month lengths, including leap years', () => {
    expect(monthBounds(2026, 2)).toEqual({ from: '2026-02-01', to: '2026-02-28' });
    expect(monthBounds(2028, 2).to).toBe('2028-02-29');
    expect(monthBounds(2026, 12)).toEqual({ from: '2026-12-01', to: '2026-12-31' });
  });
  it('moves across years', () => {
    expect(shiftMonth(2026, 12, 1)).toEqual({ year: 2027, month: 1 });
    expect(shiftMonth(2026, 1, -1)).toEqual({ year: 2025, month: 12 });
  });
  it('never asks the server for days after today', () => {
    expect(attendanceRange(2026, 11, '2026-11-05')).toEqual({ from: '2026-11-01', to: '2026-11-05' });
    expect(attendanceRange(2026, 10, '2026-11-05')).toEqual({ from: '2026-10-01', to: '2026-10-31' });
    expect(attendanceRange(2026, 12, '2026-11-05')).toBeNull();
  });
});

describe('buildMonth', () => {
  const today = '2026-11-05';
  const rows = [
    row('2026-11-01', 'WO'),
    row('2026-11-02', 'P'),
    row('2026-11-03', 'P', { late_minutes: 22 }),
    row('2026-11-04', 'A'),
    row('2026-11-05', 'HD'),
  ];
  const holidays: Holiday[] = [
    { id: 1, date: '2026-11-09', name: 'Diwali', is_optional: false, location: null, location_name: '' },
    { id: 2, date: '2026-11-20', name: 'Pune only day', is_optional: false, location: 3, location_name: 'Pune HQ' },
    { id: 3, date: '2026-11-21', name: 'Mumbai only day', is_optional: false, location: 4, location_name: 'Mumbai branch' },
  ];
  const leaves = [leave('2026-11-12', '2026-11-13', 'APPROVED'), leave('2026-11-25', '2026-11-25', 'PENDING', 'FIRST'), leave('2026-11-27', '2026-11-27', 'REJECTED')];
  const { weeks, counts } = buildMonth(2026, 11, today, rows, holidays, leaves, 'Pune HQ');
  const day = (d: string) => weeks.flat().find((x) => x.date === d)!;

  it('starts weeks on Monday and covers the whole month', () => {
    expect(weeks[0][0].date).toBe('2026-10-26');      // 1 Nov 2026 is a Sunday
    expect(weeks[0][6].date).toBe('2026-11-01');
    expect(weeks.flat().filter((d) => d.inMonth)).toHaveLength(30);
    expect(weeks.every((w) => w.length === 7)).toBe(true);
  });

  it('uses the server\'s own status for worked-out days', () => {
    expect(day('2026-11-01').kind).toBe('weekoff');
    expect(day('2026-11-02').kind).toBe('present');
    expect(day('2026-11-03')).toMatchObject({ kind: 'late', label: 'Late by 22 min' });
    expect(day('2026-11-04').kind).toBe('absent');
    expect(day('2026-11-05')).toMatchObject({ kind: 'half', isToday: true });
  });

  it('fills coming days with holidays and leave', () => {
    expect(day('2026-11-09')).toMatchObject({ kind: 'holiday', label: 'Diwali' });
    expect(day('2026-11-12').kind).toBe('leave');
    expect(day('2026-11-13').kind).toBe('leave');
    expect(day('2026-11-25')).toMatchObject({ kind: 'leave-pending' });
    expect(day('2026-11-25').label).toMatch(/half day.*waiting/);
    expect(day('2026-11-27').kind).toBe('future');     // rejected leave is not shown
    expect(day('2026-11-30').kind).toBe('future');
  });

  it('shows location holidays only to people at that location', () => {
    expect(day('2026-11-20').kind).toBe('holiday');
    expect(day('2026-11-21').kind).toBe('future');
    expect(holidayApplies(holidays[2], 'Mumbai branch')).toBe(true);
    expect(holidayApplies(holidays[0], '')).toBe(true);
  });

  it('counts the month (late days also count as present)', () => {
    expect(counts).toEqual({ present: 2, late: 1, half: 1, absent: 1, leave: 2, holiday: 2, weekoff: 1 });
  });

  it('a server row wins over a holiday on the same day (worked on a holiday)', () => {
    const b = buildMonth(2026, 11, '2026-11-30', [row('2026-11-09', 'H', { status_label: 'Holiday', first_in: '2026-11-09T09:00:00+05:30' })], holidays, [], 'Pune HQ');
    expect(b.weeks.flat().find((d) => d.date === '2026-11-09')).toMatchObject({ kind: 'holiday', row: expect.anything() });
  });
});
