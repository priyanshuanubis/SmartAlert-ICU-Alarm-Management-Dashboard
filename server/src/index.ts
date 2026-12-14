import cors from 'cors';
import express from 'express';
import { createServer } from 'node:http';
import { Server } from 'socket.io';
import { SmartAlertStore } from './store.js';
import { TelemetryEngine } from './telemetryEngine.js';
import { computeAnalytics } from './triageEngine.js';
import { SimulationMode, WorkloadSurvey } from './types.js';

const PORT = Number(process.env.PORT) || 3001;

async function bootstrap() {
  const app = express();
  app.use(cors());
  app.use(express.json());

  const httpServer = createServer(app);
  const io = new Server(httpServer, {
    cors: { origin: '*' },
  });

  const store = new SmartAlertStore();
  await store.init();

  const engine = new TelemetryEngine(store, io);
  engine.start();

  // Health check
  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, beds: store.beds.length, alarms: store.getAlarms().length });
  });

  // Initial state snapshot
  app.get('/api/state', (_req, res) => {
    res.json({
      beds: store.beds,
      alarms: store.getRecentAlarms(200),
      simulationMode: engine.getSimulationMode(),
      analytics: computeAnalytics(store.getAlarms(), store.getSurveys()),
    });
  });

  // Change simulation mode
  app.post('/api/simulation', (req, res) => {
    const mode = req.body?.mode as SimulationMode;
    if (!['NORMAL', 'ARTIFACT_STORM', 'CODE_BLUE'].includes(mode)) {
      res.status(400).json({ error: 'Invalid simulation mode' });
      return;
    }
    engine.setSimulationMode(mode);
    res.json({ ok: true, simulationMode: mode });
  });

  // Nursing workflow actions on alarms
  app.post('/api/alarms/:id/acknowledge', async (req, res) => {
    const now = Date.now();
    const updated = await store.updateAlarm(req.params.id, (alm) => {
      alm.status = 'ACKNOWLEDGED';
      alm.acknowledgedAt = now;
      alm.responseTimeSec = Math.max(1, Math.round((now - alm.createdAt) / 1000));
    });
    if (!updated) {
      res.status(404).json({ error: 'Alarm not found' });
      return;
    }
    io.emit('alarm:updated', updated);
    io.emit('analytics:update', computeAnalytics(store.getAlarms(), store.getSurveys()));
    res.json(updated);
  });

  app.post('/api/alarms/:id/snooze', async (req, res) => {
    const minutes = Number(req.body?.minutes) === 5 ? 5 : 2;
    const reason = String(req.body?.reason || '').trim();
    if (!reason) {
      res.status(400).json({ error: 'Clinical reason is required to snooze an alarm' });
      return;
    }
    const now = Date.now();
    const updated = await store.updateAlarm(req.params.id, (alm) => {
      alm.status = 'SNOOZED';
      alm.snoozeUntil = now + minutes * 60 * 1000;
      alm.snoozeReason = reason;
      if (!alm.acknowledgedAt) {
        alm.acknowledgedAt = now;
        alm.responseTimeSec = Math.max(1, Math.round((now - alm.createdAt) / 1000));
      }
    });
    if (!updated) {
      res.status(404).json({ error: 'Alarm not found' });
      return;
    }
    io.emit('alarm:updated', updated);
    io.emit('analytics:update', computeAnalytics(store.getAlarms(), store.getSurveys()));
    res.json(updated);
  });

  app.post('/api/alarms/:id/escalate', async (req, res) => {
    const now = Date.now();
    const updated = await store.updateAlarm(req.params.id, (alm) => {
      alm.status = 'ESCALATED';
      alm.escalatedTo = String(req.body?.escalatedTo || 'On-Call Intensivist');
      if (!alm.acknowledgedAt) {
        alm.acknowledgedAt = now;
        alm.responseTimeSec = Math.max(1, Math.round((now - alm.createdAt) / 1000));
      }
    });
    if (!updated) {
      res.status(404).json({ error: 'Alarm not found' });
      return;
    }
    io.emit('alarm:updated', updated);
    io.emit('analytics:update', computeAnalytics(store.getAlarms(), store.getSurveys()));
    res.json(updated);
  });

  app.post('/api/alarms/:id/resolve', async (req, res) => {
    const now = Date.now();
    const updated = await store.updateAlarm(req.params.id, (alm) => {
      alm.status = 'RESOLVED';
      alm.resolvedAt = now;
      if (!alm.acknowledgedAt) {
        alm.acknowledgedAt = now;
        alm.responseTimeSec = Math.max(1, Math.round((now - alm.createdAt) / 1000));
      }
    });
    if (!updated) {
      res.status(404).json({ error: 'Alarm not found' });
      return;
    }
    io.emit('alarm:updated', updated);
    io.emit('analytics:update', computeAnalytics(store.getAlarms(), store.getSurveys()));
    res.json(updated);
  });

  // Analytics & Workload Surveys
  app.get('/api/analytics', (_req, res) => {
    res.json(computeAnalytics(store.getAlarms(), store.getSurveys()));
  });

  app.post('/api/surveys', async (req, res) => {
    const body = req.body;
    if (!body?.nurseId || !body?.phase || !body?.nasaTlx || !body?.alarmFatigueLikert) {
      res.status(400).json({ error: 'Incomplete survey payload' });
      return;
    }

    const tlx = body.nasaTlx;
    // Performance is reverse-scored in workload calculation (higher performance = lower workload)
    const overallScore = Math.round(
      (Number(tlx.mentalDemand) +
        Number(tlx.temporalDemand) +
        Number(tlx.effort) +
        Number(tlx.frustration) +
        (100 - Number(tlx.performance))) /
        5
    );

    const likert = body.alarmFatigueLikert;
    const overallFatigueScore = Number(
      (
        (Number(likert.desensitization) +
          Number(likert.missedTrust) +
          Number(likert.cognitiveOverload) +
          Number(likert.noiseStress)) /
        4
      ).toFixed(2)
    );

    const survey: WorkloadSurvey = {
      id: `srv-${Date.now()}`,
      nurseId: String(body.nurseId),
      phase: body.phase === 'PRE_INTERVENTION' ? 'PRE_INTERVENTION' : 'POST_INTERVENTION',
      createdAt: Date.now(),
      nasaTlx: {
        mentalDemand: Number(tlx.mentalDemand),
        temporalDemand: Number(tlx.temporalDemand),
        effort: Number(tlx.effort),
        frustration: Number(tlx.frustration),
        performance: Number(tlx.performance),
        overallScore,
      },
      alarmFatigueLikert: {
        desensitization: Number(likert.desensitization),
        missedTrust: Number(likert.missedTrust),
        cognitiveOverload: Number(likert.cognitiveOverload),
        noiseStress: Number(likert.noiseStress),
        overallFatigueScore,
      },
    };

    await store.addSurvey(survey);
    const analytics = computeAnalytics(store.getAlarms(), store.getSurveys());
    io.emit('analytics:update', analytics);
    res.status(201).json({ survey, analytics });
  });

  io.on('connection', (socket) => {
    socket.emit('init', {
      beds: store.beds,
      alarms: store.getRecentAlarms(200),
      simulationMode: engine.getSimulationMode(),
      analytics: computeAnalytics(store.getAlarms(), store.getSurveys()),
    });
  });

  httpServer.listen(PORT, () => {
    console.log(`SmartAlert ICU Server listening on http://localhost:${PORT}`);
  });
}

bootstrap().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
