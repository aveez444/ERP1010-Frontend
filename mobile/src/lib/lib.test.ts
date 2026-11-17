import { describe, expect, it } from 'vitest';
import { days, fmtDate, fmtRange, hm, inr, initials, num } from './format';
import { distanceM, fmtDistance, insideOffice } from './geo';
import { canUpdateByHand, fmtGoalValue, groupGoals, weightedAchievement } from './goals';

describe('format', () => {
  it('dates never slip a day', () => {
    expect(fmtDate('2026-11-05')).toBe('5 Nov 2026');
    expect(fmtDate('2026-11-05', { noYear: true, weekday: true })).toBe('Thu, 5 Nov');
    expect(fmtDate(null)).toBe('—');
  });
  it('ranges', () => {
    expect(fmtRange('2026-11-05', '2026-11-05')).toBe('5 Nov 2026');
    expect(fmtRange('2026-11-05', '2026-11-07')).toBe('5 – 7 Nov 2026');
    expect(fmtRange('2026-11-28', '2026-12-02')).toBe('28 Nov – 2 Dec 2026');
    expect(fmtRange('2026-12-30', '2027-01-02')).toBe('30 Dec 2026 – 2 Jan 2027');
  });
  it('numbers', () => {
    expect(hm(545)).toBe('9h 05m');
    expect(hm(40)).toBe('40m');
    expect(num('12.50')).toBe('12.5');
    expect(num('3.00')).toBe('3');
    expect(days('1.00')).toBe('1 day');
    expect(days('0.5')).toBe('0.5 days');
    expect(inr('125000.00')).toBe('₹1,25,000');
    expect(initials('Neha Gupta')).toBe('NG');
    expect(initials('')).toBe('?');
  });
});

describe('geo — same rule as the server', () => {
  const office = { lat: 18.5913, lng: 73.7389, radius: 250 };
  it('measures distance', () => {
    expect(distanceM(18.5913, 73.7389, 18.5913, 73.7389)).toBe(0);
    const pune2mumbai = distanceM(18.5913, 73.7389, 19.07609, 72.877426);
    expect(pune2mumbai).toBeGreaterThan(100_000);
    expect(pune2mumbai).toBeLessThan(110_000);
  });
  it('inside = distance ≤ radius + min(accuracy, 100)', () => {
    const near = { lat: 18.5913 + 300 / 111_320, lng: 73.7389, accuracy: 60 };   // ~300 m north
    expect(insideOffice(near, office)?.inside).toBe(true);                     // 300 ≤ 250 + 60
    expect(insideOffice({ ...near, accuracy: 20 }, office)?.inside).toBe(false); // 300 > 250 + 20
    expect(insideOffice({ ...near, accuracy: 5000 }, { ...office, radius: 150 })?.inside).toBe(false); // accuracy capped at 100
    expect(insideOffice(near, null)).toBeNull();
    expect(insideOffice(near, { lat: null, lng: null, radius: 100 })).toBeNull();
  });
  it('formats like the server', () => {
    expect(fmtDistance(40.9)).toBe('40 m');
    expect(fmtDistance(4200)).toBe('4.2 km');
    expect(fmtDistance(null)).toBe('?');
  });
});

describe('goals — same maths as performance.py', () => {
  it('weights progress and caps it at 120 %', () => {
    expect(weightedAchievement([
      { status: 'ACTIVE', progress: '50', weight: '30' },
      { status: 'ACTIVE', progress: '150', weight: '10' },     // counts as 120
      { status: 'PENDING', progress: '100', weight: '60' },    // not counted yet
    ])).toBe(67.5);
  });
  it('averages when no weights are set, and is empty without goals', () => {
    expect(weightedAchievement([{ status: 'ACTIVE', progress: '40', weight: '0' }, { status: 'COMPLETED', progress: '100', weight: '0' }])).toBe(70);
    expect(weightedAchievement([{ status: 'DRAFT', progress: '10', weight: '5' }])).toBeNull();
  });
  it('shows values in their unit', () => {
    expect(fmtGoalValue({ metric: 'CURRENCY', unit: '' }, '1200000.00')).toBe('₹12,00,000');
    expect(fmtGoalValue({ metric: 'PERCENT', unit: '' }, '85.50')).toBe('85.5%');
    expect(fmtGoalValue({ metric: 'BOOLEAN', unit: '' }, '1')).toBe('Done');
    expect(fmtGoalValue({ metric: 'NUMBER', unit: 'visits' }, '12.00')).toBe('12 visits');
  });
  it('only manual, active goals are updated by hand', () => {
    expect(canUpdateByHand({ status: 'ACTIVE', source: 'MANUAL' }, true)).toBe(true);
    expect(canUpdateByHand({ status: 'ACTIVE', source: 'ATTENDANCE' }, true)).toBe(false);
    expect(canUpdateByHand({ status: 'PENDING', source: 'MANUAL' }, true)).toBe(false);
    expect(canUpdateByHand({ status: 'ACTIVE', source: 'MANUAL' }, false)).toBe(false);
  });
  it('groups goals', () => {
    const g = groupGoals([{ status: 'ACTIVE' }, { status: 'PENDING' }, { status: 'DRAFT' }, { status: 'COMPLETED' }, { status: 'CANCELLED' }]);
    expect([g.active.length, g.waiting.length, g.done.length]).toEqual([1, 2, 1]);
  });
});
