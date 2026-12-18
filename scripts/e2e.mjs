// End-to-end API, auth, role-guard, validation, and AI smoke test suite.
// Usage: npm test (requires app running at BASE_URL, default http://localhost:3000)

const BASE = process.env.BASE_URL || 'http://localhost:3000';

async function req(path, opts = {}) {
  const res = await fetch(BASE + path, { redirect: 'manual', ...opts });
  let json = null;
  const ct = res.headers.get('content-type') || '';
  if (ct.includes('application/json')) {
    json = await res.json();
  }
  return { status: res.status, headers: res.headers, json };
}

function getCookie(res) {
  const raw = res.headers.get('set-cookie') || '';
  const m = raw.match(/cp_session=([^;]+)/);
  return m ? `cp_session=${m[1]}` : '';
}

async function main() {
  const results = [];
  const check = (name, pass, detail = '') => {
    results.push({ name, pass, detail });
    console.log(`${pass ? 'PASS' : 'FAIL'} | ${name}${detail ? ` -> ${detail}` : ''}`);
  };

  // 1. Unauthenticated guards
  const rRoot = await req('/');
  check(
    'GET / unauth redirects to /login',
    rRoot.status === 307 && rRoot.headers.get('location')?.includes('/login')
  );
  const rMgr = await req('/manager');
  check(
    'GET /manager unauth redirects',
    rMgr.status === 307 && rMgr.headers.get('location')?.includes('/login')
  );
  const rEmp = await req('/employee');
  check(
    'GET /employee unauth redirects',
    rEmp.status === 307 && rEmp.headers.get('location')?.includes('/login')
  );
  check('GET /api/team unauth 401', (await req('/api/team')).status === 401);
  check('GET /api/reviews unauth 401', (await req('/api/reviews')).status === 401);
  check(
    'POST /api/reviews unauth 401',
    (await req('/api/reviews', { method: 'POST' })).status === 401
  );
  check(
    'POST /api/ai/review-assist unauth 401',
    (await req('/api/ai/review-assist', { method: 'POST' })).status === 401
  );
  check(
    'GET /api/ai/trend-summary unauth 401',
    (await req('/api/ai/trend-summary')).status === 401
  );

  // 2. Demo status
  const rDemo = await req('/api/demo-status');
  check(
    'GET /api/demo-status 200',
    rDemo.status === 200 && Boolean(rDemo.json?.statuses?.['emp-01'])
  );

  // 3. Login
  const rBadLogin = await req('/api/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username: 'priya.nair', password: 'wrong' }),
  });
  check('POST /api/login bad password 401', rBadLogin.status === 401);

  const rMgrLogin = await req('/api/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username: 'priya.nair', password: 'password123' }),
  });
  const mgrCookie = getCookie(rMgrLogin);
  check('POST /api/login manager 200 + cookie', rMgrLogin.status === 200 && Boolean(mgrCookie));

  // 4. Manager flows
  check(
    'GET /manager as manager 200',
    (await req('/manager', { headers: { Cookie: mgrCookie } })).status === 200
  );
  const rMgrOnEmp = await req('/employee', { headers: { Cookie: mgrCookie } });
  check(
    'GET /employee as manager redirects to /manager',
    rMgrOnEmp.status === 307 && rMgrOnEmp.headers.get('location')?.includes('/manager')
  );

  const rTeam = await req('/api/team', { headers: { Cookie: mgrCookie } });
  check(
    'GET /api/team returns 20 employees',
    rTeam.status === 200 && rTeam.json?.employees?.length === 20
  );

  const rMgrRevs = await req('/api/reviews?employeeId=emp-01', {
    headers: { Cookie: mgrCookie },
  });
  check(
    'GET /api/reviews?employeeId=emp-01 200',
    rMgrRevs.status === 200 && rMgrRevs.json?.reviews?.length > 0
  );

  const rDup = await req('/api/reviews', {
    method: 'POST',
    headers: { Cookie: mgrCookie, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      employeeId: 'emp-01',
      reviewMonth: '2026-12',
      outputQuality: 4,
      attendance: 4,
      teamwork: 4,
      comment: 'Testing duplicate review month rejection.',
    }),
  });
  check('POST /api/reviews duplicate returns 409', rDup.status === 409);

  const rFuture = await req('/api/reviews', {
    method: 'POST',
    headers: { Cookie: mgrCookie, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      employeeId: 'emp-04',
      reviewMonth: '2027-01',
      outputQuality: 4,
      attendance: 4,
      teamwork: 4,
      comment: 'Testing future month rejection.',
    }),
  });
  check('POST /api/reviews future month returns 400', rFuture.status === 400);

  const rBadScore = await req('/api/reviews', {
    method: 'POST',
    headers: { Cookie: mgrCookie, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      employeeId: 'emp-04',
      reviewMonth: '2026-12',
      outputQuality: 6,
      attendance: 4,
      teamwork: 4,
      comment: 'Testing out of range score validation.',
    }),
  });
  check('POST /api/reviews score=6 returns 400', rBadScore.status === 400);

  const rAiEmpty = await req('/api/ai/review-assist', {
    method: 'POST',
    headers: { Cookie: mgrCookie, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      outputQuality: 3,
      attendance: 4,
      teamwork: 2,
      draftComment: '',
      department: 'Engineering',
    }),
  });
  check(
    'POST /api/ai/review-assist empty draft 200',
    rAiEmpty.status === 200 && Boolean(rAiEmpty.json?.improved_comment),
    `source=${rAiEmpty.json?.source}`
  );

  const rAiMismatch = await req('/api/ai/review-assist', {
    method: 'POST',
    headers: { Cookie: mgrCookie, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      outputQuality: 5,
      attendance: 5,
      teamwork: 2,
      draftComment: 'Everything was amazing and great teamwork all month!',
      department: 'Logistics',
    }),
  });
  check(
    'POST /api/ai/review-assist mismatch 200',
    rAiMismatch.status === 200 && Boolean(rAiMismatch.json?.improved_comment),
    `source=${rAiMismatch.json?.source}`
  );

  // 5. Employee flows
  const rEmpLogin = await req('/api/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username: 'aarav.mehta', password: 'password123' }),
  });
  const empCookie = getCookie(rEmpLogin);
  check('POST /api/login employee 200 + cookie', rEmpLogin.status === 200 && Boolean(empCookie));

  check(
    'GET /employee as employee 200',
    (await req('/employee', { headers: { Cookie: empCookie } })).status === 200
  );
  const rEmpOnMgr = await req('/manager', { headers: { Cookie: empCookie } });
  check(
    'GET /manager as employee redirects to /employee',
    rEmpOnMgr.status === 307 && rEmpOnMgr.headers.get('location')?.includes('/employee')
  );

  check(
    'GET /api/reviews own 200',
    (await req('/api/reviews', { headers: { Cookie: empCookie } })).status === 200
  );
  check(
    'GET /api/reviews other employee 403',
    (await req('/api/reviews?employeeId=emp-02', { headers: { Cookie: empCookie } })).status ===
      403
  );
  check(
    'GET /api/team as employee 403',
    (await req('/api/team', { headers: { Cookie: empCookie } })).status === 403
  );
  check(
    'POST /api/reviews as employee 403',
    (await req('/api/reviews', { method: 'POST', headers: { Cookie: empCookie } })).status === 403
  );
  check(
    'POST /api/ai/review-assist as employee 403',
    (
      await req('/api/ai/review-assist', {
        method: 'POST',
        headers: { Cookie: empCookie },
      })
    ).status === 403
  );

  const rTrend = await req('/api/ai/trend-summary', { headers: { Cookie: empCookie } });
  check(
    'GET /api/ai/trend-summary own 200',
    rTrend.status === 200 && Boolean(rTrend.json?.summary),
    `source=${rTrend.json?.source}`
  );
  check(
    'GET /api/ai/trend-summary other employee 403',
    (await req('/api/ai/trend-summary?employeeId=emp-02', { headers: { Cookie: empCookie } }))
      .status === 403
  );

  // 6. Logout
  const rLogout = await req('/api/logout', { method: 'POST', headers: { Cookie: empCookie } });
  check(
    'POST /api/logout 200 clears cookie',
    rLogout.status === 200 && (rLogout.headers.get('set-cookie') || '').includes('Max-Age=0')
  );

  const passed = results.filter((r) => r.pass).length;
  console.log(`\nSUMMARY: ${passed}/${results.length} passed`);
  if (passed !== results.length) process.exit(1);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
