// Attendance calendar: one month at a time, colour per day (present, late, half day, absent, leave, holiday,
// week off), tap a day for the details. Data: /api/hr/attendance/, /api/hr/holidays/, /api/hr/leave/requests/.
import { useMemo, useState } from 'react';
import { Icon } from '../components/Icon';
import { Card, ErrorState, Skeleton } from '../components/ui';
import { hr } from '../lib/api';
import { useAuth } from '../lib/auth';
import { attendanceRange, buildMonth, KIND_LABEL, monthBounds, shiftMonth, todayParts, type CalendarDay, type DayKind } from '../lib/calendar';
import { fmtDate, fmtTime, hm, isoDate, MONTHS } from '../lib/format';
import type { AttendanceList, Holiday, LeaveRequest } from '../lib/types';
import { useApi } from '../lib/useApi';

const LEGEND: { kind: DayKind; count: keyof ReturnType<typeof buildMonth>['counts'] }[] = [
  { kind: 'present', count: 'present' },
  { kind: 'late', count: 'late' },
  { kind: 'half', count: 'half' },
  { kind: 'absent', count: 'absent' },
  { kind: 'leave', count: 'leave' },
  { kind: 'holiday', count: 'holiday' },
  { kind: 'weekoff', count: 'weekoff' },
];

interface MonthData {
  attendance: AttendanceList | null;
  holidays: Holiday[];
  leaves: LeaveRequest[];
}

