// One goal: target, progress, dates, manager's comment, update history — and "Update progress" when the
// worker is allowed to (their own active goal that is updated by hand; automatic goals update themselves).
// Data: GET /api/hr/performance/goals/{id}/, POST /api/hr/performance/goals/{id}/checkin/
import { useState, type FormEvent } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Icon } from '../components/Icon';
import { toast } from '../components/Toast';
import { Banner, Button, Card, ErrorState, Field, Pill, Progress, Segmented, Skeleton } from '../components/ui';
import { hr } from '../lib/api';
import { fmtDate, isoDate, num } from '../lib/format';
import { canUpdateByHand, fmtGoalValue, HEALTH } from '../lib/goals';
import type { GoalCheckIn, GoalDetail as GoalDetailT } from '../lib/types';
import { forget, useApi } from '../lib/useApi';

type Confidence = GoalCheckIn['confidence'];

export default function GoalDetail() {
  const { id } = useParams();
  const safeId = /^\d+$/.test(id || '') ? id : null;
  const goal = useApi<GoalDetailT>(safeId ? `goal:${safeId}` : null, () => hr.get<GoalDetailT>(`performance/goals/${safeId}/`));
  const g = goal.data;

  return (
    <div className="page page-goal">
      <div className="page-head">
        <Link to="/goals" className="icon-btn" aria-label="Back to goals"><Icon name="left" /></Link>
        <h1 className="page-title">Goal</h1>
      </div>
      {!safeId ? <ErrorState message="This goal link is not valid." /> : goal.loading ? <Card><Skeleton lines={5} /></Card>
        : goal.error && !g ? <ErrorState message={goal.error} onRetry={goal.reload} /> : g && (
          <>
            <Card>
              <h2 className="goal-title">{g.title}</h2>
              {g.description && <p className="goal-desc">{g.description}</p>}
              <div className="goal-big">
                <span className={`goal-big-pct tone-text-${(HEALTH[g.health] || HEALTH.NOT_STARTED).tone}`}>{Math.round(Number(g.progress))}%</span>
                {g.status === 'ACTIVE'
                  ? <Pill tone={(HEALTH[g.health] || HEALTH.NOT_STARTED).tone}>{(HEALTH[g.health] || HEALTH.NOT_STARTED).label}</Pill>
                  : <Pill tone="muted">{g.status_label}</Pill>}
              </div>
              <Progress value={Number(g.progress)} tone={(HEALTH[g.health] || HEALTH.NOT_STARTED).tone} label="Progress" />
              {g.status === 'ACTIVE' && Number(g.expected) > 0 && (
                <p className="muted small">By today you should be at about {num(g.expected)}%.</p>
              )}
              <dl className="facts facts-wide">
                <div><dt>Now</dt><dd>{fmtGoalValue(g, g.current_value)}</dd></div>
                <div><dt>Target</dt><dd>{fmtGoalValue(g, g.target_value)}{g.direction === 'DOWN' ? ' (lower is better)' : ''}</dd></div>
                <div><dt>Start</dt><dd>{fmtDate(g.start_date)}</dd></div>
                <div><dt>Due</dt><dd>{fmtDate(g.due_date)}</dd></div>
                <div><dt>Weight</dt><dd>{num(g.weight)}%</dd></div>
                {g.cycle_name && <div><dt>Review</dt><dd>{g.cycle_name}</dd></div>}
              </dl>
              {g.parent_title && <p className="small muted">Supports: {g.parent_title}</p>}
              {g.source !== 'MANUAL' && <p className="small muted">{g.source_label}</p>}
              {g.manager_comment && <Banner tone="info"><strong>Manager:</strong> {g.manager_comment}</Banner>}
            </Card>

            {canUpdateByHand(g, g.can_checkin) && <CheckInForm goal={g} onDone={goal.reload} />}

            <Card title="Updates">
              {g.checkins.length ? (
                <ul className="list">
                  {g.checkins.map((c) => (
                    <li key={c.id} className="list-row checkin">
                      <span className="grow">
                        <span className="row-title">{fmtGoalValue(g, c.value)} · {num(c.progress)}%</span>
                        <span className="row-sub">{c.by} · {c.created_at ? fmtDate(isoDate(new Date(c.created_at))) : ''}</span>
                        {c.comment && <span className="small">“{c.comment}”</span>}
                      </span>
                      <Pill tone={(HEALTH[c.confidence] || HEALTH.NOT_STARTED).tone}>{(HEALTH[c.confidence] || HEALTH.NOT_STARTED).label}</Pill>
                    </li>
                  ))}
                </ul>
              ) : <p className="muted">No updates yet.</p>}
            </Card>
          </>
        )}
    </div>
  );
}

function CheckInForm({ goal, onDone }: { goal: GoalDetailT; onDone: () => Promise<void> }) {
  const [value, setValue] = useState(() => num(goal.current_value));
  const [confidence, setConfidence] = useState<Confidence>('ON_TRACK');
  const [comment, setComment] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const isBool = goal.metric === 'BOOLEAN';

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const n = Number(value);
    if (!isBool && (value.trim() === '' || !Number.isFinite(n) || n < 0)) {
      setError('Enter a number (0 or more).');
      return;
    }
    setBusy(true);
    setError(null);
    try {
      await hr.post(`performance/goals/${goal.id}/checkin/`, { value: isBool ? (n >= 1 ? 1 : 0) : n, confidence, comment: comment.trim() });
      forget('goals');
      forget('home');
      toast('Progress updated — your manager can see it.');
      setComment('');
      await onDone();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Card title="Update progress">
      <form onSubmit={submit} noValidate>
        {isBool ? (
          <Field label="Status">
            <Segmented label="Status" value={Number(value) >= 1 ? '1' : '0'} onChange={(v) => setValue(v)} options={[['0', 'Not done'], ['1', 'Done']]} />
          </Field>
        ) : (
          <Field label={`Where are you now?${goal.unit ? ` (${goal.unit})` : goal.metric === 'CURRENCY' ? ' (₹)' : goal.metric === 'PERCENT' || goal.metric === 'MILESTONE' ? ' (%)' : ''}`}
            htmlFor="ci-value" hint={`Target: ${fmtGoalValue(goal, goal.target_value)}`}>
            <input id="ci-value" className="input" inputMode="decimal" value={value} onChange={(e) => setValue(e.target.value)} />
          </Field>
        )}
        <Field label="How is it going?">
          <Segmented<Confidence> label="How is it going?" value={confidence} onChange={setConfidence}
            options={[['ON_TRACK', 'On track'], ['AT_RISK', 'At risk'], ['OFF_TRACK', 'Off track']]} />
        </Field>
        <Field label="Comment (optional)" htmlFor="ci-comment">
          <textarea id="ci-comment" className="input" rows={2} maxLength={500} value={comment} onChange={(e) => setComment(e.target.value)} />
        </Field>
        {error && <Banner tone="bad">{error}</Banner>}
        <Button type="submit" block busy={busy}>Save update</Button>
      </form>
    </Card>
  );
}
