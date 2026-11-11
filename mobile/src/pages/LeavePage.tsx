// Leave: balance per leave type, my requests with their status, cancel a waiting request.
// Data: GET /api/hr/leave/balances/, GET /api/hr/leave/requests/?scope=mine, POST …/{id}/cancel/
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { toast } from '../components/Toast';
import { Banner, Button, Card, Empty, ErrorState, Pill, Segmented, Sheet, Skeleton } from '../components/ui';
import { hr } from '../lib/api';
import { useAuth } from '../lib/auth';
import { days, fmtDate, fmtRange, num } from '../lib/format';
import type { Balances, LeaveRequest, LeaveStatus } from '../lib/types';
import { forget, useApi } from '../lib/useApi';

const STATUS_TONE: Record<LeaveStatus, 'warn' | 'good' | 'bad' | 'muted'> = { PENDING: 'warn', APPROVED: 'good', REJECTED: 'bad', CANCELLED: 'muted' };
const STATUS_TEXT: Record<LeaveStatus, string> = { PENDING: 'Waiting', APPROVED: 'Approved', REJECTED: 'Not approved', CANCELLED: 'Cancelled' };
type Filter = 'all' | 'PENDING' | 'APPROVED' | 'other';

export default function LeavePage() {
  const { me } = useAuth();
  const has = !!me?.employee;
  const balances = useApi<Balances>(has ? 'leave:balances' : null, () => hr.get<Balances>('leave/balances/'));
  const requests = useApi<LeaveRequest[]>(has ? 'leave:requests' : null, () => hr.get<LeaveRequest[]>('leave/requests/', { scope: 'mine' }));
  const [filter, setFilter] = useState<Filter>('all');
  const [cancelling, setCancelling] = useState<LeaveRequest | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const today = me?.today || '';

  if (!has) {
    return <div className="page"><h1 className="page-title">Leave</h1><p className="muted">Your login is not linked to an employee record yet. Ask HR to link it.</p></div>;
  }

  const types = (balances.data?.types || []).filter((t) => t.applicable);
  const list = (requests.data || []).filter((r) => filter === 'all' || (filter === 'other' ? ['REJECTED', 'CANCELLED'].includes(r.status) : r.status === filter));
  const waiting = (requests.data || []).filter((r) => r.status === 'PENDING').length;
  const canCancel = (r: LeaveRequest) => r.status === 'PENDING' || (r.status === 'APPROVED' && r.start_date > today);

  const cancel = async () => {
    if (!cancelling) return;
    setBusy(true);
    setError(null);
    try {
      await hr.post(`leave/requests/${cancelling.id}/cancel/`, {});
      toast('Leave request cancelled.');
      setCancelling(null);
      forget('cal:');
      forget('home');
      await Promise.all([requests.reload(), balances.reload()]);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="page page-leave">
      <div className="page-head">
        <h1 className="page-title">Leave</h1>
        <Link to="/leave/apply" className="btn btn-primary btn-md"><span>+ Apply for leave</span></Link>
      </div>

      <Card title="My balance" subtitle={balances.data ? `Leave year ${fmtDate(balances.data.year_start, { noYear: false })} – ${fmtDate(balances.data.year_end)}` : undefined}>
        {balances.loading ? <Skeleton lines={2} /> : balances.error && !balances.data ? <ErrorState message={balances.error} onRetry={balances.reload} /> : types.length ? (
          <div className="balances">
            {types.map((t) => (
              <Link key={t.leave_type} to={`/leave/apply?type=${t.leave_type}`} className="balance" aria-label={`${t.name}: ${t.unlimited ? 'no limit' : `${num(t.available)} days available`}. Apply`}>
                <span className="balance-bar" style={{ background: t.color }} aria-hidden="true" />
                <span className="balance-name">{t.name}{!t.is_paid && <small> (unpaid)</small>}</span>
                <span className="balance-value">{t.unlimited ? '∞' : num(t.available)}</span>
                <span className="balance-sub">
                  {t.unlimited ? 'No limit' : `available · ${num(t.taken)} taken`}{Number(t.pending) ? ` · ${num(t.pending)} waiting` : ''}
                </span>
              </Link>
            ))}
          </div>
        ) : <Empty icon="leave" title="No leave set up for you yet">Ask HR to set up your leave types.</Empty>}
      </Card>

      <Card title="My requests" subtitle={waiting ? `${waiting} waiting for approval` : undefined}>
        <Segmented<Filter> label="Show" value={filter} onChange={setFilter}
          options={[['all', 'All'], ['PENDING', 'Waiting'], ['APPROVED', 'Approved'], ['other', 'Other']]} />
        {requests.loading ? <Skeleton lines={3} /> : requests.error && !requests.data ? <ErrorState message={requests.error} onRetry={requests.reload} /> : list.length ? (
          <ul className="list requests">
            {list.map((r) => (
              <li key={r.id} className="request">
                <span className="request-bar" style={{ background: r.leave_color }} aria-hidden="true" />
                <div className="grow">
                  <div className="request-top">
                    <span className="row-title">{r.leave_name}</span>
                    <Pill tone={STATUS_TONE[r.status]}>{STATUS_TEXT[r.status] || r.status_label}</Pill>
                  </div>
                  <p className="row-sub">
                    {fmtRange(r.start_date, r.end_date)} · {days(r.days)}{r.half ? ` (${r.half === 'FIRST' ? 'first half' : 'second half'})` : ''}
                  </p>
                  {r.reason && <p className="small request-reason">“{r.reason}”</p>}
                  {(r.decision_note || r.approver_name) && r.status !== 'PENDING' && (
                    <p className="small muted">{r.approver_name ? `${r.approver_name}: ` : ''}{r.decision_note || r.status_label}</p>
                  )}
                  {canCancel(r) && (
                    <Button kind="ghost" size="sm" onClick={() => { setError(null); setCancelling(r); }}>Cancel request</Button>
                  )}
                </div>
              </li>
            ))}
          </ul>
        ) : <Empty icon="leave" title={filter === 'all' ? 'No leave requests yet' : 'Nothing here'} />}
      </Card>

      <Sheet open={!!cancelling} title="Cancel this leave?" onClose={() => setCancelling(null)}>
        {cancelling && <p>{cancelling.leave_name}, {fmtRange(cancelling.start_date, cancelling.end_date)} ({days(cancelling.days)}).</p>}
        {error && <Banner tone="bad">{error}</Banner>}
        <div className="row-buttons">
          <Button kind="secondary" onClick={() => setCancelling(null)}>Keep it</Button>
          <Button kind="danger" busy={busy} onClick={() => void cancel()}>Cancel leave</Button>
        </div>
      </Sheet>
    </div>
  );
}
