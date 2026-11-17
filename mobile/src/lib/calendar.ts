// Builds the attendance calendar for one month from three real API answers:
//   rows      GET /api/hr/attendance/?from&to       days the server has worked out (past days and today)
//   holidays  GET /api/hr/holidays/?year            company holidays (also shows future ones)
//   leaves    GET /api/hr/leave/requests/?scope=mine leave already approved or waiting (also future days)
// The server's own day status always wins; holidays and leave only fill days it has not worked out yet.
import { isoDate, pad, parseISODate } from './format';
import type { AttendanceDay, Holiday, LeaveRequest } from './types';

export type DayKind =
  | 'present' | 'late' | 'half' | 'absent' | 'leave' | 'leave-pending'
  | 'holiday' | 'weekoff' | 'future' | 'none';

export interface CalendarDay {
  date: string;
  day: number;
  inMonth: boolean;
  isToday: boolean;
  kind: DayKind;
  label: string;
  row?: AttendanceDay;
  holiday?: Holiday;
  leave?: LeaveRequest;
}

export interface MonthCounts {
  present: number;
  late: number;
  half: number;
  absent: number;
  leave: number;
  holiday: number;
  weekoff: number;
}

export const KIND_LABEL: Record<DayKind, string> = {
  present: 'Present', late: 'Late', half: 'Half day', absent: 'Absent', leave: 'Leave', 'leave-pending': 'Leave (waiting)',
  holiday: 'Holiday', weekoff: 'Week off', future: '', none: '',
};

/** First and last date of a month as "YYYY-MM-DD". month is 1–12. */
export function monthBounds(year: number, month: number): { from: string; to: string } {
  const last = new Date(year, month, 0).getDate();
  return { from: `${year}-${pad(month)}-01`, to: `${year}-${pad(month)}-${pad(last)}` };
}

export function shiftMonth(year: number, month: number, by: number): { year: number; month: number } {
  const d = new Date(year, month - 1 + by, 1);
  return { year: d.getFullYear(), month: d.getMonth() + 1 };
}

function rowKind(r: AttendanceDay): { kind: DayKind; label: string } {
  switch (r.status) {
    case 'P':
    case 'OD':
    case 'WFH':
      return r.late_minutes > 0
        ? { kind: 'late', label: `Late by ${r.late_minutes} min` }
        : { kind: 'present', label: r.status_label || 'Present' };
    case 'HD':
      return { kind: 'half', label: r.status_label || 'Half day' };
    case 'A':
      return { kind: 'absent', label: 'Absent' };
    case 'L':
      return { kind: 'leave', label: r.leave_name || 'On leave' };
    case 'H':
      return { kind: 'holiday', label: r.status_label || 'Holiday' };
    case 'WO':
      return { kind: 'weekoff', label: 'Week off' };
    default:
      return { kind: 'none', label: r.status_label || '' };      // NJ = before joining / after leaving
  }
}

/** A holiday counts for me when it is company-wide or set for my work location. */
export function holidayApplies(h: Holiday, myLocation: string | null | undefined): boolean {
  return !h.location || !h.location_name || h.location_name === (myLocation || '');
}

export function buildMonth(
  year: number, month: number, today: string,
  rows: AttendanceDay[], holidays: Holiday[], leaves: LeaveRequest[], myLocation?: string | null,
): { weeks: CalendarDay[][]; counts: MonthCounts } {
  const byDate = new Map(rows.map((r) => [r.date, r]));
  const hols = new Map<string, Holiday>();
  for (const h of holidays) if (holidayApplies(h, myLocation) && !hols.has(h.date)) hols.set(h.date, h);
  const live = leaves.filter((l) => l.status === 'APPROVED' || l.status === 'PENDING');

  const first = new Date(year, month - 1, 1);
  const offset = (first.getDay() + 6) % 7;          // weeks start on Monday
  const start = new Date(year, month - 1, 1 - offset);
  const counts: MonthCounts = { present: 0, late: 0, half: 0, absent: 0, leave: 0, holiday: 0, weekoff: 0 };
  const weeks: CalendarDay[][] = [];

  for (let w = 0; w < 6; w++) {
    const week: CalendarDay[] = [];
    for (let i = 0; i < 7; i++) {
      const d = new Date(start.getFullYear(), start.getMonth(), start.getDate() + w * 7 + i);
      const date = isoDate(d);
      const inMonth = d.getMonth() === month - 1;
      const row = byDate.get(date);
      const holiday = hols.get(date);
      const leave = live.find((l) => l.start_date <= date && l.end_date >= date);
      let kind: DayKind;
      let label: string;
      if (row) {
        ({ kind, label } = rowKind(row));
      } else if (holiday) {
        kind = 'holiday';
        label = holiday.name;
      } else if (leave) {
        kind = leave.status === 'APPROVED' ? 'leave' : 'leave-pending';
        label = `${leave.leave_name}${leave.half ? ' (half day)' : ''}${leave.status === 'PENDING' ? ' — waiting for approval' : ''}`;
      } else {
        kind = date > today ? 'future' : 'none';
        label = '';
      }
      if (inMonth) {
        if (kind === 'present' || kind === 'late') counts.present += 1;
        if (kind === 'late') counts.late += 1;
        if (kind === 'half') counts.half += 1;
        if (kind === 'absent') counts.absent += 1;
        if (kind === 'leave') counts.leave += 1;
        if (kind === 'holiday') counts.holiday += 1;
        if (kind === 'weekoff') counts.weekoff += 1;
      }
      week.push({ date, day: d.getDate(), inMonth, isToday: date === today, kind, label, row, holiday, leave });
    }
    // Drop a trailing week that belongs entirely to the next month.
    if (w > 3 && !week.some((x) => x.inMonth)) break;
    weeks.push(week);
  }
  return { weeks, counts };
}

/** Range to ask the attendance API for: the month, but never past today (the server has nothing for the future). */
export function attendanceRange(year: number, month: number, today: string): { from: string; to: string } | null {
  const { from, to } = monthBounds(year, month);
  if (from > today) return null;
  return { from, to: to > today ? today : to };
}

export function todayParts(today: string) {
  const d = parseISODate(today);
  return { year: d.getFullYear(), month: d.getMonth() + 1 };
}
