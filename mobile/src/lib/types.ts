// Shapes of the HR API responses this app uses. They match apps/hr in BOTH backends
// (ERP 44 code/ApoCorp-Backend and the standalone ApoCorp-HR) — checked by contract/test_webapp_contract.py.
// Decimal fields arrive as strings ("12.50"); dates as "YYYY-MM-DD"; times as ISO strings with offset.

export type Decimal = string | number;

export interface EmployeeBrief {
  id: number;
  name: string;
  code: string;
  first_name: string;
  designation: string;
  department: string;
  work_mode: 'OFFICE' | 'FIELD' | 'HYBRID' | 'REMOTE' | string;
  photo: string | null;
  manager: string;
  location: string;
}

export interface Me {
  role: string;
  role_label: string;
  capabilities: string[];
  is_line_manager: boolean;
  team_size: number;
  employee: EmployeeBrief | null;
  company: string;
  username: string;
  full_name: string;
  unread: number;
  today: string;
}

export type PunchRule = 'OFFICE' | 'ANYWHERE' | 'DISABLED';

export interface TodayPunch {
  kind: 'IN' | 'OUT';
  at: string;
  ok: boolean | null;
  distance: number | null;
  location: string;
}

export interface TodayAttendance {
  status: string | null;
  status_label: string;
  first_in: string | null;
  last_out: string | null;
  worked_minutes: number;
  late_minutes: number;
  punched_in: boolean;
  punches: TodayPunch[];
  office: { name: string; lat: number | null; lng: number | null; radius: number } | null;
  work_mode: string;
  shift: string;
  punch_rule: PunchRule;
  punch_rule_text: string;
}

export interface Holiday {
  id?: number;
  date: string;
  name: string;
  optional?: boolean;
  is_optional?: boolean;
  location?: number | null;
  location_name?: string;
}

export interface Home {
  employee: EmployeeBrief | null;
  today: string;
  attendance?: TodayAttendance;
  month?: { present: number; half: number; absent: number; leave: number; late: number };
  holidays: Holiday[];
}

export interface PunchResult {
  detail: string;
  punch: { id: number; kind: 'IN' | 'OUT'; at: string; distance_m: number | null; geofence_ok: boolean | null; location_name: string };
}

/** One worked-out day from GET /api/hr/attendance/ */
export interface AttendanceDay {
  id: number;
  date: string;
  status: 'P' | 'A' | 'HD' | 'L' | 'H' | 'WO' | 'OD' | 'WFH' | 'NJ' | string;
  status_label: string;
  first_in: string | null;
  last_out: string | null;
  worked_minutes: number;
  late_minutes: number;
  early_out_minutes: number;
  overtime_minutes: number;
  leave_name: string;
  remarks: string;
  source: string;
}

export interface AttendancePunch {
  id: number;
  at: string;
  kind: 'IN' | 'OUT';
  distance_m: number | null;
  geofence_ok: boolean | null;
  location_name: string;
  source: string;
}

export interface AttendanceList {
  employee: { id: number; name: string; shift: string };
  rows: AttendanceDay[];
  punches: AttendancePunch[];
}

export interface LeaveBalance {
  leave_type: number;
  code: string;
  name: string;
  color: string;
  is_paid: boolean;
  unlimited: boolean;
  allow_half_day: boolean;
  annual_quota: Decimal;
  credited: Decimal;
  taken: Decimal;
  pending: Decimal;
  balance: Decimal;
  available: Decimal | null;
  applicable: boolean;
}

export interface Balances {
  year: number;
  year_start: string;
  year_end: string;
  types: LeaveBalance[];
}

export type LeaveStatus = 'PENDING' | 'APPROVED' | 'REJECTED' | 'CANCELLED';

export interface LeaveRequest {
  id: number;
  leave_type: number;
  leave_name: string;
  leave_color: string;
  start_date: string;
  end_date: string;
  half: '' | 'FIRST' | 'SECOND';
  days: Decimal;
  reason: string;
  status: LeaveStatus;
  status_label: string;
  approver_name: string;
  decision_note: string;
  created_at: string;
  attachment_url: string | null;
}

export interface LeavePreview {
  days: Decimal;
  skipped?: { date: string; why: string }[];
  team_away?: { name: string; from: string; to: string; status: string }[];
}

export type GoalHealth = 'ON_TRACK' | 'AT_RISK' | 'OFF_TRACK' | 'DONE' | 'NOT_STARTED';
export type GoalStatus = 'DRAFT' | 'PENDING' | 'ACTIVE' | 'COMPLETED' | 'CANCELLED';

export interface Goal {
  id: number;
  title: string;
  description: string;
  kind: string;
  category: string;
  metric: 'NUMBER' | 'CURRENCY' | 'PERCENT' | 'MILESTONE' | 'BOOLEAN';
  direction: 'UP' | 'DOWN';
  unit: string;
  start_value: Decimal;
  target_value: Decimal;
  current_value: Decimal;
  weight: Decimal;
  start_date: string;
  due_date: string;
  source: string;
  source_label: string;
  status: GoalStatus;
  status_label: string;
  progress: Decimal;
  health: GoalHealth;
  health_label: string;
  expected: Decimal;
  cycle_name: string;
  parent_title: string;
  manager_comment: string;
  last_checkin_at: string | null;
}

export interface GoalCheckIn {
  id: number;
  value: Decimal;
  progress: Decimal;
  confidence: 'ON_TRACK' | 'AT_RISK' | 'OFF_TRACK';
  comment: string;
  is_auto: boolean;
  by: string;
  created_at: string;
}

export interface GoalDetail extends Goal {
  checkins: GoalCheckIn[];
  can_checkin: boolean;
  can_manage: boolean;
}
