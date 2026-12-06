import { mkdir, readFile, writeFile } from 'node:fs/promises';
import http, { type IncomingMessage, type ServerResponse } from 'node:http';
import path from 'node:path';
import type { AgentBriefing, DailyBriefingPayload } from '../src/types/graph';
import { AgentBriefingSchema } from '../src/types/schema';
import { getScorecardSummary, logAndGradePredictions } from './predictions';
import { DAILY_SNAPSHOT_PATH, runMorningRefresh } from './refresh';

const PORT = Number(process.env.PORT) || 3001;
const DATA_DIR = path.resolve(process.cwd(), 'data');
const AGENT_BRIEFING_PATH = path.join(DATA_DIR, 'agent-briefing.json');
const MAX_BODY_BYTES = 1_048_576; // 1 MB

function getPacificDateString(dateInput: Date | string = new Date()): string | null {
  const date = typeof dateInput === 'string' ? new Date(dateInput) : dateInput;
  if (Number.isNaN(date.getTime())) return null;
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/Los_Angeles',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(date);
}

function getPacificHourMinute(date = new Date()): { hour: string; minute: string } {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: 'America/Los_Angeles',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).formatToParts(date);

  const hour = parts.find((p) => p.type === 'hour')?.value ?? '00';
  const minute = parts.find((p) => p.type === 'minute')?.value ?? '00';
  return { hour, minute };
}

function isFromTodayPacific(isoTimestamp: string | undefined | null): boolean {
  if (!isoTimestamp) return false;
  const targetDay = getPacificDateString(isoTimestamp);
  const todayDay = getPacificDateString(new Date());
  return Boolean(targetDay && todayDay && targetDay === todayDay);
}

function createOfflinePayload(): DailyBriefingPayload {
  return {
    generatedAt: new Date().toISOString(),
    briefingSource: 'offline',
    agentSummary: null,
    quotes: {},
    leadLagStats: [],
    news: [],
    detectedShocks: [],
    feedStatus: {
      marketCount: 0,
      marketErrors: 0,
      rssCount: 0,
      rssErrors: 0,
      historyBackfilledAt: null,
    },
  };
}

