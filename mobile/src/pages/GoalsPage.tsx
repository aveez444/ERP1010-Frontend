// My goals: what my manager set, progress against target, health (on track / at risk / off track).
// Data: GET /api/hr/performance/goals/?scope=mine
import { Link } from 'react-router-dom';
import { Icon } from '../components/Icon';
import { Card, Empty, ErrorState, Pill, Progress, Skeleton } from '../components/ui';
import { hr } from '../lib/api';
import { useAuth } from '../lib/auth';
import { fmtDate } from '../lib/format';
import { fmtGoalValue, groupGoals, HEALTH, weightedAchievement } from '../lib/goals';
import type { Goal } from '../lib/types';
import { useApi } from '../lib/useApi';

export default function GoalsPage() {
  const { me } = useAuth();
  const goals = useApi<Goal[]>(me?.employee ? 'goals' : null, () => hr.get<Goal[]>('performance/goals/', { scope: 'mine' }));

  if (!me?.employee) {
    return <div className="page"><h1 className="page-title">Goals</h1><p className="muted">Your login is not linked to an employee record yet. Ask HR to link it.</p></div>;
  }

  const g = groupGoals(goals.data || []);
  const achievement = weightedAchievement(g.active);

  return (
    <div className="page page-goals">
      <div className="page-head"><h1 className="page-title">My goals</h1></div>
      {goals.loading ? <Card><Skeleton lines={4} /></Card> : goals.error && !goals.data ? <ErrorState message={goals.error} onRetry={goals.reload} /> : (
        <>
          {achievement !== null && (
            <Card className="achievement">
              <div className="achievement-ring" style={{ ['--p' as string]: `${Math.min(achievement, 100)}` }} role="img"
                aria-label={`Overall achievement ${Math.round(achievement)} percent`}>
                <span>{Math.round(achievement)}%</span>
              </div>
              <div>
                <p className="row-title">Overall achievement</p>
                <p className="muted small">Weighted by each goal’s importance — {g.active.length} active goal{g.active.length === 1 ? '' : 's'}.</p>
              </div>
            </Card>
          )}
          {!goals.data?.length && <Card><Empty icon="goals" title="No goals yet">Your manager will set goals with you.</Empty></Card>}
          {g.active.length > 0 && <GoalGroup title="Active" goals={g.active} />}
          {g.waiting.length > 0 && <GoalGroup title="Waiting for approval" goals={g.waiting} />}
          {g.done.length > 0 && <GoalGroup title="Completed" goals={g.done} />}
        </>
      )}
    </div>
  );
}

function GoalGroup({ title, goals }: { title: string; goals: Goal[] }) {
  return (
    <Card title={title}>
      <ul className="list goals">
        {goals.map((goal) => <GoalRow key={goal.id} goal={goal} />)}
      </ul>
    </Card>
  );
}

function GoalRow({ goal }: { goal: Goal }) {
  const health = HEALTH[goal.health] || HEALTH.NOT_STARTED;
  const progress = Number(goal.progress) || 0;
  return (
    <li>
      <Link to={`/goals/${goal.id}`} className="goal">
        <div className="goal-top">
          <span className="row-title">{goal.title}</span>
          <span className={`goal-pct tone-text-${health.tone}`}>{Math.round(progress)}%</span>
        </div>
        <Progress value={progress} tone={health.tone} label={`${goal.title} progress`} />
        <div className="goal-meta">
          <span>{fmtGoalValue(goal, goal.current_value)} of {fmtGoalValue(goal, goal.target_value)}</span>
          <span>Due {fmtDate(goal.due_date, { noYear: true })}</span>
          {goal.status === 'ACTIVE' ? <Pill tone={health.tone}>{health.label}</Pill> : <Pill tone="muted">{goal.status_label}</Pill>}
        </div>
        <Icon name="right" size={18} className="goal-chevron" />
      </Link>
    </li>
  );
}
