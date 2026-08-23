import { Router } from 'express';
import { db } from '../db/index.ts';
import { incidents, complaints, users } from '../db/schema.ts';
import { requireAuth } from './auth.ts';
import { eq, desc } from 'drizzle-orm';

export const incidentsRouter = Router();

incidentsRouter.get('/', requireAuth, async (req: any, res) => {
  try {
    const list = await db.select().from(incidents).orderBy(desc(incidents.priorityScore));
    res.json(list);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

incidentsRouter.get('/:id', requireAuth, async (req: any, res) => {
  try {
    const { id } = req.params;
    const [incident] = await db.select().from(incidents).where(eq(incidents.id, id));
    if (!incident) return res.status(404).json({ error: 'Not found' });
    
    const relatedComplaints = await db.select().from(complaints).where(eq(complaints.incidentId, id));
    
    let assignee = null;
    if (incident.assignedTo) {
      const [u] = await db.select({ name: users.name, email: users.email }).from(users).where(eq(users.id, incident.assignedTo));
      assignee = u;
    }
    
    res.json({ ...incident, complaints: relatedComplaints, assignee });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

incidentsRouter.get('/staff/available', requireAuth, async (req: any, res) => {
  try {
    if (req.user.role !== 'ADMIN') {
      return res.status(403).json({ error: 'Forbidden' });
    }
    const staff = await db.select({
      id: users.id,
      name: users.name,
      specialty: users.specialty,
      isAvailable: users.isAvailable
    }).from(users).where(eq(users.role, 'STAFF'));
    res.json(staff);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

incidentsRouter.patch('/:id/status', requireAuth, async (req: any, res) => {
  try {
    if (req.user.role !== 'ADMIN' && req.user.role !== 'STAFF') {
      return res.status(403).json({ error: 'Forbidden' });
    }
    const { id } = req.params;
    const { status, resolutionNotes } = req.body;
    
    const updateData: any = { status, updatedAt: new Date() };
    if (status === 'RESOLVED' || status === 'CLOSED') {
      updateData.resolvedAt = new Date();
      if (resolutionNotes) updateData.resolutionNotes = resolutionNotes;
    }
    
    await db.update(incidents).set(updateData).where(eq(incidents.id, id));
    res.json({ success: true });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

incidentsRouter.post('/:id/assign', requireAuth, async (req: any, res) => {
  try {
    if (req.user.role !== 'ADMIN') {
      return res.status(403).json({ error: 'Forbidden' });
    }
    const { id } = req.params;
    const { assigneeId } = req.body;
    
    await db.update(incidents).set({ assignedTo: assigneeId, status: 'ASSIGNED', updatedAt: new Date() }).where(eq(incidents.id, id));
    res.json({ success: true });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});
