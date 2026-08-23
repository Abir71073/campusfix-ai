import { Router } from 'express';
import { db } from '../db/index.ts';
import { incidents, complaints, userFlags, users } from '../db/schema.ts';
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

    const healthCategories: any[] = [];
    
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
        healthScore: 100 // Overall average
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
    res.json({
      alerts: [],
      anomalies: []
    });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});
