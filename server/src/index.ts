import cors from 'cors';
import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import {
  createClassRecord,
  getClassroomAnalytics,
  getDailyLeaderboard,
  getLearnerProfile,
  upsertLearnerProfile,
  upsertRun,
  type StoredRun,
} from './db.js';

const app = express();
const PORT = Number(process.env.PORT) || 3001;

app.use(cors());
app.use(express.json({ limit: '256kb' }));

app.get('/api/health', (_req, res) => {
  res.json({ ok: true, service: 'tuckshop-rush-v4', timestamp: new Date().toISOString() });
});

app.get('/api/profile/:learnerId', (req, res) => {
  const prof = getLearnerProfile(req.params.learnerId);
  if (!prof) {
    res.status(404).json({ error: 'Profile not found' });
    return;
  }
  res.json(prof);
});

app.put('/api/profile/:learnerId', (req, res) => {
  if (!req.body || typeof req.body !== 'object') {
    res.status(400).json({ error: 'Profile payload required' });
    return;
  }
  upsertLearnerProfile(req.params.learnerId, req.body as Record<string, unknown>);
  res.json({ ok: true });
});

app.get('/api/daily', (req, res) => {
  const grade = String(req.query.grade || 'foundation');
  const now = new Date();
  const date = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(
    now.getDate()
  ).padStart(2, '0')}`;
  res.json({
    date,
    seed: `tuckshop-${date}-${grade}`,
  });
});

app.get('/api/daily/leaderboard', (req, res) => {
  const date = String(req.query.date || '');
  const grade = String(req.query.grade || 'foundation');
  if (!date) {
    res.status(400).json({ error: 'date query parameter is required' });
    return;
  }
  const entries = getDailyLeaderboard(date, grade);
  res.json({ date, grade, entries });
});

app.post('/api/runs', (req, res) => {
  const body = req.body as Partial<StoredRun>;
  if (!body.id || !body.learnerId || !body.grade) {
    res.status(400).json({ error: 'Missing required run fields' });
    return;
  }
  upsertRun({
    id: String(body.id),
    learnerId: String(body.learnerId),
    nickname: String(body.nickname || 'Learner'),
    classCode: body.classCode ? String(body.classCode) : undefined,
    createdAt: String(body.createdAt || new Date().toISOString()),
    isDailyChallenge: Boolean(body.isDailyChallenge),
    dailyDate: body.dailyDate ? String(body.dailyDate) : undefined,
    grade: String(body.grade),
    mode: String(body.mode || 'cozy'),
    daysCleared: Number(body.daysCleared || 1),
    totalProfitCents: Number(body.totalProfitCents || 0),
    bestStreak: Number(body.bestStreak || 0),
    firstTryAccuracyPct: Number(body.firstTryAccuracyPct || 0),
    guidedCompletions: Number(body.guidedCompletions || 0),
    ordersCompleted: Number(body.ordersCompleted || 0),
    perks: Array.isArray(body.perks) ? body.perks : [],
    skills: body.skills || {},
  });
  res.status(201).json({ ok: true, id: body.id });
});

app.post('/api/classes', (req, res) => {
  const { name, grade } = req.body as { name?: string; grade?: string };
  if (!name) {
    res.status(400).json({ error: 'Classroom name is required' });
    return;
  }
  const created = createClassRecord(name, grade || 'foundation');
  res.status(201).json(created);
});

app.get('/api/classes/:code/analytics', (req, res) => {
  const data = getClassroomAnalytics(req.params.code);
  if (!data) {
    res.status(404).json({ error: 'Class code not found' });
    return;
  }
  res.json(data);
});

// Serve built PWA static bundle in production
const clientDistCandidates = [
  path.resolve(process.cwd(), '../dist'),
  path.resolve(process.cwd(), 'dist'),
  path.resolve(process.cwd(), '../client/dist'),
];
const clientDist = clientDistCandidates.find(dir => fs.existsSync(dir));
if (clientDist) {
  app.use(
    express.static(clientDist, {
      setHeaders: (res, filePath) => {
        if (filePath.endsWith('sw.js') || filePath.endsWith('index.html')) {
          res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
        }
      },
    })
  );
  app.get('/assets/{*splat}', (_req, res) => {
    res.status(404).type('text/plain').send('Asset not found');
  });
  app.get('/{*splat}', (_req, res) => {
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
    res.sendFile(path.join(clientDist, 'index.html'));
  });
}

app.listen(PORT, () => {
  console.log(`Tuckshop Rush v4 full-stack server running on http://localhost:${PORT}`);
});
