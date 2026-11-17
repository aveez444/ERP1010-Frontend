// Today: punch in / out (with location), today's punches, this month at a glance, next holidays.
// Uses GET /api/hr/home/ and POST /api/hr/attendance/punch/ — the server applies the company's punch rules
// (inside-the-office geofence, "punch from anywhere", or punching switched off) and records the time itself.
import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Icon } from '../components/Icon';
import { toast } from '../components/Toast';
import { Banner, Button, Card, ErrorState, Pill, Sheet, Skeleton, Stat } from '../components/ui';
import { ApiError, hr } from '../lib/api';
import { useAuth } from '../lib/auth';
import { fmtDate, fmtTime, greeting, hm, weekday } from '../lib/format';
import { fmtDistance, getPosition, insideOffice, LocationError, locationPermission, type Position } from '../lib/geo';
import type { Home, PunchResult, TodayAttendance } from '../lib/types';
import { forget, useApi } from '../lib/useApi';

function useNow(ms = 1000) {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const t = window.setInterval(() => setNow(new Date()), ms);
    return () => window.clearInterval(t);
  }, [ms]);
  return now;
}

export default function Today() {
  const { me } = useAuth();
  const home = useApi<Home>('home', () => hr.get<Home>('home/'));
  const now = useNow();
  const d = home.data;
  const emp = d?.employee ?? me?.employee ?? null;
  const first = (emp?.first_name || me?.full_name || '').split(' ')[0];

  return (
    <div className="page page-today">
      <section className="hero">
        <p className="hero-date">{weekday(d?.today || me?.today || isoToday())}, {fmtDate(d?.today || me?.today || isoToday(), { noYear: true })}</p>
        <h1 className="hero-greet">{greeting(now)}{first ? `, ${first}` : ''}</h1>
        <p className="hero-clock" aria-live="off">{fmtClock(now)}</p>
        {emp && <p className="hero-sub">{[emp.designation, emp.department].filter(Boolean).join(' · ')}</p>}
        {d?.attendance && emp && <PunchPanel att={d.attendance} now={now} onDone={home.reload} />}
        {home.loading && !d && <div className="punch-panel"><Skeleton lines={2} /></div>}
      </section>

      {home.error && !d && <ErrorState message={home.error} onRetry={home.reload} />}

      {d && !emp && (
        <Banner tone="warn">Your login is not linked to an employee record yet, so you cannot punch. Ask HR to link it.</Banner>
      )}

      {d?.attendance && emp && <TodayPunches att={d.attendance} />}

      {d?.month && (
        <Card title="This month" subtitle="Your attendance so far" action={<Link to="/calendar" className="link">Calendar</Link>}>
          <div className="stats">
            <Stat label="Present" value={d.month.present} tone="good" />
            <Stat label="Late" value={d.month.late} tone="warn" />
            <Stat label="Half day" value={d.month.half} tone="warn" />
            <Stat label="Leave" value={d.month.leave} tone="info" />
            <Stat label="Absent" value={d.month.absent} tone="bad" />
          </div>
        </Card>
      )}

      {d && (
        <Card title="Coming holidays">
          {d.holidays?.length ? (
            <ul className="list">
              {d.holidays.slice(0, 3).map((h) => (
                <li key={h.date} className="list-row">
                  <span className="date-chip"><b>{Number(h.date.slice(8, 10))}</b>{fmtDate(h.date, { noYear: true }).split(' ')[1]}</span>
                  <span className="grow">
                    <span className="row-title">{h.name}</span>
                    <span className="row-sub">{weekday(h.date)}{h.optional ? ' · optional' : ''}</span>
                  </span>
                </li>
              ))}
            </ul>
          ) : <p className="muted">No holidays coming up.</p>}
        </Card>
      )}
    </div>
  );
}

function fmtClock(d: Date) {
  return d.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: true }).replace(/am|pm/i, (x) => x.toUpperCase());
}

