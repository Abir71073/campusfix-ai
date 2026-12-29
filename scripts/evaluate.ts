import 'dotenv/config';
import { clusterComplaint } from '../src/ai/analyzer.ts';

// Synthetic single-candidate pairs. Never submit real student data.
const cases: [string, string, string, boolean][] = [
  ['Fan stopped', 'fan stopped', 'F-204', true],
  ['Light flickers', 'Light   flickers', 'F-204', true],
  ['Projector has no power', 'Projector will not turn on', 'F-204', true],
  ['Ceiling fan rattles', 'Rattling sound from ceiling fan', 'F-204', true],
  ['Fan stopped', 'Fan stopped', 'F-205', false],
  ['Fan stopped', 'Light stopped', 'F-204', false],
  ['Left fan stopped', 'Right fan stopped', 'F-204', false],
  ['Projector cable damaged', 'Projector lens cracked', 'F-204', false]
];
const live = process.argv.includes('--live');
if (live && !process.env.GROQ_API_KEY) throw new Error('Set GROQ_API_KEY for live evaluation');
if (!live) delete process.env.GROQ_API_KEY;

let tp = 0, fp = 0, tn = 0, fn = 0;
for (const [description, problem, location, expected] of cases) {
  const category = 'Electrical';
  const match = await clusterComplaint({ category, problem, location },
    [{ id: 'test', description, category, location: 'F-204' }]);
  const predicted = match === 'test';
  if (predicted && expected) tp++;
  else if (predicted) fp++;
  else if (expected) fn++;
  else tn++;
  if (predicted !== expected) console.log({ description, problem, location, expected, predicted });
}
console.log({ mode: live ? 'Groq with fallback' : 'offline', tp, fp, tn, fn,
  precision: tp + fp ? tp / (tp + fp) : null, recall: tp / (tp + fn),
  falsePositiveRate: fp / (fp + tn) });
