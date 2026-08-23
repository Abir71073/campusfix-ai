import { Router } from 'express';
import { db } from '../db/index.ts';
import { complaints, incidents, userFlags } from '../db/schema.ts';
import { requireAuth } from './auth.ts';
import { analyzeComplaint, clusterComplaint } from '../ai/analyzer.ts';
import { eq, desc } from 'drizzle-orm';

export const complaintsRouter = Router();

function calculatePriority(severity: string, safetyRisk: string, duplicates: number, unresolvedHours: number): { score: number, reasons: any[] } {
  let score = 0;
  const reasons = [];

  if (severity === 'CRITICAL') { score += 40; reasons.push({ reason: 'Critical severity', score: +40 }); }
  else if (severity === 'HIGH') { score += 25; reasons.push({ reason: 'High severity', score: +25 }); }
  else if (severity === 'MEDIUM') { score += 15; reasons.push({ reason: 'Medium severity', score: +15 }); }
  
  if (safetyRisk === 'CRITICAL' || safetyRisk === 'HIGH') { score += 30; reasons.push({ reason: 'High safety risk', score: +30 }); }
  
  if (duplicates > 0) {
    const dupScore = Math.min(20, duplicates * 10);
    score += dupScore;
    reasons.push({ reason: `${duplicates + 1} users affected`, score: +dupScore });
  }

  score = Math.min(100, score);
  return { score, reasons };
}

complaintsRouter.post('/', requireAuth, async (req: any, res) => {
  try {
    const { description, location } = req.body;
    const userId = req.user.id;

    // 1. Analyze with AI
    const analysis = await analyzeComplaint(description);
    
    if (analysis.isValid === false) {
      if (analysis.isProfane) {
        await db.insert(userFlags).values({
          userId,
          reason: `Used inappropriate language: "${description}"`
        });
      }
      return res.status(400).json({ error: analysis.rejectionReason, isInvalid: true, isProfane: analysis.isProfane });
    }
    
    // 2. Fetch existing open incidents for clustering
    const openIncidents = await db.select().from(incidents).where(eq(incidents.status, 'REPORTED'));
    
    // 3. Check for duplicates
    let matchedIncidentId = await clusterComplaint(analysis, openIncidents);
    
    let finalStatus = 'PENDING_ANALYSIS';
    
    if (matchedIncidentId) {
      finalStatus = 'MERGED';
      
      // Update priority of the existing incident due to duplicate
      const [existingInc] = await db.select().from(incidents).where(eq(incidents.id, matchedIncidentId));
      if (existingInc) {
        // Fetch all complaints for this incident to count
        const related = await db.select().from(complaints).where(eq(complaints.incidentId, matchedIncidentId));
        const dupCount = related.length + 1; // +1 for the new one
        const priority = calculatePriority(existingInc.severity, existingInc.safetyRisk, dupCount, 0); // simplification for hours
        
        await db.update(incidents).set({
          priorityScore: priority.score,
          priorityReasons: JSON.stringify(priority.reasons)
        }).where(eq(incidents.id, matchedIncidentId));
      }
    } else {
      finalStatus = 'REPORTED';
      // Create new incident
      const newIncId = `CF-${Math.floor(1000 + Math.random() * 9000)}`;
      matchedIncidentId = newIncId;
      
      const priority = calculatePriority(analysis.severity, analysis.safetyRisk, 0, 0);
      
      await db.insert(incidents).values({
        id: newIncId,
        title: `${analysis.category} issue — ${analysis.location}`,
        description: analysis.problem,
        category: analysis.category,
        location: analysis.location || location,
        severity: analysis.severity,
        safetyRisk: analysis.safetyRisk,
        priorityScore: priority.score,
        priorityReasons: JSON.stringify(priority.reasons),
        status: 'REPORTED',
        lat: analysis.lat,
        lng: analysis.lng
      });
    }

    // 4. Save complaint
    const [newComplaint] = await db.insert(complaints).values({
      userId,
      description,
      location,
      aiCategory: analysis.category,
      aiObject: analysis.object,
      aiLocation: analysis.location,
      aiProblem: analysis.problem,
      aiDuration: analysis.duration,
      aiSafetyRisk: analysis.safetyRisk,
      aiSeverity: analysis.severity,
      aiLat: analysis.lat,
      aiLng: analysis.lng,
      incidentId: matchedIncidentId,
      status: finalStatus,
    }).returning();

    res.json({ complaint: newComplaint, analysis, incidentId: matchedIncidentId });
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
