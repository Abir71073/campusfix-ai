import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import express from 'express';
import { once } from 'node:events';
import jwt from 'jsonwebtoken';
import { analyzeComplaint, clusterComplaint } from '../src/ai/analyzer.ts';

process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'temporary-test-secret';
delete process.env.GROQ_API_KEY;
const { client } = await import('../src/db/index.ts');
const { initDb } = await import('../src/db/init.ts');
const { complaintsRouter } = await import('../src/api/complaints.ts');
const { analyticsRouter } = await import('../src/api/analytics.ts');

const app = express();
app.use(express.json());
app.use('/reports', complaintsRouter);
app.use('/analytics', analyticsRouter);
const server = app.listen(0, '127.0.0.1');
before(async () => {
  if (!server.listening) await once(server, 'listening');
  await initDb();
  await client.exec(`insert into users (name,email,password) values
    ('First','first@example.test','unused'), ('Second','second@example.test','unused')`);
});
after(async () => {
  server.close();
  await client.close();
});

async function request(path: string, id = 1, body?: object, expected = 200) {
  const address = server.address();
  assert(address && typeof address !== 'string');
  const token = jwt.sign({ id, role: 'ADMIN' }, process.env.JWT_SECRET!);
  const result = await fetch('http://127.0.0.1:' + address.port + path, {
    headers: { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' },
    method: body ? 'POST' : 'GET', body: JSON.stringify(body)
  });
  const data = await result.json();
  assert.equal(result.status, expected, JSON.stringify(data));
  return data;
}
const report = (location: string, description: string, id = 1) =>
  request('/reports', id, { location, description });

test('reject unknown rooms and blank descriptions', async () => {
  await request('/reports', 1, { location: 'XYZ', description: 'broken fan' }, 400);
  await request('/reports', 1, { location: 'G-101', description: '  ' }, 400);
});

test('isolate rooms, merge assigned tickets, count reporters once and exclude closed tickets', async () => {
  const first = await report('F-204', 'Broken fan');
  assert.equal(first.analysis.location, 'F-204');
  assert.equal(first.complaint.aiLat, null);
  const id = first.incidentId;
  await client.query("update incidents set status = 'ASSIGNED' where id = $1", [id]);
  assert.equal((await report('F-204', 'broken fan')).incidentId, id);
  assert.equal((await report('F-204', 'broken fan', 2)).incidentId, id);
  const { rows } = await client.query<any>('select * from incidents where id = $1', [id]);
  assert.equal(rows[0].priority_score, 35);
  assert.match(rows[0].priority_reasons, /2 distinct reporters/);
  assert.notEqual((await report('F-205', 'Broken fan')).incidentId, id);
  assert.notEqual((await report('F-204', 'Broken light')).incidentId, id);
  await client.query("update incidents set status = 'CLOSED' where id = $1", [id]);
  assert.notEqual((await report('F-204', 'Broken fan')).incidentId, id);
});

test('compute resolution rates and compare seven days with the preceding three weeks', async () => {
  await client.exec('delete from complaints; delete from incidents;');
  const dashboard = () => request('/analytics/dashboard');
  const trends = () => request('/analytics/predictions');
  assert.equal((await dashboard()).stats.healthScore, null);
  for (const item of ['sink', 'pipe', 'toilet']) await report('G-103', item + ' leaking');
  await report('G-103', 'sink leaking', 2);
  const data = await trends();
  assert.equal(data.alerts.length, 1);
  assert.match(data.alerts[0].reason, /^3 separate/);
  assert.equal(data.anomalies.length, 1);
  await client.exec("update incidents set status='RESOLVED', created_at=now()-interval '10 days' where description='sink leaking'");
  assert.equal((await dashboard()).healthCategories[0].score, 33);
  assert.equal((await trends()).anomalies.length, 0);
  await client.exec("update incidents set created_at=now()-interval '29 days'");
  assert.deepEqual((await trends()).alerts, []);
});

test('bound the model shortlist and reject invented IDs, malformed output and weak matches', async t => {
  process.env.GROQ_API_KEY = 'mock';
  t.after(() => { delete process.env.GROQ_API_KEY; });
  const report = { category: 'HVAC', location: 'F-204', problem: 'AC is leaking' };
  const candidates = Array.from({ length: 10 }, (_, i) => ({
    ...report, id: 'ticket-' + i, description: 'Air conditioner dripping ' + i
  }));
  let reply: any;
  let prompt = '';
  t.mock.method(globalThis, 'fetch', async (_url, options) => {
    prompt = JSON.parse(options.body).messages[1].content;
    return Response.json({ choices: [{ message: { content: JSON.stringify(reply) } }] });
  });
  const match = () => clusterComplaint(report, candidates);
  reply = { isDuplicate: true, confidence: 96, matchedIncidentId: 'ticket-4' };
  assert.equal(await match(), 'ticket-4');
  assert.match(prompt, /ticket-4/);
  assert.doesNotMatch(prompt, /ticket-5/);
  reply.matchedIncidentId = 'ticket-8';
  assert.equal(await match(), null);
  reply = { isDuplicate: true, confidence: 75, matchedIncidentId: 'ticket-1' };
  assert.equal(await match(), null);
  reply = {};
  assert.equal(await match(), null);
  const fallback = await analyzeComplaint('AC is leaking', 'F-204');
  assert.equal(fallback.location, 'F-204');
  assert.match(prompt, /F-204/);
});

test('F-204 fan with inconsistent categories reaches verification and merges only on confirmation', async t => {
  await client.exec('delete from complaints; delete from incidents;');
  process.env.GROQ_API_KEY = 'mock';
  t.after(() => { delete process.env.GROQ_API_KEY; });
  const realFetch = globalThis.fetch;
  let category = 'Electrical';
  let object = 'Ceiling fan';
  let approved: string | null = null;
  const prompts: string[] = [];
  t.mock.method(globalThis, 'fetch', async (url, options) => {
    if (!String(url).startsWith('https://api.groq.com/')) return realFetch(url, options);
    const prompt = JSON.parse(options.body).messages[1].content;
    const verification = prompt.startsWith('New complaint:');
    if (verification) prompts.push(prompt);
    const reply = verification
      ? { isDuplicate: !!approved, confidence: 95, matchedIncidentId: approved }
      : { isValid: true, isProfane: false, category, object, duration: 'Unknown',
          problem: JSON.parse(prompt).description, severity: 'HIGH', safetyRisk: 'HIGH' };
    return Response.json({ choices: [{ message: { content: JSON.stringify(reply) } }] });
  });

  const first = await report('F-204', 'Loud rattling noise and excessive shaking, risk of falling');
  approved = first.incidentId;
  category = 'HVAC';
  object = 'Fan';
  const second = await report('F-204', 'Fan above front benches wobbling with metallic sounds', 2);
  assert.equal(prompts.length, 1);
  assert.match(prompts[0], /Ceiling fan/);
  assert.equal(second.incidentId, first.incidentId);
  assert.equal(second.complaint.status, 'MERGED');
  const { rows } = await client.query<any>('select priority_score from incidents');
  assert.deepEqual(rows.map(r => r.priority_score), [65]);
  approved = null;
  object = 'AC';
  const unrelated = await report('F-204', 'AC leaking water');
  assert.notEqual(unrelated.incidentId, first.incidentId);
  assert.equal(prompts.length, 2);
});