async function readJsonFile<T>(filePath: string): Promise<T | null> {
  try {
    const raw = await readFile(filePath, 'utf-8');
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}

async function loadMergedBriefing(triggerIfMissing = true): Promise<DailyBriefingPayload> {
  const snapshot = await readJsonFile<DailyBriefingPayload>(DAILY_SNAPSHOT_PATH);
  const agent = await readJsonFile<AgentBriefing>(AGENT_BRIEFING_PATH);
  const agentIsToday = agent ? isFromTodayPacific(agent.generatedAt) : false;

  if (!snapshot) {
    if (triggerIfMissing) {
      void runMorningRefresh().catch((err) => {
        console.error('[server] Background refresh failed:', err);
      });
    }
    const offline = createOfflinePayload();
    if (agent && agentIsToday) {
      return {
        ...offline,
        briefingSource: 'agent',
        agentSummary: agent.summary,
        detectedShocks: agent.shocks,
      };
    }
    return offline;
  }

  const snapshotIsToday = isFromTodayPacific(snapshot.generatedAt);
  const basePayload: DailyBriefingPayload = {
    ...snapshot,
    briefingSource: snapshotIsToday ? snapshot.briefingSource : 'cached',
  };

  if (agent && agentIsToday) {
    const marketShocks = basePayload.detectedShocks.filter((s) => s.source === 'market');
    return {
      ...basePayload,
      briefingSource: 'agent',
      agentSummary: agent.summary,
      detectedShocks: [...agent.shocks, ...marketShocks],
    };
  }

  return basePayload;
}

function setCorsHeaders(res: ServerResponse): void {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
}

function sendJson(res: ServerResponse, statusCode: number, data: unknown): void {
  setCorsHeaders(res);
  res.writeHead(statusCode, { 'Content-Type': 'application/json; charset=utf-8' });
  res.end(JSON.stringify(data));
}

async function readRequestBody(req: IncomingMessage): Promise<string> {
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = [];
    let totalBytes = 0;

    req.on('data', (chunk: Buffer) => {
      totalBytes += chunk.length;
      if (totalBytes > MAX_BODY_BYTES) {
        req.destroy();
        reject(new Error('Request body exceeds 1MB limit'));
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => resolve(Buffer.concat(chunks).toString('utf-8')));
    req.on('error', reject);
  });
}

async function handleRequest(req: IncomingMessage, res: ServerResponse): Promise<void> {
  if (req.method === 'OPTIONS') {
    setCorsHeaders(res);
    res.writeHead(204);
    res.end();
    return;
  }

  const urlPath = (req.url ?? '/').split('?')[0];

  if (req.method === 'GET' && urlPath === '/api/health') {
    sendJson(res, 200, { ok: true, time: new Date().toISOString() });
    return;
  }

  if (req.method === 'GET' && urlPath === '/api/briefing') {
    const payload = await loadMergedBriefing(true);
    sendJson(res, 200, payload);
    return;
  }

  if (req.method === 'GET' && urlPath === '/api/scorecard') {
    const summary = await getScorecardSummary();
    sendJson(res, 200, summary);
    return;
  }

  if (req.method === 'POST' && urlPath === '/api/refresh') {
    await runMorningRefresh();
    const payload = await loadMergedBriefing(false);
    sendJson(res, 200, payload);
    return;
  }

  if (req.method === 'POST' && urlPath === '/api/agent-briefing') {
    let rawBody: string;
    try {
      rawBody = await readRequestBody(req);
    } catch (err) {
      sendJson(res, 413, {
        ok: false,
        error: err instanceof Error ? err.message : 'Payload too large',
      });
      return;
    }

    let parsedJson: unknown;
    try {
      parsedJson = JSON.parse(rawBody);
    } catch {
      sendJson(res, 400, { ok: false, error: 'Invalid JSON body' });
      return;
    }

    const validation = AgentBriefingSchema.safeParse(parsedJson);
    if (!validation.success) {
      sendJson(res, 400, {
        ok: false,
        error: 'Validation failed',
        issues: validation.error.issues,
      });
      return;
    }

    await mkdir(DATA_DIR, { recursive: true });
    await writeFile(AGENT_BRIEFING_PATH, JSON.stringify(validation.data, null, 2), 'utf-8');
    const merged = await loadMergedBriefing(false);
    if (Object.keys(merged.quotes).length > 0) {
      await logAndGradePredictions(merged.quotes, merged.detectedShocks, 'agent');
    }
    sendJson(res, 200, { ok: true });
    return;
  }

  sendJson(res, 404, { ok: false, error: `Not found: ${req.method} ${urlPath}` });
}

let lastScheduledRunKey: string | null = null;

function startDailyScheduler(): void {
  setInterval(() => {
    const now = new Date();
    const { hour, minute } = getPacificHourMinute(now);
    const isMorningSlot = hour === '06' && minute === '25';
    const isMiddaySlot = hour === '10' && minute === '00';
    const isPostCloseSlot = hour === '13' && minute === '30';
    if (isMorningSlot || isMiddaySlot || isPostCloseSlot) {
      const todayPt = getPacificDateString(now);
      const runKey = todayPt ? `${todayPt}_${hour}:${minute}` : null;
      if (runKey && lastScheduledRunKey !== runKey) {
        lastScheduledRunKey = runKey;
        console.log(`[scheduler] ${hour}:${minute} PT reached (${todayPt}) — running data refresh`);
        void runMorningRefresh().catch((err) => {
          console.error('[scheduler] Scheduled refresh failed:', err);
        });
      }
    }
  }, 60_000);
}

async function runStartupCheck(): Promise<void> {
  const snapshot = await readJsonFile<DailyBriefingPayload>(DAILY_SNAPSHOT_PATH);
  if (!snapshot || !isFromTodayPacific(snapshot.generatedAt)) {
    console.log('[startup] Daily snapshot missing or stale — triggering background refresh');
    void runMorningRefresh().catch((err) => {
      console.error('[startup] Background refresh failed:', err);
    });
  } else {
    console.log(`[startup] Daily snapshot is current (${snapshot.generatedAt})`);
  }
}

const server = http.createServer((req, res) => {
  handleRequest(req, res).catch((err) => {
    console.error('[server] Unhandled error:', err);
    if (!res.headersSent) {
      sendJson(res, 500, {
        ok: false,
        error: err instanceof Error ? err.message : 'Internal server error',
      });
    } else {
      res.end();
    }
  });
});

server.listen(PORT, () => {
  console.log(`[server] CausalMarket API listening on http://localhost:${PORT}`);
  startDailyScheduler();
  void runStartupCheck();
});
