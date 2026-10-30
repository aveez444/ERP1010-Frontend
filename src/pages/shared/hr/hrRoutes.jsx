// pages/shared/hr/hrRoutes.jsx — route objects for HR V1, used by src/router.jsx for /manager and /employee (like financeRoutes()).
// V1 = My HR, HR Command Centre, People, Attendance & leave, Payroll, Performance (+ HR settings, My profile).
// Every HR page sits under one layout route (HrShell): HR's own state, toasts, people search (Ctrl+K) and HR notifications.
// Each page downloads only when it is opened, and an error stays inside HR (hrFallbacks.jsx).
import { lazy, Suspense } from 'react'
import { Navigate } from 'react-router-dom'
import { HrLoading, HrRouteError } from './hrFallbacks'

// lazy() for a named export of a page file
const lazyPage = (load, name = 'default') => lazy(() => load().then(mod => ({ default: mod[name] })))

const HrShell = lazyPage(() => import('./HrShell'))   // HR's frame downloads with the first HR page
// "My …" pages need an employee record; without one they show how to link the login
const NeedsEmployee = lazyPage(() => import('./hrWidgets'), 'NeedsEmployee')
// HR-staff pages: same access rules as the menu (typing the address of a page you may not use shows a clear message)
const HrGate = lazyPage(() => import('./hrWidgets'), 'HrGate')

const MyHome = lazyPage(() => import('./MyHome'))
const HrDashboard = lazyPage(() => import('./HrDashboard'))
const EmployeeForm = lazyPage(() => import('./EmployeeForm'))
const EmployeeProfile = lazyPage(() => import('./EmployeeProfile'))
const Employees = lazyPage(() => import('./People'), 'Employees')
const OrgChart = lazyPage(() => import('./People'), 'OrgChart')
const Organisation = lazyPage(() => import('./People'), 'Organisation')
const Onboarding = lazyPage(() => import('./Lifecycle'), 'Onboarding')
const Exits = lazyPage(() => import('./Lifecycle'), 'Exits')
const Assets = lazyPage(() => import('./CompanyPages'), 'Assets')
const MyProfile = lazyPage(() => import('./CompanyPages'), 'MyProfile')
const Settings = lazyPage(() => import('./CompanyPages'), 'Settings')
const MyAttendance = lazyPage(() => import('./TimePages'), 'MyAttendance')
const TeamAttendance = lazyPage(() => import('./TimePages'), 'TeamAttendance')
const PunchRules = lazyPage(() => import('./TimePages'), 'PunchRules')
const MyLeave = lazyPage(() => import('./TimePages'), 'MyLeave')
const LeaveApprovals = lazyPage(() => import('./TimePages'), 'LeaveApprovals')
const LeaveCalendar = lazyPage(() => import('./TimePages'), 'LeaveCalendar')
const LeaveSetup = lazyPage(() => import('./TimePages'), 'LeaveSetup')
const MyPay = lazyPage(() => import('./PayPages'), 'MyPay')
const PayrollRuns = lazyPage(() => import('./PayPages'), 'PayrollRuns')
const PayrollRun = lazyPage(() => import('./PayPages'), 'PayrollRun')
const PayrollSetup = lazyPage(() => import('./PayPages'), 'PayrollSetup')
const Payslip = lazyPage(() => import('./PayPages'), 'Payslip')
const Loans = lazyPage(() => import('./PayPages'), 'Loans')
const Settlements = lazyPage(() => import('./PayPages'), 'Settlements')
const Declarations = lazyPage(() => import('./PayPages'), 'Declarations')
const Goals = lazyPage(() => import('./PerfPages'), 'Goals')
const Reviews = lazyPage(() => import('./PerfPages'), 'Reviews')
const Review = lazyPage(() => import('./PerfPages'), 'Review')
const Calibration = lazyPage(() => import('./PerfPages'), 'Calibration')
const Feedback = lazyPage(() => import('./PerfPages'), 'Feedback')
const OneOnOnes = lazyPage(() => import('./PerfPages'), 'OneOnOnes')

export default function hrRoutes(role) {
  return [{
    element: <Suspense fallback={<HrLoading />}><HrShell role={role} /></Suspense>,
    errorElement: <HrRouteError />,
    children: hrChildRoutes(),
  }]
}