function isoToday() {
  const t = new Date();
  return `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, '0')}-${String(t.getDate()).padStart(2, '0')}`;
}

type Loc = { state: 'idle' } | { state: 'locating' } | { state: 'ok'; pos: Position } | { state: 'error'; message: string };

function PunchPanel({ att, now, onDone }: { att: TodayAttendance; now: Date; onDone: () => Promise<void> }) {
  const [loc, setLoc] = useState<Loc>({ state: 'idle' });
  const [busy, setBusy] = useState<false | 'locating' | 'saving'>(false);
  const [result, setResult] = useState<{ ok: boolean; text: string } | null>(null);
  const [confirmOut, setConfirmOut] = useState(false);
  const isIn = att.punched_in;
  const disabled = att.punch_rule === 'DISABLED';

  const locate = useCallback(async (): Promise<Position | null> => {
    setLoc({ state: 'locating' });
    try {
      const pos = await getPosition();
      setLoc({ state: 'ok', pos });
      return pos;
    } catch (e) {
      setLoc({ state: 'error', message: (e as LocationError).message });
      return null;
    }
  }, []);

  // If location is already allowed, check it straight away so the worker sees "inside the office" before tapping.
  useEffect(() => {
    if (disabled) return;
    let alive = true;
    void locationPermission().then((p) => {
      if (alive && p === 'granted') void locate();
    });
    return () => {
      alive = false;
    };
  }, [disabled, locate]);

  const punch = async (kind: 'IN' | 'OUT') => {
    setConfirmOut(false);
    setResult(null);
    setBusy('locating');
    const pos = await locate();
    if (!pos && att.punch_rule === 'OFFICE') {
      setBusy(false);
      setResult({ ok: false, text: 'We need your location to confirm you are at the office. Turn on location and try again.' });
      return;
    }
    setBusy('saving');
    try {
      const r = await hr.post<PunchResult>('attendance/punch/', {
        kind, ...(pos ? { lat: pos.lat.toFixed(6), lng: pos.lng.toFixed(6), accuracy: pos.accuracy } : {}),
      });
      setResult({ ok: true, text: r.detail });
      toast(kind === 'IN' ? 'Punched in ✓' : 'Punched out ✓');
      if (navigator.vibrate) navigator.vibrate(40);
      forget('cal:');
      await onDone();
    } catch (e) {
      setResult({ ok: false, text: e instanceof ApiError ? e.message : 'Could not save the punch. Try again.' });
      if (navigator.vibrate) navigator.vibrate([30, 60, 30]);
    } finally {
      setBusy(false);
    }
  };

  const worked = att.first_in
    ? isIn
      ? Math.max(0, Math.round((now.getTime() - new Date(att.first_in).getTime()) / 60000))
      : att.worked_minutes
    : 0;
  const check = loc.state === 'ok' ? insideOffice(loc.pos, att.office) : null;

  return (
    <div className="punch-panel">
      <div className="punch-status">
        <span className={`dot ${isIn ? 'dot-on' : 'dot-off'}`} aria-hidden="true" />
        <div className="grow">
          <p className="punch-state">
            {isIn ? `In since ${fmtTime(att.first_in)}` : att.last_out ? `Punched out at ${fmtTime(att.last_out)}` : 'Not punched in yet'}
          </p>
          <p className="punch-meta">
            {att.first_in ? `Worked ${hm(worked)}` : att.shift || att.status_label}
            {att.late_minutes > 0 ? ` · late by ${att.late_minutes} min` : ''}
          </p>
        </div>
      </div>

      {disabled ? (
        <p className="punch-rule">{att.punch_rule_text}</p>
      ) : (
        <>
          <button type="button" className={`punch-btn ${isIn ? 'punch-out' : 'punch-in'}`} disabled={!!busy}
            onClick={() => (isIn ? setConfirmOut(true) : void punch('IN'))} aria-describedby="punch-rule">
            <span className="punch-ring" aria-hidden="true" />
            <Icon name="punch" size={34} />
            <span className="punch-label">
              {busy === 'locating' ? 'Finding you…' : busy === 'saving' ? 'Saving…' : isIn ? 'Punch out' : 'Punch in'}
            </span>
          </button>
          <p className="punch-rule" id="punch-rule">{att.punch_rule_text}</p>
          <LocationLine loc={loc} check={check} att={att} onRetry={() => void locate()} />
        </>
      )}

      {result && (
        <div className={`punch-result ${result.ok ? 'ok' : 'bad'}`} role={result.ok ? 'status' : 'alert'}>
          <Icon name={result.ok ? 'check' : 'alert'} size={20} />
          <span>{result.text}</span>
        </div>
      )}

      <Sheet open={confirmOut} title="Punch out now?" onClose={() => setConfirmOut(false)}>
        <p>You have worked <strong>{hm(worked)}</strong> today. After punching out, your day ends here.</p>
        <div className="row-buttons">
          <Button kind="secondary" onClick={() => setConfirmOut(false)}>Not yet</Button>
          <Button kind="danger" icon="punch" onClick={() => void punch('OUT')}>Punch out</Button>
        </div>
      </Sheet>
    </div>
  );
}

