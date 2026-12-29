import { Router } from 'express';
import { db } from '../db/index.ts';
import { incidents, userFlags, users } from '../db/schema.ts';
import { requireAuth } from './auth.ts';
import { sql, desc } from 'drizzle-orm';
export const analyticsRouter = Router();

analyticsRouter.get('/dashboard', requireAuth, async (req: any, res) => {
  try {
    // Basic stats
    const totalOpenQuery = await db.select({ count: sql<number>`count(*)` }).from(incidents).where(sql`status NOT IN ('RESOLVED', 'CLOSED')`);
    const criticalQuery = await db.select({ count: sql<number>`count(*)` }).from(incidents).where(sql`severity = 'CRITICAL' AND status NOT IN ('RESOLVED', 'CLOSED')`);
    const highQuery = await db.select({ count: sql<number>`count(*)` }).from(incidents).where(sql`severity = 'HIGH' AND status NOT IN ('RESOLVED', 'CLOSED')`);
    const resolvedWeekQuery = await db.select({ count: sql<number>`count(*)` }).from(incidents).where(sql`status = 'RESOLVED' AND resolved_at >= NOW() - INTERVAL '7 days'`);

    // Flagged users
    const recentFlags = await db.select({
      id: userFlags.id,
      reason: userFlags.reason,
      createdAt: userFlags.createdAt,
      user: {
        id: users.id,
        name: users.name,
        email: users.email
      }
    }).from(userFlags)
      .innerJoin(users, sql`${userFlags.userId} = ${users.id}`)
      .orderBy(desc(userFlags.createdAt))
      .limit(5);

    // Include old backlog so unresolved incidents cannot age out of the score.
    const groups = await db.select({
      category: incidents.category,
      total: sql<number>`count(*)::int`,
      closed: sql<number>`(count(*) filter (where status in ('RESOLVED','CLOSED')))::int`
    }).from(incidents)
      .where(sql`created_at >= now() - interval '30 days' or status not in ('RESOLVED','CLOSED')`)
      .groupBy(incidents.category).orderBy(incidents.category);
    const healthCategories = groups.map(({ category, total, closed }) =>
      ({ category, score: Math.round(100 * closed / total) }));
    const total = groups.reduce((sum, group) => sum + group.total, 0);
    const closed = groups.reduce((sum, group) => sum + group.closed, 0);
    
    // Recent critical/high priority incidents
    const priorityIncidents = await db.select().from(incidents)
      .where(sql`status NOT IN ('RESOLVED', 'CLOSED')`)
      .orderBy(sql`priority_score DESC`)
      .limit(5);

    res.json({
      stats: {
        totalOpen: totalOpenQuery[0].count,
        critical: criticalQuery[0].count,
        high: highQuery[0].count,
        resolvedThisWeek: resolvedWeekQuery[0].count,
        healthScore: total ? Math.round(100 * closed / total) : null
      },
      healthCategories,
      priorityIncidents,
      recentFlags
    });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

analyticsRouter.get('/predictions', requireAuth, async (req: any, res) => {
  try {
    const history = await db.select({
      location: incidents.location,
      category: incidents.category,
      total: sql<number>`count(*)::int`,
      recent: sql<number>`(count(*) filter (where created_at >= now() - interval '7 days'))::int`
    }).from(incidents)
      .where(sql`created_at between now() - interval '28 days' and now()`)
      .groupBy(incidents.location, incidents.category)
      .having(sql`count(*) >= 3`).orderBy(sql`count(*) desc`);
    const alerts = history.map(({ location, category, total }) => ({
      id: JSON.stringify([location, category]), location, category,
      riskLevel: total >= 5 ? 'HIGH' : 'MEDIUM',
      reason: `${total} separate incidents in 28 days.`,
      recommendation: `Review repair records and schedule a ${category.toLowerCase()} inspection in ${location}.`
    }));
    const anomalies = history.flatMap(({ location, category, total, recent }) => {
      const baseline = (total - recent) / 3;
      if (recent < 3 || recent < 2 * baseline) return [];
      return [{
        id: JSON.stringify([location, category]), category, title: `Spike in ${location}`,
        description: `${recent} incidents in the past 7 days.`,
        explanation: `Weekly average over the preceding 21 days was ${baseline.toFixed(1)}.`
      }];
    });
    res.json({ alerts, anomalies });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});