export default function CalendarPage() {
  const { me } = useAuth();
  const today = me?.today || isoDate(new Date());
  const [ym, setYm] = useState(() => todayParts(today));
  const [selected, setSelected] = useState<string | null>(today);
  const key = `cal:${ym.year}-${ym.month}`;

  const month = useApi<MonthData>(me?.employee ? key : null, async () => {
    const range = attendanceRange(ym.year, ym.month, today);
    const { from, to } = monthBounds(ym.year, ym.month);
    const [attendance, holidays, leaves] = await Promise.all([
      range ? hr.get<AttendanceList>('attendance/', range) : Promise.resolve(null),
      hr.get<Holiday[]>('holidays/', { year: ym.year }),
      hr.get<LeaveRequest[]>('leave/requests/', { scope: 'mine', from, to }),
    ]);
    return { attendance, holidays, leaves };
  });

  const built = useMemo(() => buildMonth(ym.year, ym.month, today, month.data?.attendance?.rows || [], month.data?.holidays || [],
    month.data?.leaves || [], me?.employee?.location), [ym, today, month.data, me?.employee?.location]);
  const all = built.weeks.flat();
  const sel = all.find((d) => d.date === selected && d.inMonth) || null;
  const punches = (month.data?.attendance?.punches || []).filter((p) => sel && isoDate(new Date(p.at)) === sel.date);
  const monthHolidays = all.filter((d) => d.inMonth && d.holiday);
  const go = (by: number) => {
    const next = shiftMonth(ym.year, ym.month, by);
    setYm(next);
    const t = todayParts(today);
    setSelected(next.year === t.year && next.month === t.month ? today : null);
  };

  if (!me?.employee) {
    return <div className="page"><h1 className="page-title">Attendance</h1><p className="muted">Your login is not linked to an employee record yet. Ask HR to link it.</p></div>;
  }

  return (
    <div className="page page-calendar">
      <div className="page-head">
        <h1 className="page-title">Attendance</h1>
        <div className="month-nav">
          <button type="button" className="icon-btn" onClick={() => go(-1)} aria-label="Previous month"><Icon name="left" /></button>
          <h2 className="month-name" aria-live="polite">{MONTHS[ym.month - 1]} {ym.year}</h2>
          <button type="button" className="icon-btn" onClick={() => go(1)} aria-label="Next month"><Icon name="right" /></button>
        </div>
      </div>

      <div className="cal-layout">
        <Card className="cal-card">
          {month.error && !month.data ? <ErrorState message={month.error} onRetry={month.reload} /> : (
            <>
              <div className="cal-grid cal-dow" aria-hidden="true">
                {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((d) => <span key={d}>{d}</span>)}
              </div>
              <div className={`cal-grid${month.loading ? ' is-loading' : ''}`} role="group" aria-label={`${MONTHS[ym.month - 1]} ${ym.year}`}>
                {all.map((d) => (
                  <DayCell key={d.date} d={d} selected={d.date === selected} onSelect={() => setSelected(d.date)} />
                ))}
              </div>
              <ul className="legend" aria-label="This month">
                {LEGEND.map((l) => (
                  <li key={l.kind}><span className={`swatch k-${l.kind}`} aria-hidden="true" />{KIND_LABEL[l.kind]} <b>{built.counts[l.count]}</b></li>
                ))}
              </ul>
              {month.refreshing && <p className="muted small">Updating…</p>}
            </>
          )}
        </Card>

        <div className="cal-side">
          <Card title={sel ? fmtDate(sel.date, { weekday: true }) : 'Pick a day'}>
            {month.loading && !month.data ? <Skeleton lines={2} /> : sel ? <DayDetail d={sel} punches={punches} /> : <p className="muted">Tap a day to see its details.</p>}
          </Card>
          {monthHolidays.length > 0 && (
            <Card title={`Holidays in ${MONTHS[ym.month - 1]}`}>
              <ul className="list">
                {monthHolidays.map((d) => (
                  <li key={d.date} className="list-row">
                    <span className="date-chip"><b>{d.day}</b>{MONTHS[ym.month - 1].slice(0, 3)}</span>
                    <span className="grow"><span className="row-title">{d.holiday?.name}</span>
                      <span className="row-sub">{fmtDate(d.date, { weekday: true, noYear: true })}{d.holiday?.is_optional || d.holiday?.optional ? ' · optional' : ''}</span></span>
                  </li>
                ))}
              </ul>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}

function DayCell({ d, selected, onSelect }: { d: CalendarDay; selected: boolean; onSelect: () => void }) {
  if (!d.inMonth) return <span className="cal-day out" aria-hidden="true">{d.day}</span>;
  const label = `${fmtDate(d.date, { weekday: true })}${d.label ? `: ${d.label}` : ''}`;
  return (
    <button type="button" aria-pressed={selected} aria-label={label} title={d.label || undefined}
      className={`cal-day k-${d.kind}${d.isToday ? ' today' : ''}${selected ? ' selected' : ''}`} onClick={onSelect}>
      <span className="cal-num">{d.day}</span>
      {d.kind === 'late' && <span className="cal-flag" aria-hidden="true" />}
    </button>
  );
}

function DayDetail({ d, punches }: { d: CalendarDay; punches: AttendanceList['punches'] }) {
  const r = d.row;
  return (
    <div className="day-detail">
      <p className={`day-kind k-text-${d.kind}`}>
        <span className={`swatch k-${d.kind}`} aria-hidden="true" />
        {d.kind === 'future' ? (d.isToday ? 'Today' : 'Coming day') : d.kind === 'none' ? 'Nothing recorded' : (KIND_LABEL[d.kind] || r?.status_label)}
      </p>
      {d.label && d.label !== KIND_LABEL[d.kind] && <p className="muted">{d.label}</p>}
      {r && (r.first_in || r.last_out) && (
        <dl className="facts">
          <div><dt>In</dt><dd>{fmtTime(r.first_in)}</dd></div>
          <div><dt>Out</dt><dd>{r.last_out ? fmtTime(r.last_out) : '—'}</dd></div>
          <div><dt>Worked</dt><dd>{hm(r.worked_minutes)}</dd></div>
          {r.late_minutes > 0 && <div><dt>Late</dt><dd>{r.late_minutes} min</dd></div>}
          {r.overtime_minutes > 0 && <div><dt>Overtime</dt><dd>{hm(r.overtime_minutes)}</dd></div>}
        </dl>
      )}
      {r?.remarks && <p className="small">{r.remarks}</p>}
      {d.holiday && d.kind !== 'holiday' && <p className="small">Holiday: {d.holiday.name}</p>}
      {punches.length > 0 && (
        <ul className="mini-punches">
          {punches.map((p) => (
            <li key={p.id}>{p.kind === 'IN' ? 'In' : 'Out'} {fmtTime(p.at)}{p.location_name ? ` · ${p.location_name}` : ''}</li>
          ))}
        </ul>
      )}
      {(d.kind === 'absent' || d.kind === 'half') && (
        <p className="muted small">Wrong? Ask your manager or HR for an attendance correction.</p>
      )}
    </div>
  );
}
