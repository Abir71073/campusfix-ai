import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import path from 'path';
import { createServer as createViteServer } from 'vite';
import { initDb } from './src/db/init.ts';
import { seedDb } from './src/db/seed.ts';

import { authRouter } from './src/api/auth.ts';
import { complaintsRouter } from './src/api/complaints.ts';
import { incidentsRouter } from './src/api/incidents.ts';
import { analyticsRouter } from './src/api/analytics.ts';

const app = express();
app.use(cors());
app.use(express.json());

async function startServer() {
  // Initialize Database
  await initDb();

  // API Routes
  app.get('/api/health', (req, res) => {
    res.json({ status: 'ok' });
  });
  
  app.use('/api/auth', authRouter);
  app.use('/api/complaints', complaintsRouter);
  app.use('/api/incidents', incidentsRouter);
  app.use('/api/analytics', analyticsRouter);

  // Vite middleware for frontend development
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  const PORT = 3000;
  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
