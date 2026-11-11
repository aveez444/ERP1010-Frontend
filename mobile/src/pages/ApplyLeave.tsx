// Apply for leave: type, dates (or half a day), reason, optional document. Before sending it shows how many days
// the request takes (week offs and holidays are skipped by the server) and who else in the team is away.
// Data: GET /api/hr/leave/balances/, POST /api/hr/leave/requests/preview/, POST /api/hr/leave/requests/
import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Icon } from '../components/Icon';
import { toast } from '../components/Toast';
import { Banner, Button, Card, Field, Segmented, Skeleton } from '../components/ui';
import { hr } from '../lib/api';
import { useAuth } from '../lib/auth';
import { days, fmtDate, fmtRange, isoDate, num } from '../lib/format';
import type { Balances, LeavePreview } from '../lib/types';
import { forget, useApi } from '../lib/useApi';

const MAX_FILE_MB = 5;
type Half = '' | 'FIRST' | 'SECOND';

export default function ApplyLeave() {
  const { me } = useAuth();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const today = me?.today || isoDate(new Date());
  const balances = useApi<Balances>(me?.employee ? 'leave:balances' : null, () => hr.get<Balances>('leave/balances/'));
  const types = useMemo(() => (balances.data?.types || []).filter((t) => t.applicable), [balances.data]);

  const [typeId, setTypeId] = useState(() => params.get('type') || '');
  const [start, setStart] = useState(today);
  const [end, setEnd] = useState(today);
  const [half, setHalf] = useState<Half>('');
  const [reason, setReason] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [previewState, setPreviewState] = useState<{ key: string; data: LeavePreview } | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const type = types.find((t) => String(t.leave_type) === typeId);
  const oneDay = start === end;
  const effectiveHalf: Half = oneDay && type?.allow_half_day ? half : '';
  const datesWrong = !!start && !!end && end < start;

  // Ask the server how many days this takes (debounced while the worker changes dates). A preview is shown only
  // while it still matches the form, so an old answer never sits next to new dates.
  const previewKey = typeId && start && end && !datesWrong ? [typeId, start, end, effectiveHalf].join('|') : null;
  const preview = previewState && previewState.key === previewKey ? previewState.data : null;
  useEffect(() => {
    if (!previewKey) return;
    const [leaveType, from, to, halfDay] = previewKey.split('|');
    let alive = true;
    const t = window.setTimeout(() => {
      hr.post<LeavePreview>('leave/requests/preview/', { leave_type: Number(leaveType), start_date: from, end_date: to, half: halfDay })
        .then((data) => { if (alive) setPreviewState({ key: previewKey, data }); })
        .catch(() => undefined);
    }, 300);
    return () => {
      alive = false;
      window.clearTimeout(t);
    };
  }, [previewKey]);

  const asked = preview ? Number(preview.days) : 0;
  const short = type && !type.unlimited && preview && type.available != null && asked > Number(type.available);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!typeId) return setError('Choose a leave type.');
    if (!start || !end) return setError('Choose the dates.');
    if (datesWrong) return setError('The end date is before the start date.');
    if (file && file.size > MAX_FILE_MB * 1024 * 1024) return setError(`The document is larger than ${MAX_FILE_MB} MB. Take a smaller photo.`);
    setBusy(true);
    try {
      const fields = { leave_type: typeId, start_date: start, end_date: end, half: effectiveHalf, reason: reason.trim() };
      if (file) {
        const form = new FormData();
        Object.entries(fields).forEach(([k, v]) => form.append(k, v));
        form.append('attachment', file);
        await hr.post('leave/requests/', form);
      } else {
        await hr.post('leave/requests/', fields);
      }
      forget('leave:');
      forget('cal:');
      forget('home');
      toast('Leave request sent to your manager.');
      navigate('/leave');
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  };

  if (!me?.employee) {
    return <div className="page"><h1 className="page-title">Apply for leave</h1><p className="muted">Your login is not linked to an employee record yet. Ask HR to link it.</p></div>;
  }

  return (
    <div className="page page-apply">
      <div className="page-head">
        <Link to="/leave" className="icon-btn" aria-label="Back to leave"><Icon name="left" /></Link>
        <h1 className="page-title">Apply for leave</h1>
      </div>

      <form onSubmit={submit} noValidate className="form-card">
        <Card>
          {balances.loading ? <Skeleton lines={3} /> : (
            <>
              <Field label="Leave type" htmlFor="leave-type">
                <select id="leave-type" className="input" value={typeId} onChange={(e) => { setTypeId(e.target.value); setHalf(''); }} required>
                  <option value="">Choose…</option>
                  {types.map((t) => (
                    <option key={t.leave_type} value={t.leave_type}>
                      {t.name}{t.unlimited ? '' : ` — ${num(t.available)} available`}{t.is_paid ? '' : ' (unpaid)'}
                    </option>
                  ))}
                </select>
              </Field>

              <div className="two-col">
                <Field label="From" htmlFor="start">
                  <input id="start" type="date" className="input" value={start} required
                    onChange={(e) => { const v = e.target.value; setStart(v); if (!end || end < v) setEnd(v); }} />
                </Field>
                <Field label="To" htmlFor="end" error={datesWrong ? 'Before the start date' : null}>
                  <input id="end" type="date" className="input" value={end} min={start || undefined} required onChange={(e) => setEnd(e.target.value)} />
                </Field>
              </div>

              {oneDay && type?.allow_half_day && (
                <Field label="How long">
                  <Segmented<Half> label="How long" value={half} onChange={setHalf}
                    options={[['', 'Full day'], ['FIRST', 'First half'], ['SECOND', 'Second half']]} />
                </Field>
              )}

              {preview && (
                <div className={`preview ${short ? 'preview-bad' : ''}`} aria-live="polite">
                  <p className="preview-days">This takes <strong>{days(preview.days)}</strong>
                    {type && !type.unlimited && type.available != null ? ` · you have ${num(type.available)} available` : ''}</p>
                  {asked === 0 && <p className="small">These dates are week offs or holidays — no leave is needed.</p>}
                  {short && <p className="small">You don’t have enough balance for this. Choose fewer days or another leave type.</p>}
                  {!!preview.skipped?.length && (
                    <p className="small muted">Not counted: {preview.skipped.map((s) => `${fmtDate(s.date, { noYear: true })} (${s.why})`).join(', ')}</p>
                  )}
                  {!!preview.team_away?.length && (
                    <p className="small muted">Also away: {preview.team_away.map((t) => `${t.name} (${fmtRange(t.from, t.to)})`).join(', ')}</p>
                  )}
                </div>
              )}

              <Field label="Reason" htmlFor="reason" hint="A short note for your manager.">
                <textarea id="reason" className="input" rows={3} maxLength={500} value={reason} onChange={(e) => setReason(e.target.value)} />
              </Field>

              <Field label="Document (optional)" htmlFor="doc" hint={`For example a medical certificate. Photo or PDF, up to ${MAX_FILE_MB} MB.`}>
                <label className="file-pick" htmlFor="doc">
                  <Icon name="attach" size={18} />
                  <span>{file ? file.name : 'Add a photo or PDF'}</span>
                  {file && <button type="button" className="link" onClick={(e) => { e.preventDefault(); setFile(null); }}>Remove</button>}
                </label>
                <input id="doc" type="file" className="visually-hidden" accept="image/*,application/pdf"
                  onChange={(e) => setFile(e.target.files?.[0] || null)} />
              </Field>

              {error && <Banner tone="bad">{error}</Banner>}
              <Button type="submit" size="lg" block busy={busy} disabled={!typeId}>Send request</Button>
            </>
          )}
        </Card>
      </form>
    </div>
  );
}