function hrChildRoutes() {
  return [
    { path: 'hr', element: <Navigate to="home" replace /> },
    { path: 'hr/home', element: <MyHome /> },
    { path: 'hr/dashboard', element: <HrGate rule="dashboard" title="HR Command Centre"><HrDashboard /></HrGate> },
    { path: 'hr/people', element: <Employees /> },
    { path: 'hr/people/new', element: <HrGate rule="addEmployee" title="Add employee"><EmployeeForm /></HrGate> },
    { path: 'hr/people/:id', element: <EmployeeProfile /> },
    { path: 'hr/people/:id/edit', element: <HrGate rule="addEmployee" title="Edit employee"><EmployeeForm /></HrGate> },
    { path: 'hr/org-chart', element: <OrgChart /> },
    { path: 'hr/organisation', element: <HrGate rule="organisation" title="Departments & locations"><Organisation /></HrGate> },
    { path: 'hr/onboarding', element: <HrGate rule="joining" title="Joining & exits"><Onboarding /></HrGate> },
    { path: 'hr/exits', element: <HrGate rule="exits" title="Resignations"><Exits /></HrGate> },
    { path: 'hr/assets', element: <Assets /> },
    { path: 'hr/attendance', element: <NeedsEmployee title="My attendance"><MyAttendance /></NeedsEmployee> },
    { path: 'hr/attendance/team', element: <HrGate rule="teamAttendance" title="Team attendance"><TeamAttendance /></HrGate> },
    { path: 'hr/attendance/punch-rules', element: <HrGate rule="punchRules" title="Punch rules"><PunchRules /></HrGate> },
    { path: 'hr/attendance/regularisations', element: <Navigate to="../team?tab=regularisations" relative="path" replace /> },
    { path: 'hr/leave', element: <NeedsEmployee title="My leave"><MyLeave /></NeedsEmployee> },
    { path: 'hr/leave/approvals', element: <HrGate rule="leaveApprovals" title="Leave approvals"><LeaveApprovals /></HrGate> },
    { path: 'hr/leave/calendar', element: <LeaveCalendar /> },
    { path: 'hr/leave/setup', element: <HrGate rule="leaveSetup" title="Leave policy & holidays"><LeaveSetup /></HrGate> },
    { path: 'hr/me/pay', element: <NeedsEmployee title="My pay & tax"><MyPay /></NeedsEmployee> },
    { path: 'hr/me/payslips', element: <NeedsEmployee title="My pay & tax"><MyPay /></NeedsEmployee> },
    { path: 'hr/me/profile', element: <NeedsEmployee title="My profile"><MyProfile /></NeedsEmployee> },
    { path: 'hr/payroll', element: <HrGate rule="payroll" title="Payroll runs"><PayrollRuns /></HrGate> },
    { path: 'hr/payroll/runs/:id', element: <HrGate rule="payroll" title="Payroll run"><PayrollRun /></HrGate> },
    { path: 'hr/payroll/setup', element: <HrGate rule="payroll" title="Salary structures"><PayrollSetup /></HrGate> },
    { path: 'hr/payroll/payslip/:id', element: <Payslip /> },
    { path: 'hr/payroll/loans', element: <Loans /> },
    { path: 'hr/payroll/settlements', element: <HrGate rule="payroll" title="Full & final"><Settlements /></HrGate> },
    { path: 'hr/payroll/declarations', element: <HrGate rule="payroll" title="Tax declarations"><Declarations /></HrGate> },
    { path: 'hr/performance', element: <Goals scope="mine" /> },
    { path: 'hr/performance/my', element: <Goals scope="mine" /> },
    { path: 'hr/performance/team', element: <HrGate rule="teamPerformance" title="Team goals"><Goals scope="team" /></HrGate> },
    { path: 'hr/performance/company', element: <Goals scope="company" /> },
    { path: 'hr/performance/reviews', element: <Reviews /> },
    { path: 'hr/performance/reviews/:id', element: <Review /> },
    { path: 'hr/performance/calibration', element: <HrGate rule="teamPerformance" title="Calibration & 9-box"><Calibration /></HrGate> },
    { path: 'hr/performance/feedback', element: <Feedback /> },
    { path: 'hr/performance/one-on-ones', element: <OneOnOnes /> },
    { path: 'hr/settings', element: <HrGate rule="settings" title="HR settings"><Settings /></HrGate> },
  ]
}