function LocationLine({ loc, check, att, onRetry }: { loc: Loc; check: ReturnType<typeof insideOffice>; att: TodayAttendance; onRetry: () => void }) {
  if (loc.state === 'locating') return <p className="loc-line"><Icon name="pin" size={16} /> Finding your location…</p>;
  if (loc.state === 'error') {
    return (
      <p className="loc-line loc-bad">
        <Icon name="pin" size={16} /> {loc.message}{' '}
        <button type="button" className="link link-light" onClick={onRetry}>Try again</button>
      </p>
    );
  }
  if (loc.state === 'ok') {
    const acc = loc.pos.accuracy != null ? ` (±${fmtDistance(loc.pos.accuracy)})` : '';
    if (check && att.office) {
      return check.inside
        ? <p className="loc-line loc-ok"><Icon name="pin" size={16} /> You are at {att.office.name} · {fmtDistance(check.distance)}{acc}</p>
        : (
          <p className={`loc-line ${att.punch_rule === 'OFFICE' ? 'loc-bad' : ''}`}>
            <Icon name="pin" size={16} /> {fmtDistance(check.distance)} from {att.office.name}{acc}
            {att.punch_rule === 'OFFICE' ? ' — move inside to punch.' : ''}
          </p>
        );
    }
    return <p className="loc-line loc-ok"><Icon name="pin" size={16} /> Location found{acc} — it is saved with your punch.</p>;
  }
  return <p className="loc-line"><Icon name="pin" size={16} /> Your location is checked when you punch.</p>;
}

function TodayPunches({ att }: { att: TodayAttendance }) {
  return (
    <Card title="Today’s punches" subtitle={att.status ? att.status_label : undefined}>
      {att.punches.length ? (
        <ol className="timeline">
          {att.punches.map((p, i) => (
            <li key={`${p.at}-${i}`} className={`timeline-item ${p.kind === 'IN' ? 'in' : 'out'}`}>
              <span className="timeline-time">{fmtTime(p.at)}</span>
              <span className="grow">
                <span className="row-title">{p.kind === 'IN' ? 'Punched in' : 'Punched out'}</span>
                <span className="row-sub">
                  {p.location ? `${p.location}${p.distance != null ? ` · ${fmtDistance(p.distance)}` : ''}` : 'Location not recorded'}
                </span>
              </span>
              {p.ok === true && <Pill tone="good">At office</Pill>}
              {p.ok === false && <Pill tone="warn">Outside office</Pill>}
            </li>
          ))}
        </ol>
      ) : <p className="muted">No punches yet today.</p>}
    </Card>
  );
}
