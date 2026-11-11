"""
Contract test: every HR API call the web app makes, sent exactly as the app sends it, to a REAL HR backend.

It runs inside the backend's own Django test runner, so it uses a brand-new throwaway test database
(the made-up demo company `hrdemo` is loaded into it) — no server is started and no real company data is read
or changed. Uploaded test files go to a temporary folder that is deleted afterwards.

Run it against either backend (paste-ready commands are in README.md / the Word guide):
  ERP:         cd "...\\ApoCorp-Backend\\ApoCorp-Backend"   then   ..\\venv\\Scripts\\python manage.py test "<webapp>\\contract"
  Standalone:  cd "...\\ApoCorp-HR\\backend"                then   venv\\Scripts\\python manage.py test "<webapp>\\contract"

Set CONTRACT_OUT=<folder> to also save the (made-up) answers as JSON — the web app's screen tests use them.
"""
import json
import os
import shutil
import tempfile
from datetime import date, timedelta

from django.core.management import call_command
from django.test import TestCase, override_settings

from apps.hr import models as m
from apps.hr.common import today

COMPANY, USER, PASSWORD = 'hrdemo', 'emp.neha', 'Demo@12345'   # office worker with a manager (demo data)
PNG_1PX = (b'\x89PNG\r\n\x1a\n\x00\x00\x00\rIHDR\x00\x00\x00\x01\x00\x00\x00\x01\x08\x06\x00\x00\x00\x1f\x15\xc4\x89'
           b'\x00\x00\x00\rIDATx\x9cc\xf8\xff\xff?\x00\x05\xfe\x02\xfe\xa7\x35\x81\x84\x00\x00\x00\x00IEND\xaeB`\x82')
MEDIA = tempfile.mkdtemp(prefix='apocorp-webapp-contract-')


def keys(obj, *names):
    missing = [n for n in names if n not in obj]
    assert not missing, f'missing keys {missing} in {sorted(obj)[:40]}'


