import { Router } from 'express';
import { db } from '../db/index.ts';
import { complaints, incidents, userFlags } from '../db/schema.ts';
import { requireAuth } from './auth.ts';
import { analyzeComplaint, clusterComplaint } from '../ai/analyzer.ts';
import { randomUUID } from 'node:crypto';
import { roomIds } from '../lib/rooms.ts';
import { and, eq, desc, notInArray, sql, countDistinct } from 'drizzle-orm';

export const complaintsRouter = Router();

function calculatePriority(severity: string, safetyRisk: string, reporters: number): { score: number, reasons: any[] } {
  let score = 0;
  const reasons = [];

  if (severity === 'CRITICAL') { score += 40; reasons.push({ reason: 'Critical severity', score: +40 }); }
  else if (severity === 'HIGH') { score += 25; reasons.push({ reason: 'High severity', score: +25 }); }
  else if (severity === 'MEDIUM') { score += 15; reasons.push({ reason: 'Medium severity', score: +15 }); }
  
  if (safetyRisk === 'CRITICAL' || safetyRisk === 'HIGH') { score += 30; reasons.push({ reason: 'High safety risk', score: +30 }); }
  
  if (reporters > 1) {
    const dupScore = Math.min(20, (reporters - 1) * 10);
    score += dupScore;
    reasons.push({ reason: `${reporters} distinct reporters`, score: +dupScore });
  }

  score = Math.min(100, score);
  return { score, reasons };
}

complaintsRouter.post('/', requireAuth, async (req: any, res) => {
  try {
    const description = typeof req.body?.description === 'string' ? req.body.description.trim() : '';
    const location = req.body?.location;
    if (!description || description.length > 2000 || !roomIds.has(location)) {
      return res.status(400).json({ error: 'Select a room and describe the issue in 1–2000 characters.' });
    }
    const userId = req.user.id;

    // 1. Analyze with AI
    const analysis = await analyzeComplaint(description, location);
    
    if (analysis.isValid === false) {
      if (analysis.isProfane) {
        await db.insert(userFlags).values({
          userId,
          reason: `Used inappropriate language: "${description}"`
        });
      }
      return res.status(400).json({ error: analysis.rejectionReason, isInvalid: true, isProfane: analysis.isProfane });
    }
    
    const scope = and(eq(incidents.location, location),
      notInArray(incidents.status, ['RESOLVED', 'CLOSED']));
    // A summary may omit the appliance. Recover it from the initial report.
    const asset = sql<string | null>`(select c.ai_object from complaints c
      where c.incident_id = incidents.id order by c.id limit 1)`;
    const sameCategory = eq(incidents.category, analysis.category);
    // Only pass alphanumeric terms to the OR query. Exact text takes precedence.
    const terms = (analysis.object + ' ' + analysis.problem).toLowerCase().match(/[\p{L}\p{N}]+/gu)?.slice(0, 32);
    const rank = terms
      ? sql`ts_rank(to_tsvector('simple', concat_ws(' ', ${asset}, ${incidents.description})), to_tsquery('simple', ${terms.join(' | ')}))`
      : sql`0::real`;
    const exact = and(sameCategory, sql`lower(${incidents.description}) = lower(${analysis.problem})`);
    const candidates = await db.select({
      id: incidents.id, category: incidents.category, location: incidents.location,
      description: incidents.description, object: asset.as('asset')
    }).from(incidents).where(scope)
      .orderBy(desc(exact), desc(rank), desc(sameCategory), desc(incidents.createdAt)).limit(5);
    const match = await clusterComplaint(analysis, candidates);

    const complaint = await db.transaction(async tx => {
      // Re-check after inference in case a ticket was closed or created concurrently.
      const [existing] = await tx.select().from(incidents)
        .where(and(scope, match ? eq(incidents.id, match) : exact)).limit(1).for('update');
      const incidentId = existing?.id ?? 'CF-' + randomUUID();
      if (!existing) {
        const priority = calculatePriority(analysis.severity, analysis.safetyRisk, 1);
        await tx.insert(incidents).values({
          id: incidentId, title: `${analysis.category} issue — ${location}`,
          description: analysis.problem, category: analysis.category, location,
          severity: analysis.severity, safetyRisk: analysis.safetyRisk,
          priorityScore: priority.score, priorityReasons: JSON.stringify(priority.reasons)
        });
      }

      const [saved] = await tx.insert(complaints).values({
        userId, description, location, incidentId, status: existing ? 'MERGED' : 'REPORTED',
        aiCategory: analysis.category, aiObject: analysis.object, aiLocation: location,
        aiProblem: analysis.problem, aiDuration: analysis.duration,
        aiSafetyRisk: analysis.safetyRisk, aiSeverity: analysis.severity
      }).returning();

      if (existing) {
        const [counts] = await tx.select({ reporters: countDistinct(complaints.userId) })
          .from(complaints).where(eq(complaints.incidentId, incidentId));
        const levels = ['LOW', 'MEDIUM', 'HIGH', 'CRITICAL'];
        const higher = <T extends string>(a: T, b: T) => levels.indexOf(a) >= levels.indexOf(b) ? a : b;
        const severity = higher(existing.severity, analysis.severity);
        const safetyRisk = higher(existing.safetyRisk, analysis.safetyRisk);
        const priority = calculatePriority(severity, safetyRisk, counts.reporters);
        await tx.update(incidents).set({
          severity, safetyRisk, priorityScore: priority.score,
          priorityReasons: JSON.stringify(priority.reasons), updatedAt: new Date()
        }).where(eq(incidents.id, incidentId));
      }
      return saved;
    });
    res.json({ complaint, analysis, incidentId: complaint.incidentId });
  } catch (error: any) {
    console.error("Failed to submit complaint:", error);
    res.status(500).json({ error: error.message });
  }
});

complaintsRouter.get('/', requireAuth, async (req: any, res) => {
  try {
    const list = await db.select().from(complaints).where(eq(complaints.userId, req.user.id)).orderBy(desc(complaints.createdAt));
    res.json(list);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});
