// pages/shared/hr/hrNav.jsx — sidebar menu, filtered by what the signed-in person may use.
// In the ERP merge this becomes the "HR & People" group of Sidebar.jsx.

const svg = children => (
  <svg width="16" height="16" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">{children}</svg>
)

export const HrIcons = {
  home: svg(<><path d="M3 11l9-8 9 8" /><path d="M5 10v10h14V10" /></>),
  dashboard: svg(<path d="M3 3h7v9H3zM14 3h7v5h-7zM14 12h7v9h-7zM3 16h7v5H3z" />),
  people: svg(<><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" /><circle cx="9" cy="7" r="4" /><path d="M23 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75" /></>),
  time: svg(<><circle cx="12" cy="12" r="10" /><path d="M12 6v6l4 2" /></>),
  leave: svg(<><path d="M19 4H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6a2 2 0 0 0-2-2z" /><path d="M16 2v4M8 2v4M3 10h18M9 16l2 2 4-4" /></>),
  pay: svg(<><rect x="2" y="5" width="20" height="14" rx="2" /><path d="M2 10h20M6 15h4" /></>),
  expense: svg(<><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" /><path d="M14 2v6h6M9 13h6M9 17h4" /></>),
  perf: svg(<><circle cx="12" cy="12" r="10" /><circle cx="12" cy="12" r="6" /><circle cx="12" cy="12" r="2" /></>),
  field: svg(<><path d="M21 10c0 7-9 13-9 13S3 17 3 10a9 9 0 1 1 18 0z" /><circle cx="12" cy="10" r="3" /></>),
  talent: svg(<><circle cx="12" cy="8" r="7" /><path d="M8.2 13.9L7 23l5-3 5 3-1.2-9.1" /></>),
  company: svg(<><path d="M3 21h18M5 21V7l8-4v18M19 21V11l-6-4" /><path d="M9 9v.01M9 12v.01M9 15v.01" /></>),
  settings: svg(<><circle cx="12" cy="12" r="3" /><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" /></>),
}

export function buildHrNav(hrState) {
  const { base: b, can, canAny, isManager } = hrState
  const mgr = isManager
  const groups = [
    { label: 'My HR', path: `${b}/home`, icon: HrIcons.home },
    (canAny('employee.view_all', 'reports.view') || mgr) && { label: 'HR Command Centre', path: `${b}/dashboard`, icon: HrIcons.dashboard },
    {
      label: 'People', icon: HrIcons.people, children: [
        { label: 'Employee directory', path: `${b}/people` },
        { label: 'Org chart', path: `${b}/org-chart` },
        can('employee.manage') && { label: 'Add employee', path: `${b}/people/new` },
        canAny('employee.manage', 'employee.view_all') && { label: 'Joining & exits', path: `${b}/onboarding` },
        (canAny('employee.manage') || mgr) && { label: 'Resignations', path: `${b}/exits` },
        can('org.manage') && { label: 'Departments & locations', path: `${b}/organisation` },
        { label: 'Company assets', path: `${b}/assets` },
      ],
    },
    {
      label: 'Attendance & leave', icon: HrIcons.time, children: [
        { label: 'My attendance', path: `${b}/attendance` },
        { label: 'My leave', path: `${b}/leave` },
        (mgr || can('attendance.view_all')) && { label: 'Team attendance', path: `${b}/attendance/team` },
        canAny('employee.manage', 'attendance.manage') && { label: 'Punch rules', path: `${b}/attendance/punch-rules` },
        (mgr || canAny('leave.view_all', 'leave.approve_all')) && { label: 'Leave approvals', path: `${b}/leave/approvals` },
        { label: 'Leave calendar', path: `${b}/leave/calendar` },
        can('leave.manage') && { label: 'Leave policy & holidays', path: `${b}/leave/setup` },
      ],
    },
    {
      label: 'Payroll', icon: HrIcons.pay, children: [
        { label: 'My pay & tax', path: `${b}/me/pay` },
        can('payroll.view') && { label: 'Payroll runs', path: `${b}/payroll` },
        can('payroll.view') && { label: 'Salary structures', path: `${b}/payroll/setup` },
        { label: 'Loans & advances', path: `${b}/payroll/loans` },
        can('payroll.view') && { label: 'Full & final', path: `${b}/payroll/settlements` },
        can('payroll.view') && { label: 'Tax declarations', path: `${b}/payroll/declarations` },
      ],
    },
    {
      label: 'Performance', icon: HrIcons.perf, children: [
        { label: 'My goals', path: `${b}/performance` },
        (mgr || can('performance.view_all')) && { label: 'Team goals', path: `${b}/performance/team` },
        { label: 'Company OKRs', path: `${b}/performance/company` },
        { label: 'Reviews', path: `${b}/performance/reviews` },
        (mgr || can('performance.view_all')) && { label: 'Calibration & 9-box', path: `${b}/performance/calibration` },
        { label: 'Feedback & kudos', path: `${b}/performance/feedback` },
        { label: '1:1 meetings', path: `${b}/performance/one-on-ones` },
      ],
    },
    canAny('settings.manage', 'access.manage') && { label: 'HR settings', path: `${b}/settings`, icon: HrIcons.settings },
  ]
  return groups.filter(Boolean).map(g => (g.children ? { ...g, children: g.children.filter(Boolean) } : g)).filter(g => !g.children || g.children.length)
}