@override_settings(MEDIA_ROOT=MEDIA, ALLOWED_HOSTS=['testserver', 'localhost'])
class WebAppContract(TestCase):
    saved = {}

    @classmethod
    def setUpTestData(cls):
        call_command('load_hr_demo', verbosity=0)

    @classmethod
    def tearDownClass(cls):
        super().tearDownClass()
        shutil.rmtree(MEDIA, ignore_errors=True)
        out = os.environ.get('CONTRACT_OUT')
        if out:
            os.makedirs(out, exist_ok=True)
            for name, data in cls.saved.items():
                with open(os.path.join(out, f'{name}.json'), 'w', encoding='utf-8') as f:
                    json.dump(data, f, indent=1, ensure_ascii=False, default=str)

    # ── helpers: the same headers the web app sends ──
    def login(self):
        r = self.client.post('/api/accounts/login/', {'company_code': COMPANY, 'username': USER, 'password': PASSWORD},
                             content_type='application/json')
        self.assertEqual(r.status_code, 200, r.content)
        d = r.json()
        keys(d, 'access', 'refresh', 'tenant_id')
        self.auth = {'HTTP_AUTHORIZATION': f'Bearer {d["access"]}', 'HTTP_X_TENANT_ID': str(d['tenant_id'])}
        self.refresh = d['refresh']
        return d

    def get(self, path, save=None, **params):
        r = self.client.get(f'/api/hr/{path}', params, **self.auth)
        self.assertEqual(r.status_code, 200, f'{path}: {r.content[:300]}')
        if save:
            self.saved[save] = r.json()
        return r.json()

    def post(self, path, body=None, expect=200, save=None, multipart=False):
        if multipart:
            r = self.client.post(f'/api/hr/{path}', body or {}, **self.auth)
        else:
            r = self.client.post(f'/api/hr/{path}', body or {}, content_type='application/json', **self.auth)
        self.assertEqual(r.status_code, expect, f'{path}: {r.content[:300]}')
        if save:
            self.saved[save] = r.json()
        return r.json()

    # ── the contract ──
    def test_sign_in_answers(self):
        r = self.client.post('/api/accounts/login/', {'company_code': COMPANY, 'username': USER, 'password': 'wrong'},
                             content_type='application/json')
        self.assertIn(r.status_code, (400, 401))
        self.assertTrue(r.json().get('detail') or r.json().get('error'), 'wrong password must come with a message')
        self.login()
        me = self.get('me/', save='me')
        keys(me, 'role', 'role_label', 'is_line_manager', 'employee', 'company', 'username', 'full_name', 'today')
        keys(me['employee'], 'id', 'name', 'code', 'first_name', 'designation', 'department', 'work_mode', 'manager', 'location')
        # The web app tries a token refresh on 401: the standalone HR has the endpoint, the ERP answers 404 (→ sign in again).
        rr = self.client.post('/api/accounts/token/refresh/', {'refresh': self.refresh}, content_type='application/json')
        self.assertIn(rr.status_code, (200, 404))
        if rr.status_code == 200:
            keys(rr.json(), 'access')
        # Another company's id in the header must never work (ERP: 403 from TenantMemberJWTAuthentication).
        other = dict(self.auth, HTTP_X_TENANT_ID='00000000-0000-0000-0000-000000000000')
        self.assertNotEqual(self.client.get('/api/hr/me/', **other).status_code, 200)

    def test_today_and_punch(self):
        self.login()
        home = self.get('home/', save='home')
        keys(home, 'employee', 'today', 'attendance', 'month', 'holidays')
        att = home['attendance']
        keys(att, 'status', 'status_label', 'first_in', 'last_out', 'worked_minutes', 'late_minutes', 'punched_in', 'punches',
             'office', 'work_mode', 'shift', 'punch_rule', 'punch_rule_text')
        self.assertIn(att['punch_rule'], ('OFFICE', 'ANYWHERE', 'DISABLED'))
        keys(home['month'], 'present', 'half', 'absent', 'leave', 'late')
        office = att['office']
        self.assertIsNotNone(office, 'demo worker has an office location')
        keys(office, 'name', 'lat', 'lng', 'radius')

        emp = m.Employee.objects.get(user__username=USER)
        m.AttendancePunch.objects.filter(employee=emp, at__date=today()).delete()   # clean start for today (test DB only)
        emp.punch_rule = 'OFFICE'
        emp.save(update_fields=['punch_rule'])
        # 1) Far from the office with the OFFICE rule → refused with a readable message.
        far = self.post('attendance/punch/', {'kind': 'IN', 'lat': '19.076090', 'lng': '72.877426', 'accuracy': 20}, expect=400)
        self.assertIn('away from', far['detail'])
        self.saved['punch_refused'] = far
        # 2) No location with the OFFICE rule → refused.
        self.assertIn('location', self.post('attendance/punch/', {'kind': 'IN'}, expect=400)['detail'].lower())
        # 3) At the office → accepted, the server records the time and the distance.
        ok = self.post('attendance/punch/', {'kind': 'IN', 'lat': f'{office["lat"]:.6f}', 'lng': f'{office["lng"]:.6f}', 'accuracy': 12},
                       save='punch_ok')
        keys(ok, 'detail', 'punch')
        keys(ok['punch'], 'id', 'kind', 'at', 'distance_m', 'geofence_ok', 'location_name')
        self.assertEqual(ok['punch']['kind'], 'IN')
        self.assertTrue(ok['punch']['geofence_ok'])
        # 4) A second tap within a minute → refused (protects against double taps).
        self.post('attendance/punch/', {'kind': 'OUT', 'lat': f'{office["lat"]:.6f}', 'lng': f'{office["lng"]:.6f}'}, expect=400)
        after = self.get('home/', save='home_punched_in')['attendance']
        self.assertTrue(after['punched_in'])
        self.assertEqual(after['punches'][-1]['kind'], 'IN')
        keys(after['punches'][-1], 'kind', 'at', 'ok', 'distance', 'location')
        # 5) Punching switched off → refused.
        emp.punch_rule = 'DISABLED'
        emp.save(update_fields=['punch_rule'])
        self.assertEqual(self.get('home/')['attendance']['punch_rule'], 'DISABLED')
        self.post('attendance/punch/', {'kind': 'OUT', 'lat': f'{office["lat"]:.6f}', 'lng': f'{office["lng"]:.6f}'}, expect=400)

    def test_calendar_sources(self):
        self.login()
        t = today()
        start = t.replace(day=1)
        cal = self.get('attendance/', save='attendance', **{'from': str(start), 'to': str(t)})
        keys(cal, 'employee', 'rows', 'punches')
        self.assertTrue(cal['rows'], 'demo has worked-out days this month')
        for row in cal['rows']:
            keys(row, 'date', 'status', 'status_label', 'first_in', 'last_out', 'worked_minutes', 'late_minutes',
                 'overtime_minutes', 'leave_name', 'remarks')
        for p in cal['punches']:
            keys(p, 'id', 'at', 'kind', 'location_name')
        # Last month too (the calendar's back arrow).
        prev_end = start - timedelta(days=1)
        self.get('attendance/', save='attendance_prev', **{'from': str(prev_end.replace(day=1)), 'to': str(prev_end)})
        # The ERP's HR (29 Oct security fix, viewbase.check_span) refuses huge ranges with a readable message.
        # The older standalone HR has no such cap — the web app never asks for more than one month either way.
        from apps.hr import viewbase
        r = self.client.get('/api/hr/attendance/', {'from': str(t - timedelta(days=400)), 'to': str(t)}, **self.auth)
        if hasattr(viewbase, 'check_span'):
            self.assertEqual(r.status_code, 400)
            self.assertIn('detail', r.json())
        else:
            print('\n  NOTE: this backend has no date-range cap (viewbase.check_span) — a 400-day request was answered.')
        hols = self.get('holidays/', save='holidays', year=t.year)
        self.assertTrue(hols, 'demo company has holidays')
        keys(hols[0], 'date', 'name', 'is_optional', 'location', 'location_name')
        self.get('leave/requests/', save='leave_requests_month', scope='mine', **{'from': str(start), 'to': str(t + timedelta(days=31))})

    def test_leave_flow(self):
        self.login()
        bal = self.get('leave/balances/', save='balances')
        keys(bal, 'year', 'year_start', 'year_end', 'types')
        usable = [b for b in bal['types'] if b['applicable'] and not b['unlimited'] and float(b['available'] or 0) >= 1]
        self.assertTrue(usable, 'demo worker has leave available')
        for b in bal['types']:
            keys(b, 'leave_type', 'code', 'name', 'color', 'is_paid', 'unlimited', 'allow_half_day', 'credited', 'taken',
                 'pending', 'balance', 'available', 'applicable')
        reqs = self.get('leave/requests/', save='leave_requests', scope='mine')
        for r in reqs:
            keys(r, 'id', 'leave_type', 'leave_name', 'leave_color', 'start_date', 'end_date', 'half', 'days', 'reason',
                 'status', 'status_label', 'approver_name', 'decision_note', 'created_at', 'attachment_url')

        lt = usable[0]['leave_type']
        # A weekday far enough ahead to pass any notice rule and avoid the demo's own requests - and early enough that
        # this date and the one a week later (with the document) stay in this leave year: next year's leave is not
        # credited until it starts, so a date in January would be refused for "0 days available".
        year_end = date(today().year, 12, 31)
        day = max(today() + timedelta(days=8), min(today() + timedelta(days=45), year_end - timedelta(days=16)))
        while day.weekday() >= 5 or m.Holiday.objects.filter(date=day).exists():
            day += timedelta(days=1)
        preview = self.post('leave/requests/preview/', {'leave_type': lt, 'start_date': str(day), 'end_date': str(day), 'half': ''},
                            save='leave_preview')
        keys(preview, 'days', 'skipped', 'team_away')
        self.assertEqual(float(preview['days']), 1.0)

        made = self.post('leave/requests/', {'leave_type': str(lt), 'start_date': str(day), 'end_date': str(day), 'half': '',
                                             'reason': 'Family function'}, expect=201, save='leave_created')
        self.assertEqual(made['status'], 'PENDING')
        # Same dates again → refused with a readable message (overlap rule).
        dup = self.post('leave/requests/', {'leave_type': str(lt), 'start_date': str(day), 'end_date': str(day), 'half': ''}, expect=400)
        self.assertIn('already', dup['detail'])
        cancelled = self.post(f'leave/requests/{made["id"]}/cancel/', {}, save='leave_cancelled')
        self.assertEqual(cancelled['status'], 'CANCELLED')

        # With a document (multipart, as the app sends a phone photo).
        from django.core.files.uploadedfile import SimpleUploadedFile
        day2 = day + timedelta(days=7)
        while day2.weekday() >= 5 or m.Holiday.objects.filter(date=day2).exists():
            day2 += timedelta(days=1)
        with_doc = self.post('leave/requests/', {'leave_type': str(lt), 'start_date': str(day2), 'end_date': str(day2), 'half': '',
                                                 'reason': 'Doctor visit', 'attachment': SimpleUploadedFile('note.png', PNG_1PX, 'image/png')},
                             expect=201, multipart=True)
        self.assertTrue(with_doc['attachment_url'])
        # Someone else's request cannot be cancelled by this worker.
        other = m.LeaveRequest.objects.exclude(employee__user__username=USER).filter(status='PENDING').first()
        if other:
            r = self.client.post(f'/api/hr/leave/requests/{other.id}/cancel/', {}, content_type='application/json', **self.auth)
            self.assertIn(r.status_code, (403, 404))

    def test_goals(self):
        self.login()
        goals = self.get('performance/goals/', save='goals', scope='mine')
        self.assertTrue(goals, 'demo worker has goals')
        for g in goals:
            keys(g, 'id', 'title', 'description', 'metric', 'direction', 'unit', 'target_value', 'current_value', 'weight',
                 'start_date', 'due_date', 'source', 'source_label', 'status', 'status_label', 'progress', 'health', 'expected',
                 'cycle_name', 'parent_title', 'manager_comment')
        emp = m.Employee.objects.get(user__username=USER)
        self.assertTrue(all(g['employee'] == emp.id for g in goals), 'scope=mine returns only my goals')
        detail = self.get(f'performance/goals/{goals[0]["id"]}/', save='goal_detail')
        keys(detail, 'checkins', 'can_checkin', 'can_manage')
        for c in detail['checkins']:
            keys(c, 'id', 'value', 'progress', 'confidence', 'comment', 'by', 'created_at')
        manual = next((g for g in goals if g['status'] == 'ACTIVE' and g['source'] == 'MANUAL'), None)
        if manual:
            before = float(manual['current_value'])
            res = self.post(f'performance/goals/{manual["id"]}/checkin/', {'value': before + 1, 'confidence': 'AT_RISK',
                                                                            'comment': 'Halfway there'}, save='goal_checkin')
            keys(res, 'checkin', 'goal')
            self.assertEqual(float(res['goal']['current_value']), before + 1)
        # Another person's goal is not visible / not updatable.
        other = m.Goal.objects.exclude(employee=emp).filter(employee__isnull=False, is_private=True).first()
        if other:
            self.assertIn(self.client.get(f'/api/hr/performance/goals/{other.id}/', **self.auth).status_code, (403, 404))

    def test_sign_out(self):
        self.login()
        r = self.client.post('/api/accounts/logout/', {'refresh': self.refresh}, content_type='application/json', **self.auth)
        self.assertIn(r.status_code, (200, 205, 400))
