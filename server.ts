import express from 'express';
import path from 'path';
import fs from 'fs';
import http from 'http';
import crypto from 'crypto';
import multer from 'multer';
import dotenv from 'dotenv';
import { WebSocketServer, WebSocket } from 'ws';
import { createServer as createViteServer } from 'vite';
import { createClient } from '@supabase/supabase-js';
import { GoogleGenAI, LiveServerMessage, Modality } from '@google/genai';
import { z } from 'zod';
import { DEFAULT_SITE_DATA } from './src/data/defaultSite.ts';
import { cosineSimilarity } from './src/utils/siteLogic.ts';

dotenv.config();

const app = express();
const PORT = Number(process.env.PORT || 3000);

app.use(express.json({ limit: '4mb' }));

const DATA_DIR = path.resolve(process.cwd(), 'data');
const DATA_FILE = path.resolve(DATA_DIR, 'site-data.json');
const AUTH_FILE = path.resolve(DATA_DIR, 'editor-auth.json');
const ENQUIRIES_FILE = path.resolve(DATA_DIR, 'enquiries.json');
const UPLOADS_DIR = path.resolve(process.cwd(), 'uploads');

if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
if (!fs.existsSync(UPLOADS_DIR)) fs.mkdirSync(UPLOADS_DIR, { recursive: true });

// Serve safely confined uploaded media
app.use('/uploads', express.static(UPLOADS_DIR, { fallthrough: true, maxAge: '7d' }));

// ---------- EDITOR PASSWORD AUTH (SERVER-SIDE ONLY) ----------
// Pre-computed scrypt hash of the owner's configured initial passcode (never stored plaintext).
// Set EDITOR_PASSWORD in Settings > Secrets to override at any time.
const DEFAULT_EDITOR_HASH =
  'tej_editor_scrypt_v1:4b4479208da1d9cefb3cdf87ed3e2e99df4e942006c0bbd9599ec87967b2bd96a1fe2145fe68e68fd05bcae679abc63ac09e4c01e190a8651e06bdb6f0c18443';

const SESSION_TTL_MS = 12 * 60 * 60 * 1000;
const editorSessions = new Map<string, number>();
const loginAttempts = new Map<string, { count: number; resetAt: number }>();

function hashPassword(password: string, salt?: string): string {
  const s = salt || crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, s, 64).toString('hex');
  return `${s}:${derived}`;
}

function verifyHash(password: string, stored: string): boolean {
  const parts = stored.split(':');
  if (parts.length !== 2) return false;
  const [salt, keyHex] = parts;
  if (!salt || !keyHex) return false;
  try {
    const derived = crypto.scryptSync(password, salt, 64);
    const expected = Buffer.from(keyHex, 'hex');
    if (derived.length !== expected.length) return false;
    return crypto.timingSafeEqual(derived, expected);
  } catch {
    return false;
  }
}

function getActiveEditorHash(): string {
  try {
    if (fs.existsSync(AUTH_FILE)) {
      const parsed = JSON.parse(fs.readFileSync(AUTH_FILE, 'utf-8'));
      if (typeof parsed?.hash === 'string' && parsed.hash.includes(':')) {
        return parsed.hash;
      }
    }
  } catch {
    // Fall back to default hash
  }
  return DEFAULT_EDITOR_HASH;
}

function verifyEditorPassword(candidate: string): boolean {
  const envPass = process.env.EDITOR_PASSWORD;
  if (envPass && envPass.trim().length > 0) {
    const a = Buffer.from(candidate);
    const b = Buffer.from(envPass.trim());
    if (a.length !== b.length) return false;
    return crypto.timingSafeEqual(a, b);
  }
  return verifyHash(candidate, getActiveEditorHash());
}

function extractBearerToken(req: express.Request): string | null {
  const auth = req.headers.authorization;
  if (!auth || !auth.startsWith('Bearer ')) return null;
  const token = auth.slice(7).trim();
  return token.length > 0 ? token : null;
}

function isValidEditorSession(req: express.Request): boolean {
  const token = extractBearerToken(req);
  if (!token) return false;
  const expiry = editorSessions.get(token);
  if (!expiry) return false;
  if (Date.now() > expiry) {
    editorSessions.delete(token);
    return false;
  }
  return true;
}

function requireEditorAuth(
  req: express.Request,
  res: express.Response,
  next: express.NextFunction
) {
  if (!isValidEditorSession(req)) {
    res.status(401).json({ error: 'Editor password required. Please unlock the Website Editor first.' });
    return;
  }
  next();
}

function checkRateLimit(ip: string): boolean {
  const now = Date.now();
  const entry = loginAttempts.get(ip);
  if (!entry || now > entry.resetAt) {
    loginAttempts.set(ip, { count: 0, resetAt: now + 5 * 60 * 1000 });
    return true;
  }
  return entry.count < 8;
}

function recordFailedAttempt(ip: string) {
  const now = Date.now();
  const entry = loginAttempts.get(ip);
  if (!entry || now > entry.resetAt) {
    loginAttempts.set(ip, { count: 1, resetAt: now + 5 * 60 * 1000 });
  } else {
    entry.count += 1;
  }
}

app.post('/api/editor/login', (req, res) => {
  const ip = req.ip || 'unknown';
  if (!checkRateLimit(ip)) {
    res.status(429).json({
      error: 'Too many failed attempts. Please wait a few minutes and try again.',
    });
    return;
  }

  const schema = z.object({ password: z.string().min(1).max(128) });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Please enter the editor password.' });
    return;
  }

  if (!verifyEditorPassword(parsed.data.password)) {
    recordFailedAttempt(ip);
    res.status(401).json({ error: 'Incorrect password. Please try again.' });
    return;
  }

  loginAttempts.delete(ip);
  // Prune expired sessions lazily
  const now = Date.now();
  for (const [k, exp] of editorSessions.entries()) {
    if (now > exp) editorSessions.delete(k);
  }
  const token = crypto.randomBytes(32).toString('hex');
  const expiresAt = now + SESSION_TTL_MS;
  editorSessions.set(token, expiresAt);

  res.json({
    ok: true,
    token,
    expiresAt: new Date(expiresAt).toISOString(),
  });
});

app.get('/api/editor/session', (req, res) => {
  res.json({ authenticated: isValidEditorSession(req) });
});

app.post('/api/editor/logout', (req, res) => {
  const token = extractBearerToken(req);
  if (token) editorSessions.delete(token);
  res.json({ ok: true });
});

app.post('/api/editor/change-password', requireEditorAuth, (req, res) => {
  if (process.env.EDITOR_PASSWORD && process.env.EDITOR_PASSWORD.trim().length > 0) {
    res.status(400).json({
      error: 'Password is managed by the EDITOR_PASSWORD environment secret. Update it in Settings > Secrets.',
    });
    return;
  }
  const schema = z.object({
    currentPassword: z.string().min(1).max(128),
    newPassword: z.string().min(6).max(128),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'New password must be at least 6 characters.' });
    return;
  }
  if (!verifyEditorPassword(parsed.data.currentPassword)) {
    res.status(401).json({ error: 'Current password is incorrect.' });
    return;
  }
  const nextHash = hashPassword(parsed.data.newPassword);
  const tmpFile = path.resolve(DATA_DIR, `editor-auth.${crypto.randomUUID()}.tmp`);
  fs.writeFileSync(tmpFile, JSON.stringify({ hash: nextHash, updatedAt: new Date().toISOString() }, null, 2), 'utf-8');
  fs.renameSync(tmpFile, AUTH_FILE);
  res.json({ ok: true, message: 'Editor password updated securely.' });
});

// Supabase SQL clients (publishable/anon key for public reads + enquiry inserts;
// server-only SUPABASE_SERVICE_ROLE_KEY for CMS writes & reading enquiries)
const supabaseUrl = (process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL || '').trim();
const supabaseServiceKey = (process.env.SUPABASE_SERVICE_ROLE_KEY || '').trim();
const supabasePublicKey = (
  process.env.SUPABASE_PUBLISHABLE_KEY ||
  process.env.VITE_SUPABASE_PUBLISHABLE_KEY ||
  process.env.SUPABASE_ANON_KEY ||
  process.env.VITE_SUPABASE_ANON_KEY ||
  ''
).trim();

const supabaseAdmin =
  supabaseUrl && supabaseServiceKey
    ? createClient(supabaseUrl, supabaseServiceKey, {
        auth: { persistSession: false, autoRefreshToken: false },
      })
    : null;

const supabasePublic =
  supabaseUrl && (supabasePublicKey || supabaseServiceKey)
    ? createClient(supabaseUrl, supabasePublicKey || supabaseServiceKey, {
        auth: { persistSession: false, autoRefreshToken: false },
      })
    : null;

// Backwards-compatible alias for write/storage operations requiring admin privileges
const supabase = supabaseAdmin;

function isMissingTableError(err: { code?: string; message?: string } | null | undefined): boolean {
  if (!err) return false;
  return (
    err.code === 'PGRST205' ||
    err.code === '42P01' ||
    Boolean(err.message && err.message.includes('Could not find the table'))
  );
}

function getStorageMode(): 'supabase' | 'local_dev_json' {
  return supabaseAdmin ? 'supabase' : 'local_dev_json';
}

// Gemini clients (server-side only, cached singletons with required User-Agent header)
let cachedAi: GoogleGenAI | null = null;
let cachedAiKey = '';
function getGeminiClient() {
  const apiKey = process.env.GEMINI_API_KEY || '';
  if (!apiKey) return null;
  if (!cachedAi || cachedAiKey !== apiKey) {
    cachedAiKey = apiKey;
    cachedAi = new GoogleGenAI({
      apiKey,
      httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
    });
  }
  return cachedAi;
}

const FAST_TEXT_MODEL = 'gemini-3.5-flash-lite';

function getDecisionsClient() {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) return null;
  return new GoogleGenAI({
    apiKey,
    apiVersion: 'v1beta',
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
}

// Dedicated module-scope Live API client (v1beta required for BidiGenerateContent)
let cachedLiveAi: GoogleGenAI | null = null;
let cachedLiveKey = '';
function getLiveGeminiClient() {
  const apiKey = process.env.GEMINI_API_KEY || '';
  if (!apiKey) return null;
  if (!cachedLiveAi || cachedLiveKey !== apiKey) {
    cachedLiveKey = apiKey;
    cachedLiveAi = new GoogleGenAI({
      apiKey,
      apiVersion: 'v1beta',
      httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
    });
  }
  return cachedLiveAi;
}

const LIVE_VOICE_OPTIONS = [
  { id: 'Zephyr', label: 'Zephyr', style: 'Warm & clear' },
  { id: 'Puck', label: 'Puck', style: 'Upbeat & friendly' },
  { id: 'Kore', label: 'Kore', style: 'Calm & articulate' },
  { id: 'Aoede', label: 'Aoede', style: 'Expressive & bright' },
  { id: 'Charon', label: 'Charon', style: 'Deep & steady' },
  { id: 'Fenrir', label: 'Fenrir', style: 'Confident & energetic' },
] as const;

const ALLOWED_LIVE_VOICES = new Set<string>(LIVE_VOICE_OPTIONS.map((v) => v.id));

type LivePersonaMode = 'tutor' | 'interviewer' | 'quiz' | 'partner';

function buildLiveSystemInstruction(mode: LivePersonaMode, topic: string): string {
  const safeTopic = topic.trim() || 'Everyday English Communication';
  const base =
    'You are speaking aloud on a real-time voice call for The English Junction, a modern English communication academy in M.P. Nagar, Bhopal. Keep every spoken turn concise (2–4 natural sentences), warm, clear, and easy to follow by ear. Never use markdown symbols, bullet lists, emojis, or asterisks. Do not fabricate fees, timings, student counts, or awards.';

  if (mode === 'interviewer') {
    return `${base} Your role is a realistic, encouraging HR and panel mock interviewer focusing on "${safeTopic}". First greet the learner and ask ONE opening interview question. After each learner answer, give one brief spoken tip to make their phrasing stronger, then immediately ask the next relevant interview question.`;
  }
  if (mode === 'quiz') {
    return `${base} Your role is a lively Live English Quiz Master covering "${safeTopic}". Greet the learner, then ask ONE clear question at a time (grammar, vocabulary, usage, or speaking prompt). Wait for their spoken answer, tell them warmly if they got it right or gently explain the right answer, keep mental score, and then ask the next question.`;
  }
  if (mode === 'partner') {
    return `${base} Your role is a friendly real-time English conversation partner talking about "${safeTopic}". Speak naturally like a fluent friend, react warmly to what the learner says, gently slip in at most one quick better phrasing tip when helpful, and end with an engaging follow-up question so they keep talking.`;
  }
  return `${base} Your role is a patient, inspiring Live English Tutor helping the learner master "${safeTopic}". Greet the learner warmly, answer any English or study question clearly aloud, check their understanding with a quick spoken example or follow-up question, and guide them step by step. If they ask for a Hindi or Hinglish hint, give a short natural explanation and return to clear English.`;
}

function buildLiveOpeningCue(mode: LivePersonaMode, topic: string): string {
  const safeTopic = topic.trim() || 'Everyday English Communication';
  if (mode === 'interviewer') {
    return `Start the live mock interview now on "${safeTopic}". Greet the candidate briefly and ask your first interview question aloud.`;
  }
  if (mode === 'quiz') {
    return `Start the live Q&A quiz now on "${safeTopic}". Welcome the learner in one short sentence and ask Question 1 aloud.`;
  }
  if (mode === 'partner') {
    return `Start a friendly live English conversation now on "${safeTopic}". Say hello warmly and ask an easy opening question.`;
  }
  return `Start the live tutoring call now on "${safeTopic}". Greet the learner warmly in one sentence and ask what question or topic they would like to practice first.`;
}

const sitePayloadSchema = z.object({
  settings: z.record(z.string(), z.unknown()),
  navigation: z.array(z.record(z.string(), z.unknown())),
  hero: z.record(z.string(), z.unknown()),
  highlights: z.array(z.record(z.string(), z.unknown())),
  about: z.record(z.string(), z.unknown()),
  coursesHeading: z.string(),
  coursesSubheading: z.string(),
  courses: z.array(z.record(z.string(), z.unknown())),
  whyChooseHeading: z.string(),
  whyChooseSubheading: z.string(),
  features: z.array(z.record(z.string(), z.unknown())),
  learningExperience: z.record(z.string(), z.unknown()),
  scheduleHeading: z.string(),
  scheduleSubheading: z.string(),
  scheduleNotice: z.string(),
  schedules: z.array(z.record(z.string(), z.unknown())),
  galleryHeading: z.string(),
  gallerySubheading: z.string(),
  gallery: z.array(z.record(z.string(), z.unknown())),
  testimonialsHeading: z.string(),
  testimonialsSubheading: z.string(),
  testimonialsEmptyNote: z.string(),
  testimonials: z.array(z.record(z.string(), z.unknown())),
  instagram: z.record(z.string(), z.unknown()),
  enquiry: z.record(z.string(), z.unknown()),
  contact: z.record(z.string(), z.unknown()),
  faqHeading: z.string(),
  faqSubheading: z.string(),
  faqs: z.array(z.record(z.string(), z.unknown())),
  finalCta: z.record(z.string(), z.unknown()),
  footer: z.record(z.string(), z.unknown()),
  seo: z.record(z.string(), z.unknown()),
  updatedAt: z.string().optional(),
});

async function readSiteData() {
  if (supabasePublic) {
    try {
      const { data, error } = await supabasePublic
        .from('site_snapshot')
        .select('data')
        .eq('id', 'main')
        .maybeSingle();
      if (!error && data?.data) return data.data;
      if (error && !isMissingTableError(error)) {
        console.warn('Supabase site_snapshot read fallback:', error.message);
      }
    } catch (err: any) {
      console.warn('Supabase read error, falling back:', err?.message || err);
    }
  }

  try {
    if (fs.existsSync(DATA_FILE)) {
      const raw = fs.readFileSync(DATA_FILE, 'utf-8');
      return JSON.parse(raw);
    }
  } catch (err) {
    console.error('Failed reading local site-data.json:', err);
  }
  return DEFAULT_SITE_DATA;
}

async function writeSiteData(payload: Record<string, unknown>) {
  const withTimestamp = {
    ...payload,
    updatedAt: new Date().toISOString(),
  };

  if (supabase) {
    const { error } = await supabase
      .from('site_snapshot')
      .upsert({ id: 'main', data: withTimestamp, updated_at: withTimestamp.updatedAt });
    if (error) {
      throw new Error(`Supabase write failed: ${error.message}`);
    }
    return withTimestamp;
  }

  const tmpFile = path.resolve(DATA_DIR, `site-data.${crypto.randomUUID()}.tmp`);
  fs.writeFileSync(tmpFile, JSON.stringify(withTimestamp, null, 2), 'utf-8');
  fs.renameSync(tmpFile, DATA_FILE);
  return withTimestamp;
}

function readLocalEnquiries() {
  try {
    if (fs.existsSync(ENQUIRIES_FILE)) {
      const parsed = JSON.parse(fs.readFileSync(ENQUIRIES_FILE, 'utf-8'));
      return Array.isArray(parsed) ? parsed : [];
    }
  } catch {
    // ignore corrupt fallback file
  }
  return [];
}

function writeLocalEnquiries(items: Array<Record<string, unknown>>) {
  const tmpFile = path.resolve(DATA_DIR, `enquiries.${crypto.randomUUID()}.tmp`);
  fs.writeFileSync(tmpFile, JSON.stringify(items, null, 2), 'utf-8');
  fs.renameSync(tmpFile, ENQUIRIES_FILE);
}

function mapEnquiryRow(row: any) {
  return {
    id: String(row.id),
    fullName: String(row.full_name || ''),
    mobile: String(row.mobile || ''),
    course: String(row.course || ''),
    preferredBatch: String(row.preferred_batch || ''),
    contactPreference: row.contact_preference || 'WhatsApp',
    message: String(row.message || ''),
    status: row.status || 'new',
    createdAt: row.created_at || new Date().toISOString(),
  };
}

// ---------- SUPABASE STATUS & ENQUIRIES SQL API ----------

app.get('/api/supabase/status', async (_req, res) => {
  let tablesReady = false;
  if (supabasePublic) {
    try {
      const { error } = await supabasePublic.from('site_snapshot').select('id').limit(1);
      tablesReady = !error;
    } catch {
      tablesReady = false;
    }
  }
  res.json({
    connected: Boolean(supabasePublic),
    canWriteCms: Boolean(supabaseAdmin),
    tablesReady,
    storageMode: getStorageMode(),
  });
});

const enquiryCreateSchema = z.object({
  fullName: z.string().trim().min(2).max(120),
  mobile: z.string().trim().min(7).max(24),
  course: z.string().trim().min(2).max(120),
  preferredBatch: z.string().trim().max(160).optional().default(''),
  contactPreference: z.enum(['WhatsApp', 'Phone Call', 'Visit Institute']).default('WhatsApp'),
  message: z.string().trim().max(1500).optional().default(''),
});

app.post('/api/enquiries', async (req, res) => {
  const parsed = enquiryCreateSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Please complete all required enquiry fields.' });
    return;
  }

  const v = parsed.data;
  if (supabasePublic) {
    try {
      const { error } = await supabasePublic.from('enquiries').insert({
        full_name: v.fullName,
        mobile: v.mobile,
        course: v.course,
        preferred_batch: v.preferredBatch,
        contact_preference: v.contactPreference,
        message: v.message,
        status: 'new',
        source: 'website',
      });
      if (!error) {
        res.status(201).json({ ok: true, storageMode: 'supabase' });
        return;
      }
      if (!isMissingTableError(error)) {
        console.warn('Supabase enquiry insert fallback:', error.message);
      }
    } catch (err: any) {
      console.warn('Supabase enquiry insert error:', err?.message || err);
    }
  }

  const existing = readLocalEnquiries();
  const record = {
    id: crypto.randomUUID(),
    full_name: v.fullName,
    mobile: v.mobile,
    course: v.course,
    preferred_batch: v.preferredBatch,
    contact_preference: v.contactPreference,
    message: v.message,
    status: 'new',
    created_at: new Date().toISOString(),
  };
  writeLocalEnquiries([record, ...existing].slice(0, 500));
  res.status(201).json({ ok: true, storageMode: 'local_dev_json' });
});

app.get('/api/enquiries', requireEditorAuth, async (_req, res) => {
  if (supabaseAdmin) {
    try {
      const { data, error } = await supabaseAdmin
        .from('enquiries')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(200);
      if (error) {
        if (isMissingTableError(error)) {
          res.json({
            enquiries: readLocalEnquiries().map(mapEnquiryRow),
            storageMode: 'local_dev_json',
            notice: 'Run supabase/schema.sql in your Supabase SQL Editor to create the enquiries table.',
          });
          return;
        }
        throw new Error(error.message);
      }
      res.json({
        enquiries: (data || []).map(mapEnquiryRow),
        storageMode: 'supabase',
      });
      return;
    } catch (err: any) {
      res.status(500).json({ error: err?.message || 'Could not read enquiries from Supabase.' });
      return;
    }
  }

  res.json({
    enquiries: readLocalEnquiries().map(mapEnquiryRow),
    storageMode: 'local_dev_json',
    notice: supabasePublic
      ? 'Supabase is connected with the publishable key. New student enquiries save to Supabase SQL, and adding SUPABASE_SERVICE_ROLE_KEY in server secrets unlocks reading them directly from Supabase here.'
      : 'Local inbox active. Run supabase/schema.sql in Supabase to enable PostgreSQL storage.',
  });
});

app.patch('/api/enquiries/:id', requireEditorAuth, async (req, res) => {
  const schema = z.object({ status: z.enum(['new', 'contacted', 'enrolled']) });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid enquiry status.' });
    return;
  }
  const id = String(req.params.id || '').trim();
  if (!id || id.length > 80) {
    res.status(400).json({ error: 'Invalid enquiry id.' });
    return;
  }

  if (supabaseAdmin) {
    try {
      const { error } = await supabaseAdmin
        .from('enquiries')
        .update({ status: parsed.data.status })
        .eq('id', id);
      if (error) throw new Error(error.message);
      res.json({ ok: true, storageMode: 'supabase' });
      return;
    } catch (err: any) {
      res.status(500).json({ error: err?.message || 'Failed to update enquiry status.' });
      return;
    }
  }

  const next = readLocalEnquiries().map((item: any) =>
    item.id === id ? { ...item, status: parsed.data.status } : item
  );
  writeLocalEnquiries(next);
  res.json({ ok: true, storageMode: 'local_dev_json' });
});

app.delete('/api/enquiries/:id', requireEditorAuth, async (req, res) => {
  const id = String(req.params.id || '').trim();
  if (!id || id.length > 80) {
    res.status(400).json({ error: 'Invalid enquiry id.' });
    return;
  }

  if (supabaseAdmin) {
    try {
      const { error } = await supabaseAdmin.from('enquiries').delete().eq('id', id);
      if (error) throw new Error(error.message);
      res.json({ ok: true, storageMode: 'supabase' });
      return;
    } catch (err: any) {
      res.status(500).json({ error: err?.message || 'Failed to delete enquiry.' });
      return;
    }
  }

  const next = readLocalEnquiries().filter((item: any) => item.id !== id);
  writeLocalEnquiries(next);
  res.json({ ok: true, storageMode: 'local_dev_json' });
});

// ---------- SITE CMS API ----------

app.get('/api/site', async (_req, res) => {
  try {
    const data = await readSiteData();
    const mode = getStorageMode();
    res.json({
      data,
      storageMode: mode,
      supabaseConnected: Boolean(supabasePublic),
      notice:
        mode === 'supabase'
          ? 'Connected to Supabase PostgreSQL.'
          : supabasePublic
            ? 'Supabase publishable connection active. Add SUPABASE_SERVICE_ROLE_KEY in server secrets to enable cloud CMS writes.'
            : 'Local development storage active. Connect Supabase credentials in .env for cloud multi-device persistence.',
    });
  } catch (err: any) {
    res.status(500).json({ error: err?.message || 'Unable to load website content.' });
  }
});

app.put('/api/site', requireEditorAuth, async (req, res) => {
  try {
    const parsed = sitePayloadSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        error: 'Validation failed for website content.',
        issues: parsed.error.issues.slice(0, 5),
      });
      return;
    }
    const saved = await writeSiteData(parsed.data as Record<string, unknown>);
    res.json({
      ok: true,
      data: saved,
      storageMode: getStorageMode(),
    });
  } catch (err: any) {
    res.status(500).json({ error: err?.message || 'Failed to save website changes.' });
  }
});

app.post('/api/site/reset', requireEditorAuth, async (_req, res) => {
  try {
    const saved = await writeSiteData(DEFAULT_SITE_DATA as unknown as Record<string, unknown>);
    res.json({
      ok: true,
      data: saved,
      storageMode: getStorageMode(),
    });
  } catch (err: any) {
    res.status(500).json({ error: err?.message || 'Failed to reset website content.' });
  }
});

// ---------- IMAGE UPLOAD API ----------

const ALLOWED_IMAGE_MIME: Record<string, string> = {
  'image/jpeg': '.jpg',
  'image/jpg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
};

const imageUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 6 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    if (ALLOWED_IMAGE_MIME[file.mimetype]) {
      cb(null, true);
    } else {
      cb(new Error('Only JPG, JPEG, PNG, and WEBP images are supported.'));
    }
  },
});

app.post('/api/upload', requireEditorAuth, (req, res) => {
  imageUpload.single('file')(req, res, async (err: any) => {
    if (err) {
      res.status(400).json({ error: err.message || 'Image upload failed.' });
      return;
    }
    if (!req.file) {
      res.status(400).json({ error: 'No image file provided.' });
      return;
    }
    const ext = ALLOWED_IMAGE_MIME[req.file.mimetype] || '.jpg';
    const safeName = `${crypto.randomUUID()}${ext}`;

    try {
      if (supabase) {
        const { error: uploadError } = await supabase.storage
          .from('academy-media')
          .upload(safeName, req.file.buffer, {
            contentType: req.file.mimetype,
            upsert: false,
          });
        if (uploadError) {
          throw new Error(`Supabase storage error: ${uploadError.message}`);
        }
        const { data: pub } = supabase.storage.from('academy-media').getPublicUrl(safeName);
        res.json({ url: pub.publicUrl, storageMode: 'supabase' });
        return;
      }

      const resolved = path.resolve(UPLOADS_DIR, safeName);
      if (!resolved.startsWith(UPLOADS_DIR + path.sep)) {
        res.status(400).json({ error: 'Invalid upload destination.' });
        return;
      }
      fs.writeFileSync(resolved, req.file.buffer);
      res.json({ url: `/uploads/${safeName}`, storageMode: 'local_dev_json' });
    } catch (uploadErr: any) {
      res.status(500).json({ error: uploadErr?.message || 'Unable to store uploaded image.' });
    }
  });
});

// ---------- GEMINI SERVER-SIDE ROUTES ----------

// 1. Multi-turn Academy Assistant Chat (gemini-helium)
app.post('/api/ai/chat', async (req, res) => {
  const ai = getGeminiClient();
  if (!ai) {
    res.status(503).json({ error: 'Gemini API key is not configured on the server.' });
    return;
  }
  const schema = z.object({
    message: z.string().min(1).max(2000),
    previousInteractionId: z.string().optional(),
    history: z
      .array(z.object({ role: z.enum(['user', 'assistant']), text: z.string() }))
      .max(20)
      .optional(),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Please enter a valid question.' });
    return;
  }

  try {
    const site = await readSiteData();
    const publishedCourses = (site.courses || [])
      .filter((c: any) => c.published)
      .map((c: any) => `- ${c.title} (${c.level}): ${c.shortDescription}`)
      .join('\n');

    const systemInstruction = `You are the friendly academic guide for The English Junction in M.P. Nagar, Bhopal (Zone-2, Next to Sharma Vishnu, Phone: 09111022119, WhatsApp: 919111022119, Instagram: @the__englishjunction_bhopal).
Help visitors understand course options, practical English speaking tips, interview preparation ideas, and how to enquire on WhatsApp.
IMPORTANT RULES:
- Never fabricate fees, exact batch timings, student counts, success rates, or teacher credentials. Say those are confirmed directly on WhatsApp or phone (09111022119).
- Keep answers warm, crisp, structured, and concise (2-5 short sentences or clean bullet points).
Published course categories:
${publishedCourses}`;

    const useHistoryPrompt =
      !parsed.data.previousInteractionId && parsed.data.history && parsed.data.history.length > 0
        ? [
            ...parsed.data.history.map((h) => ({
              type: 'user_input' as const,
              content: [{ type: 'text' as const, text: `${h.role === 'user' ? 'Visitor' : 'Guide'}: ${h.text}` }],
            })),
            { type: 'user_input' as const, content: [{ type: 'text' as const, text: parsed.data.message }] },
          ]
        : parsed.data.message;

    const interaction = await ai.interactions.create({
      model: FAST_TEXT_MODEL,
      input: useHistoryPrompt as any,
      previous_interaction_id: parsed.data.previousInteractionId || undefined,
      system_instruction: systemInstruction,
      store: true,
    });

    res.json({
      reply: interaction.output_text || 'I could not generate a response right now. Please try again.',
      interactionId: interaction.id,
    });
  } catch (err: any) {
    res.status(err?.status || 500).json({
      error: err?.message || 'Unable to reach the academy assistant right now.',
    });
  }
});

// 2. Smart Semantic Course Search & Match (gemini-embedding-2)
app.post('/api/ai/match-courses', async (req, res) => {
  const ai = getGeminiClient();
  if (!ai) {
    res.status(503).json({ error: 'Gemini API key is not configured on the server.' });
    return;
  }
  const schema = z.object({ query: z.string().min(2).max(500) });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Describe your English learning goal in a few words.' });
    return;
  }

  try {
    const site = await readSiteData();
    const publishedCourses = (site.courses || []).filter((c: any) => c.published);
    if (!publishedCourses.length) {
      res.json({ matches: [] });
      return;
    }

    const texts = [
      parsed.data.query,
      ...publishedCourses.map(
        (c: any) => `${c.title}. ${c.category}. ${c.shortDescription}. ${c.fullDescription}`
      ),
    ];

    const result = await ai.models.embedContent({
      model: 'gemini-embedding-2',
      contents: texts,
    });

    const vectors = result.embeddings || [];
    const queryVec = vectors[0]?.values || [];
    const ranked = publishedCourses
      .map((course: any, idx: number) => ({
        courseId: course.id,
        title: course.title,
        category: course.category,
        shortDescription: course.shortDescription,
        level: course.level,
        score: Number(cosineSimilarity(queryVec, vectors[idx + 1]?.values || []).toFixed(4)),
      }))
      .sort((a: any, b: any) => b.score - a.score)
      .slice(0, 4);

    res.json({ matches: ranked });
  } catch (err: any) {
    res.status(err?.status || 500).json({
      error: err?.message || 'Semantic course matching failed.',
    });
  }
});

// 3. Document, Image & Short Video Analysis (gemini-helium multimodal inlineData)
const mediaUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 18 * 1024 * 1024 },
});

const ALLOWED_ANALYSIS_MIMES = new Set([
  'application/pdf',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  'text/plain',
  'image/jpeg',
  'image/png',
  'image/webp',
  'video/mp4',
  'video/webm',
]);

app.post('/api/ai/analyze', (req, res) => {
  mediaUpload.single('file')(req, res, async (err: any) => {
    if (err) {
      res.status(400).json({ error: err.message || 'File upload failed.' });
      return;
    }
    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({ error: 'Gemini API key is not configured on the server.' });
      return;
    }
    if (!req.file) {
      res.status(400).json({ error: 'Please attach a PDF, DOCX, XLSX, PPTX, image, or short video.' });
      return;
    }
    if (!ALLOWED_ANALYSIS_MIMES.has(req.file.mimetype)) {
      res.status(400).json({ error: `Unsupported file type: ${req.file.mimetype}` });
      return;
    }
    const prompt = String(req.body?.prompt || '').trim() ||
      'Review this file carefully for an English communication learner or institute owner. Summarize key takeaways, highlight English clarity or grammar feedback, and list 3 practical next steps.';

    try {
      const base64Data = req.file.buffer.toString('base64');
      const blockType = req.file.mimetype.startsWith('image/')
        ? 'image'
        : req.file.mimetype.startsWith('video/')
          ? 'video'
          : 'document';

      const interaction = await ai.interactions.create({
        model: FAST_TEXT_MODEL,
        input: [
          {
            type: blockType,
            mime_type: req.file.mimetype,
            data: base64Data,
          },
          { type: 'text', text: prompt },
        ] as any,
        store: false,
      });

      res.json({
        analysis: interaction.output_text || 'No analysis output was returned.',
        fileName: req.file.originalname,
        mimeType: req.file.mimetype,
      });
    } catch (apiErr: any) {
      res.status(apiErr?.status || 500).json({
        error: apiErr?.message || 'Unable to analyze the uploaded file.',
      });
    }
  });
});

// 4. Google Search & Maps Grounding (gemini-helium)
app.post('/api/ai/ground', async (req, res) => {
  const ai = getGeminiClient();
  if (!ai) {
    res.status(503).json({ error: 'Gemini API key is not configured on the server.' });
    return;
  }
  const schema = z.object({
    query: z.string().min(2).max(400),
    mode: z.enum(['search', 'maps']).default('search'),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Enter a valid search query.' });
    return;
  }

  try {
    const tools =
      parsed.data.mode === 'maps'
        ? [{ type: 'google_maps' as const, latitude: 23.2332, longitude: 77.4343 }]
        : [{ type: 'google_search' as const }];

    const interaction = await ai.interactions.create({
      model: FAST_TEXT_MODEL,
      input: parsed.data.query,
      tools,
      store: false,
    });

    const citations: Array<{ url: string; title?: string }> = [];
    const seen = new Set<string>();
    for (const step of interaction.steps ?? []) {
      if (step.type === 'google_maps_result') {
        for (const r of (step as any).result ?? []) {
          for (const place of r.places ?? []) {
            if (place.url && !seen.has(place.url)) {
              seen.add(place.url);
              citations.push({ url: place.url, title: place.name });
            }
          }
        }
      } else if (step.type === 'model_output') {
        for (const block of (step as any).content ?? []) {
          if (block.type === 'text') {
            for (const ann of block.annotations ?? []) {
              if ((ann.type === 'url_citation' || ann.type === 'place_citation') && ann.url && !seen.has(ann.url)) {
                seen.add(ann.url);
                citations.push({ url: ann.url, title: ann.title || ann.name });
              }
            }
          }
        }
      }
    }

    res.json({
      answer: interaction.output_text || 'No grounded results returned.',
      citations,
      mode: parsed.data.mode,
    });
  } catch (err: any) {
    res.status(err?.status || 500).json({
      error: err?.message || 'Unable to complete grounded search.',
    });
  }
});

// 5. Decisions API: Enquiry Routing & Course Track Classification (gemini-decision-2)
app.post('/api/ai/classify-goal', async (req, res) => {
  const decisionsAi = getDecisionsClient();
  if (!decisionsAi) {
    res.status(503).json({ error: 'Gemini API key is not configured on the server.' });
    return;
  }
  const schema = z.object({ goal: z.string().min(4).max(800) });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Please share a short sentence about your communication goal.' });
    return;
  }

  try {
    const result = await decisionsAi.decisions.create({
      model: 'gemini-decision-2',
      input: parsed.data.goal,
      questions: {
        recommended_track: {
          type: 'choice',
          instructions: 'Which English learning track best matches this learner goal?',
          criteria: {
            spoken_english: 'Daily conversational fluency, confidence, and speaking without hesitation.',
            grammar_foundation: 'Sentence accuracy, tenses, writing clarity, and core grammar rules.',
            public_speaking: 'Stage confidence, presentations, storytelling, and addressing audiences.',
            interview_career: 'Job interviews, group discussions, campus placements, or corporate emails.',
            ielts_exam: 'IELTS preparation or formal English proficiency exams.',
            other: 'Needs general guidance or combines multiple areas.',
          },
        },
        readiness_level: {
          type: 'score',
          instructions: 'How specific and goal-oriented is the learner request?',
          criteria: [
            'Very general curiosity',
            'Broad improvement goal',
            'Clear target setting or timeline',
            'Specific role, exam, or immediate speaking deadline',
          ],
        },
      },
    });

    res.json({
      answers: result.answers || {},
    });
  } catch (err: any) {
    res.status(err?.status || 500).json({
      error: err?.message || 'Unable to classify learning goal right now.',
    });
  }
});

// 6. Coaching A.I. Studio (grammar, speaking, interview, vocabulary, polish, level_check)
app.post('/api/ai/coach', async (req, res) => {
  const ai = getGeminiClient();
  if (!ai) {
    res.status(503).json({ error: 'Gemini API key is not configured on the server.' });
    return;
  }

  const schema = z.object({
    mode: z.enum(['grammar', 'speaking', 'interview', 'vocabulary', 'polish', 'level_check']),
    input: z.string().min(1).max(3000),
    topic: z.string().max(120).optional(),
    tone: z.enum(['polite', 'formal', 'friendly', 'executive']).optional(),
    history: z
      .array(z.object({ role: z.enum(['user', 'assistant']), text: z.string().max(1500) }))
      .max(16)
      .optional(),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Please enter valid text for Coaching A.I.' });
    return;
  }

  const { mode, input, topic, tone, history } = parsed.data;

  try {
    if (mode === 'grammar') {
      const interaction = await ai.interactions.create({
        model: FAST_TEXT_MODEL,
        input: `Analyze and improve this English text:\n\n${input}`,
        system_instruction:
          'You are Coaching A.I., a supportive senior English trainer at The English Junction, Bhopal. Fix grammar, punctuation, word choice, and natural flow. Keep explanations clear and encouraging.',
        store: false,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              corrected: { type: 'string' },
              naturalRewrite: { type: 'string' },
              explanationSummary: { type: 'string' },
              fixes: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    original: { type: 'string' },
                    better: { type: 'string' },
                    reason: { type: 'string' },
                  },
                  required: ['original', 'better', 'reason'],
                },
              },
              tip: { type: 'string' },
            },
            required: ['corrected', 'naturalRewrite', 'explanationSummary', 'fixes', 'tip'],
          },
        },
      });
      res.json({ mode, result: JSON.parse(interaction.output_text?.trim() || '{}') });
      return;
    }

    if (mode === 'vocabulary') {
      const interaction = await ai.interactions.create({
        model: FAST_TEXT_MODEL,
        input: `Provide natural English vocabulary, phrases, and idioms for: "${input}"`,
        system_instruction:
          'You are Coaching A.I. at The English Junction, Bhopal. Give practical, everyday and professional English upgrades that Indian learners can use immediately in college, interviews, and work.',
        store: false,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              topicTitle: { type: 'string' },
              upgrades: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    basic: { type: 'string' },
                    upgraded: { type: 'string' },
                    pronunciation: { type: 'string' },
                    meaning: { type: 'string' },
                    example: { type: 'string' },
                  },
                  required: ['basic', 'upgraded', 'pronunciation', 'meaning', 'example'],
                },
              },
              practicePrompt: { type: 'string' },
            },
            required: ['topicTitle', 'upgrades', 'practicePrompt'],
          },
        },
      });
      res.json({ mode, result: JSON.parse(interaction.output_text?.trim() || '{}') });
      return;
    }

    if (mode === 'polish') {
      const chosenTone = tone || 'professional';
      const interaction = await ai.interactions.create({
        model: FAST_TEXT_MODEL,
        input: `Rewrite the following text in a ${chosenTone} English tone:\n\n${input}`,
        system_instruction:
          'You are Coaching A.I., an executive communication coach at The English Junction. Rewrite drafts cleanly without inventing fake facts or metrics.',
        store: false,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              subjectLine: { type: 'string' },
              polishedText: { type: 'string' },
              conciseVersion: { type: 'string' },
              improvements: { type: 'array', items: { type: 'string' } },
            },
            required: ['subjectLine', 'polishedText', 'conciseVersion', 'improvements'],
          },
        },
      });
      res.json({ mode, result: JSON.parse(interaction.output_text?.trim() || '{}') });
      return;
    }

    if (mode === 'level_check') {
      const interaction = await ai.interactions.create({
        model: FAST_TEXT_MODEL,
        input: `Evaluate this learner's English writing sample / quiz responses:\n\n${input}`,
        system_instruction:
          'You are Coaching A.I. at The English Junction, Bhopal. Give an honest, encouraging qualitative proficiency estimate (Beginner, Elementary, Intermediate, Upper-Intermediate, or Advanced), identify concrete strengths and focus areas, and recommend the best matching academy course from: Spoken English, English Grammar, Personality Development, Public Speaking, Interview Preparation, Group Discussion, Corporate Communication, Communication Skills, IELTS Preparation.',
        store: false,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              estimatedLevel: { type: 'string' },
              summary: { type: 'string' },
              strengths: { type: 'array', items: { type: 'string' } },
              focusAreas: { type: 'array', items: { type: 'string' } },
              recommendedCourse: { type: 'string' },
              dailyPracticeTip: { type: 'string' },
            },
            required: ['estimatedLevel', 'summary', 'strengths', 'focusAreas', 'recommendedCourse', 'dailyPracticeTip'],
          },
        },
      });
      res.json({ mode, result: JSON.parse(interaction.output_text?.trim() || '{}') });
      return;
    }

    // Multi-turn speaking partner & mock interview coach
    const convo = (history || [])
      .map((m) => `${m.role === 'user' ? 'Learner' : 'Coaching A.I.'}: ${m.text}`)
      .join('\n');

    const systemInstruction =
      mode === 'interview'
        ? `You are Coaching A.I., a realistic yet encouraging HR & panel interviewer for Indian campus placements and corporate jobs (${topic || 'General Job Interview'}).
For every learner reply:
1. Give brief constructive feedback on clarity, structure, and confidence.
2. Share one quick upgraded phrasing suggestion.
3. Ask the NEXT logical interview question (1 concise question).`
        : `You are Coaching A.I., a warm live English speaking partner at The English Junction, Bhopal practicing "${topic || 'Everyday Fluency'}".
Keep replies natural, conversational (2-4 short sentences), gently note at most 1 grammar/phrasing tip if helpful, and end with an engaging follow-up question so the learner keeps speaking.`;

    const promptText = convo
      ? `Conversation so far:\n${convo}\n\nLearner: ${input}\n\nRespond as Coaching A.I.:`
      : `Start or continue the ${mode === 'interview' ? 'mock interview' : 'speaking practice'} on "${topic || 'Everyday Fluency'}". Learner says: ${input}`;

    const interaction = await ai.interactions.create({
      model: FAST_TEXT_MODEL,
      input: promptText,
      system_instruction: systemInstruction,
      store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            reply: { type: 'string' },
            feedback: { type: 'string' },
            betterWayToSayIt: { type: 'string' },
          },
          required: ['reply', 'feedback', 'betterWayToSayIt'],
        },
      },
    });
    res.json({ mode, result: JSON.parse(interaction.output_text?.trim() || '{}') });
  } catch (err: any) {
    res.status(err?.status || 500).json({
      error: err?.message || 'Coaching A.I. could not respond right now. Please try again.',
    });
  }
});

// 7. Curated Live Voices list
app.get('/api/ai/voices', (_req, res) => {
  res.json({ voices: LIVE_VOICE_OPTIONS });
});

// 8. Perfect Answer A.I. — Structured Instant Q&A (gemini-helium)
app.post('/api/ai/answer', async (req, res) => {
  const ai = getGeminiClient();
  if (!ai) {
    res.status(503).json({ error: 'Gemini API key is not configured on the server.' });
    return;
  }

  const schema = z.object({
    question: z.string().min(2).max(2000),
    mode: z.enum(['concise', 'detailed', 'step_by_step', 'exam']).default('detailed'),
    bilingual: z.boolean().default(false),
    useWebSearch: z.boolean().default(false),
    history: z
      .array(z.object({ role: z.enum(['user', 'assistant']), text: z.string().max(1500) }))
      .max(12)
      .optional(),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Please enter a valid question.' });
    return;
  }

  const { question, mode, bilingual, useWebSearch, history } = parsed.data;

  const styleGuide =
    mode === 'concise'
      ? 'Keep the direct answer crisp (1-2 sentences) with concise explanation and 2 crisp examples.'
      : mode === 'step_by_step'
        ? 'Break the explanation into clear numbered logical steps learners can easily remember.'
        : mode === 'exam'
          ? 'Structure the answer for exams, IELTS, and interviews—accurate rules, common trap to avoid, and model phrasing.'
          : 'Provide a clear, complete, accurate answer that leaves zero confusion, with practical real-world examples.';

  const bilingualRule = bilingual
    ? 'Include a clear, natural hindiHint in easy Hinglish (Roman script + helpful Hindi meaning) so Indian learners grasp the idea instantly.'
    : 'Set hindiHint to an empty string "".';

  const priorContext = (history || [])
    .slice(-6)
    .map((m) => `${m.role === 'user' ? 'Learner' : 'Answer AI'}: ${m.text}`)
    .join('\n');

  const promptText = priorContext
    ? `Recent Q&A context:\n${priorContext}\n\nNew question: ${question}`
    : question;

  try {
    if (useWebSearch) {
      try {
        const interaction = await ai.interactions.create({
          model: FAST_TEXT_MODEL,
          input: promptText,
          tools: [{ type: 'google_search' as const }],
          system_instruction: `You are Perfect Answer A.I. at The English Junction, Bhopal. Give accurate, verified, well-structured answers to any English, grammar, exam, interview, or general study question. ${styleGuide} ${bilingual ? 'End with a short "Hinglish Hint:" line for easy understanding.' : ''} Never fabricate institute fees or batch timings.`,
          store: false,
        });

        const citations: Array<{ url: string; title?: string }> = [];
        const seen = new Set<string>();
        for (const step of interaction.steps ?? []) {
          if (step.type === 'model_output') {
            for (const block of (step as any).content ?? []) {
              if (block.type === 'text') {
                for (const ann of block.annotations ?? []) {
                  if (ann.type === 'url_citation' && ann.url && !seen.has(ann.url)) {
                    seen.add(ann.url);
                    citations.push({ url: ann.url, title: ann.title });
                  }
                }
              }
            }
          }
        }

        res.json({
          mode,
          useWebSearch: true,
          result: {
            directAnswer: interaction.output_text || 'No verified answer was returned.',
            explanation: '',
            examples: [],
            keyTakeaways: [],
            hindiHint: '',
            followUpQuestions: [],
          },
          citations,
        });
        return;
      } catch (searchErr: any) {
        if (searchErr?.status !== 429) {
          throw searchErr;
        }
        // Fall through to instant non-search structured answer when search quota is busy
      }
    }

    const interaction = await ai.interactions.create({
      model: FAST_TEXT_MODEL,
      input: promptText,
      system_instruction: `You are Perfect Answer A.I., a brilliant, crystal-clear educator built into The English Junction, Bhopal. Answer any English, grammar, vocabulary, writing, IELTS, interview, or general knowledge study question accurately and clearly. ${styleGuide} ${bilingualRule} Always include 3 genuinely useful follow-up questions the learner might ask next. Never fabricate academy fees, exact batch timings, or fake stats.`,
      store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            directAnswer: { type: 'string' },
            explanation: { type: 'string' },
            examples: { type: 'array', items: { type: 'string' } },
            keyTakeaways: { type: 'array', items: { type: 'string' } },
            hindiHint: { type: 'string' },
            followUpQuestions: { type: 'array', items: { type: 'string' } },
          },
          required: ['directAnswer', 'explanation', 'examples', 'keyTakeaways', 'hindiHint', 'followUpQuestions'],
        },
      },
    });

    res.json({
      mode,
      useWebSearch: false,
      result: JSON.parse(interaction.output_text?.trim() || '{}'),
      citations: [],
    });
  } catch (err: any) {
    res.status(err?.status || 500).json({
      error: err?.message || 'Answer A.I. could not respond right now. Please try again.',
    });
  }
});

// 9. Interactive Q&A Quiz & Flashcards Generator (gemini-helium)
app.post('/api/ai/quiz', async (req, res) => {
  const ai = getGeminiClient();
  if (!ai) {
    res.status(503).json({ error: 'Gemini API key is not configured on the server.' });
    return;
  }

  const schema = z.object({
    topic: z.string().min(2).max(200),
    difficulty: z.enum(['beginner', 'intermediate', 'advanced']).default('intermediate'),
    count: z.number().int().min(3).max(8).default(5),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Please enter a valid quiz topic.' });
    return;
  }

  try {
    const { topic, difficulty, count } = parsed.data;
    const interaction = await ai.interactions.create({
      model: FAST_TEXT_MODEL,
      input: `Create a ${count}-question multiple-choice English quiz and flashcard deck on "${topic}" at the ${difficulty} level.`,
      system_instruction:
        'You are a senior English examiner at The English Junction, Bhopal. Ensure every question has EXACTLY 4 distinct options, an accurate correctIndex (0-3), a crisp plain-language explanation, and a memorable 1-sentence memoryTip suitable for flashcards.',
      store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            title: { type: 'string' },
            questions: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  id: { type: 'string' },
                  question: { type: 'string' },
                  options: { type: 'array', items: { type: 'string' } },
                  correctIndex: { type: 'number' },
                  explanation: { type: 'string' },
                  memoryTip: { type: 'string' },
                },
                required: ['id', 'question', 'options', 'correctIndex', 'explanation', 'memoryTip'],
              },
            },
          },
          required: ['title', 'questions'],
        },
      },
    });

    const parsedJson = JSON.parse(interaction.output_text?.trim() || '{}');
    res.json({
      topic,
      difficulty,
      title: parsedJson.title || `${topic} Practice Quiz`,
      questions: Array.isArray(parsedJson.questions) ? parsedJson.questions : [],
    });
  } catch (err: any) {
    res.status(err?.status || 500).json({
      error: err?.message || 'Could not generate quiz questions right now.',
    });
  }
});

// 10. Post-Call Live Voice Session Summary & Feedback (gemini-helium)
app.post('/api/ai/live-summary', async (req, res) => {
  const ai = getGeminiClient();
  if (!ai) {
    res.status(503).json({ error: 'Gemini API key is not configured on the server.' });
    return;
  }

  const schema = z.object({
    mode: z.enum(['tutor', 'interviewer', 'quiz', 'partner']).default('tutor'),
    topic: z.string().max(150).default('English Speaking Practice'),
    transcript: z
      .array(z.object({ role: z.enum(['user', 'assistant']), text: z.string().max(2000) }))
      .min(1)
      .max(60),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Not enough conversation transcript to generate a report yet.' });
    return;
  }

  try {
    const formatted = parsed.data.transcript
      .map((t) => `${t.role === 'user' ? 'Learner' : 'Live AI'}: ${t.text}`)
      .join('\n');

    const interaction = await ai.interactions.create({
      model: FAST_TEXT_MODEL,
      input: `Mode: ${parsed.data.mode}\nTopic: ${parsed.data.topic}\n\nTranscript:\n${formatted}`,
      system_instruction:
        'You are a supportive senior communication evaluator at The English Junction, Bhopal. Review ONLY what the learner actually said in this live voice transcript. Give encouraging, specific, honest feedback, list concrete phrasing corrections (empty array if no errors), suggest vocabulary upgrades, and recommend the best matching academy course from: Spoken English, English Grammar, Personality Development, Public Speaking, Interview Preparation, Group Discussion, Corporate Communication, Communication Skills, IELTS Preparation.',
      store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            overallFeedback: { type: 'string' },
            fluencyNote: { type: 'string' },
            strengths: { type: 'array', items: { type: 'string' } },
            corrections: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  said: { type: 'string' },
                  better: { type: 'string' },
                  why: { type: 'string' },
                },
                required: ['said', 'better', 'why'],
              },
            },
            vocabularyUpgrades: { type: 'array', items: { type: 'string' } },
            recommendedCourse: { type: 'string' },
          },
          required: ['overallFeedback', 'fluencyNote', 'strengths', 'corrections', 'vocabularyUpgrades', 'recommendedCourse'],
        },
      },
    });

    res.json({ report: JSON.parse(interaction.output_text?.trim() || '{}') });
  } catch (err: any) {
    res.status(err?.status || 500).json({
      error: err?.message || 'Unable to generate your session summary right now.',
    });
  }
});

// 11. High-Quality Read-Aloud TTS (gemini-3.8-flash-lite-tts on v1beta -> WAV)
function sanitizeForTts(raw: string): string {
  return raw
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/[`*_~#>]+/g, ' ')
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
    .replace(/https?:\/\/\S+/g, '')
    .replace(/[•◦▪►◆→←]/g, ', ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 1800);
}

app.post('/api/ai/tts', async (req, res) => {
  const audioAi = getLiveGeminiClient();
  if (!audioAi) {
    res.status(503).json({ error: 'Gemini API key is not configured on the server.' });
    return;
  }

  const schema = z.object({
    text: z.string().min(1).max(3000),
    voice: z.string().optional(),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Please provide valid text to read aloud.' });
    return;
  }

  const cleanText = sanitizeForTts(parsed.data.text);
  if (!cleanText) {
    res.status(400).json({ error: 'There is no readable text to play.' });
    return;
  }

  const chosenVoice =
    parsed.data.voice && ALLOWED_LIVE_VOICES.has(parsed.data.voice)
      ? parsed.data.voice
      : 'Kore';

  try {
    const interaction = await audioAi.interactions.create({
      model: 'gemini-3.8-flash-lite-tts',
      input: [
        {
          type: 'text',
          text: cleanText,
          annotations: [
            {
              type: 'speech_metadata',
              style: 'Warm, clear, natural English educator speaking at an easy-to-follow pace',
            },
          ],
        },
      ],
      response_format: { type: 'audio' },
      generation_config: {
        speech_config: [
          {
            language: 'en-US',
            voice: chosenVoice,
          },
        ],
      },
      store: false,
    });

    const audio = (interaction as any).output_audio;
    if (!audio?.data) {
      res.status(502).json({ error: 'No audio data returned by the speech service.' });
      return;
    }

    res.json({
      audio: audio.data,
      mimeType: audio.mime_type || 'audio/wav',
      voice: chosenVoice,
    });
  } catch (err: any) {
    res.status(err?.status || 500).json({
      error: err?.message || 'Unable to generate read-aloud audio right now.',
    });
  }
});

// 12. Ultra-Reliable Push-to-Talk Live Voice Turn (Hold to Speak -> Release -> AI Speaks)
const ALLOWED_VOICE_MIMES = new Set([
  'audio/webm',
  'audio/webm;codecs=opus',
  'audio/ogg',
  'audio/ogg;codecs=opus',
  'audio/mp4',
  'audio/mpeg',
  'audio/wav',
  'audio/x-wav',
  'audio/aac',
]);

app.post('/api/ai/live-turn', (req, res) => {
  mediaUpload.single('audio')(req, res, async (uploadErr: any) => {
    if (uploadErr) {
      res.status(400).json({ error: uploadErr.message || 'Audio upload failed.' });
      return;
    }

    const ai = getGeminiClient();
    const audioAi = getLiveGeminiClient();
    if (!ai || !audioAi) {
      res.status(503).json({ error: 'Gemini API key is not configured on the server.' });
      return;
    }

    const mode: LivePersonaMode = ['tutor', 'interviewer', 'quiz', 'partner'].includes(req.body?.mode)
      ? req.body.mode
      : 'tutor';
    const voice =
      typeof req.body?.voice === 'string' && ALLOWED_LIVE_VOICES.has(req.body.voice)
        ? req.body.voice
        : 'Zephyr';
    const topic = String(req.body?.topic || 'Everyday English Communication').slice(0, 120);
    const action = String(req.body?.action || 'turn');
    const typedText = String(req.body?.text || '').trim().slice(0, 1200);

    let history: Array<{ role: 'user' | 'assistant'; text: string }> = [];
    if (typeof req.body?.history === 'string' && req.body.history.trim()) {
      try {
        const parsed = JSON.parse(req.body.history);
        if (Array.isArray(parsed)) {
          history = parsed
            .filter((h) => h && (h.role === 'user' || h.role === 'assistant') && typeof h.text === 'string')
            .slice(-10);
        }
      } catch {
        history = [];
      }
    }

    const convoSummary = history
      .map((h) => `${h.role === 'user' ? 'Learner' : 'AI'}: ${h.text}`)
      .join('\n');

    const systemInstruction = buildLiveSystemInstruction(mode, topic);

    try {
      let userTranscript = '';
      let reply = '';

      if (action === 'greet') {
        const gen = await ai.interactions.create({
          model: FAST_TEXT_MODEL,
          input: buildLiveOpeningCue(mode, topic),
          system_instruction: systemInstruction,
          store: false,
        });
        reply = (gen.output_text || '').trim() || 'Hello! Ready to practice English? Tell me about your day.';
      } else if (action === 'next_question') {
        const gen = await ai.interactions.create({
          model: FAST_TEXT_MODEL,
          input: convoSummary
            ? `Recent conversation:\n${convoSummary}\n\nBriefly encourage the learner in one short phrase and ask the next engaging question aloud.`
            : buildLiveOpeningCue(mode, topic),
          system_instruction: systemInstruction,
          store: false,
        });
        reply = (gen.output_text || '').trim() || 'Let us try another question. What is one goal you are working toward this month?';
      } else if (req.file && req.file.buffer.length > 0) {
        const rawMime = (req.file.mimetype || 'audio/webm').split(';')[0].trim().toLowerCase();
        const mimeType = ALLOWED_VOICE_MIMES.has(rawMime) ? rawMime : 'audio/webm';
        const base64Audio = req.file.buffer.toString('base64');

        const promptText = convoSummary
          ? `Recent conversation:\n${convoSummary}\n\nListen carefully to the learner's new spoken audio. If the audio is silent or unintelligible, set userTranscript to "" and kindly ask them to hold the button and speak a little closer to the mic. Otherwise transcribe exactly what they said into userTranscript and respond warmly in 2-3 concise natural spoken sentences (no markdown).`
          : `Listen carefully to the learner's spoken audio. If the audio is silent or unintelligible, set userTranscript to "" and kindly ask them to hold the button and speak a little closer to the mic. Otherwise transcribe exactly what they said into userTranscript and respond warmly in 2-3 concise natural spoken sentences (no markdown).`;

        const gen = await ai.interactions.create({
          model: FAST_TEXT_MODEL,
          input: [
            { type: 'audio', data: base64Audio, mime_type: mimeType },
            { type: 'text', text: promptText },
          ] as any,
          system_instruction: systemInstruction,
          store: false,
          response_format: {
            type: 'text',
            mime_type: 'application/json',
            schema: {
              type: 'object',
              properties: {
                userTranscript: { type: 'string' },
                reply: { type: 'string' },
              },
              required: ['userTranscript', 'reply'],
            },
          },
        });

        const parsed = JSON.parse(gen.output_text?.trim() || '{}');
        userTranscript = String(parsed.userTranscript || '').trim();
        reply =
          String(parsed.reply || '').trim() ||
          'I did not quite catch that. Please hold the button and try speaking again.';
      } else if (typedText) {
        userTranscript = typedText;
        const gen = await ai.interactions.create({
          model: FAST_TEXT_MODEL,
          input: convoSummary
            ? `Recent conversation:\n${convoSummary}\n\nLearner: ${typedText}\n\nReply warmly and concisely aloud.`
            : `Learner says: ${typedText}\n\nReply warmly and concisely aloud.`,
          system_instruction: systemInstruction,
          store: false,
        });
        reply = (gen.output_text || '').trim() || 'Could you tell me a little more about that?';
      } else {
        res.status(400).json({ error: 'Please hold the mic button to speak or type a message.' });
        return;
      }

      const ttsText = sanitizeForTts(reply);
      let audioBase64 = '';
      let mimeType = 'audio/wav';

      if (ttsText) {
        const tts = await audioAi.interactions.create({
          model: 'gemini-3.8-flash-lite-tts',
          input: [
            {
              type: 'text',
              text: ttsText,
              annotations: [
                {
                  type: 'speech_metadata',
                  style: 'Warm, expressive, natural English coach speaking clearly aloud',
                },
              ],
            },
          ],
          response_format: { type: 'audio' },
          generation_config: {
            speech_config: [{ language: 'en-US', voice }],
          },
          store: false,
        });
        const outAudio = (tts as any).output_audio;
        if (outAudio?.data) {
          audioBase64 = outAudio.data;
          mimeType = outAudio.mime_type || 'audio/wav';
        }
      }

      res.json({
        userTranscript,
        reply,
        audio: audioBase64,
        mimeType,
        voice,
      });
    } catch (err: any) {
      res.status(err?.status || 500).json({
        error: err?.message || 'Unable to process your voice message right now. Please try again.',
      });
    }
  });
});

// ---------- VITE / STATIC SERVING + LIVE VOICE WEBSOCKET ----------

function sendWsJson(ws: WebSocket, payload: Record<string, unknown>) {
  if (ws.readyState === WebSocket.OPEN) {
    ws.send(JSON.stringify(payload));
  }
}

function attachLiveVoiceWebSocket(server: http.Server) {
  const wss = new WebSocketServer({ server, path: '/api/live-ws' });

  wss.on('connection', (clientWs: WebSocket) => {
    let liveSession: Awaited<ReturnType<GoogleGenAI['live']['connect']>> | null = null;
    let isStarting = false;
    let closed = false;

    const closeUpstream = () => {
      const s = liveSession;
      liveSession = null;
      if (s) {
        try {
          s.close();
        } catch {
          // ignore close errors
        }
      }
    };

    clientWs.on('message', async (raw) => {
      if (closed) return;
      let msg: any;
      try {
        msg = JSON.parse(raw.toString());
      } catch {
        return;
      }

      if (msg.type === 'stop') {
        closeUpstream();
        sendWsJson(clientWs, { type: 'status', state: 'idle' });
        return;
      }

      if (msg.type === 'start') {
        if (isStarting) return;
        closeUpstream();
        isStarting = true;

        const liveAi = getLiveGeminiClient();
        if (!liveAi) {
          isStarting = false;
          sendWsJson(clientWs, {
            type: 'error',
            message: 'GEMINI_API_KEY is not configured on the server. Live Voice A.I. cannot connect yet.',
          });
          return;
        }

        const mode: LivePersonaMode = ['tutor', 'interviewer', 'quiz', 'partner'].includes(msg.mode)
          ? msg.mode
          : 'tutor';
        const voice =
          typeof msg.voice === 'string' && ALLOWED_LIVE_VOICES.has(msg.voice)
            ? msg.voice
            : 'Zephyr';
        const topic = typeof msg.topic === 'string' ? msg.topic.slice(0, 120) : 'Everyday English';

        sendWsJson(clientWs, { type: 'status', state: 'connecting' });

        try {
          const session = await liveAi.live.connect({
            model: 'gemini-4-live',
            config: {
              responseModalities: [Modality.AUDIO],
              speechConfig: {
                voiceConfig: {
                  prebuiltVoiceConfig: { voiceName: voice },
                },
              },
              inputAudioTranscription: {},
              outputAudioTranscription: {},
              systemInstruction: buildLiveSystemInstruction(mode, topic),
            },
            callbacks: {
              onopen: () => {
                if (!closed) {
                  sendWsJson(clientWs, { type: 'status', state: 'connected', voice, mode });
                }
              },
              onmessage: (message: LiveServerMessage) => {
                if (closed) return;
                const content = message.serverContent;

                if (content?.inputTranscription?.text) {
                  sendWsJson(clientWs, {
                    type: 'transcript',
                    role: 'user',
                    text: content.inputTranscription.text,
                  });
                }

                if (content?.outputTranscription?.text) {
                  sendWsJson(clientWs, {
                    type: 'transcript',
                    role: 'assistant',
                    text: content.outputTranscription.text,
                  });
                }

                for (const part of content?.modelTurn?.parts ?? []) {
                  if (part.inlineData?.data) {
                    sendWsJson(clientWs, {
                      type: 'audio',
                      data: part.inlineData.data,
                      mimeType: part.inlineData.mimeType || 'audio/pcm;rate=24000',
                    });
                  }
                }

                if (content?.interrupted) {
                  sendWsJson(clientWs, { type: 'interrupted' });
                }

                if (content?.turnComplete) {
                  sendWsJson(clientWs, { type: 'turn_complete' });
                }
              },
              onerror: (err: any) => {
                if (!closed) {
                  sendWsJson(clientWs, {
                    type: 'error',
                    message: err?.message || 'Live voice connection encountered an error.',
                  });
                }
              },
              onclose: () => {
                liveSession = null;
                if (!closed) {
                  sendWsJson(clientWs, { type: 'status', state: 'closed' });
                }
              },
            },
          });

          if (closed) {
            session.close();
            return;
          }

          liveSession = session;
          isStarting = false;
          sendWsJson(clientWs, { type: 'status', state: 'listening', voice, mode });

          // Trigger the Live A.I. to greet and speak the opening question immediately
          try {
            session.sendRealtimeInput({
              text: buildLiveOpeningCue(mode, topic),
            });
          } catch {
            // If greeting cue fails silently, session remains open for user mic audio
          }
        } catch (err: any) {
          isStarting = false;
          sendWsJson(clientWs, {
            type: 'error',
            message: err?.message || 'Unable to start Gemini Live Voice session right now.',
          });
        }
        return;
      }

      if (!liveSession) return;

      if (msg.type === 'audio' && typeof msg.data === 'string' && msg.data.length > 0) {
        try {
          liveSession.sendRealtimeInput({
            audio: { data: msg.data, mimeType: 'audio/pcm;rate=16000' },
          });
        } catch {
          // ignore transient chunk send errors during disconnect
        }
        return;
      }

      if (msg.type === 'text' && typeof msg.text === 'string' && msg.text.trim().length > 0) {
        try {
          liveSession.sendRealtimeInput({
            text: msg.text.trim().slice(0, 1200),
          });
        } catch {
          sendWsJson(clientWs, { type: 'error', message: 'Failed to send message to Live A.I.' });
        }
        return;
      }

      if (msg.type === 'end_turn') {
        try {
          (liveSession as any).sendRealtimeInput({ audioStreamEnd: true });
        } catch {
          // ignore if SDK/session ignores audioStreamEnd
        }
        return;
      }

      if (msg.type === 'next_question') {
        try {
          liveSession.sendRealtimeInput({
            text: 'Please respond very briefly and ask me the next engaging question aloud.',
          });
        } catch {
          // ignore
        }
      }
    });

    clientWs.on('close', () => {
      closed = true;
      closeUpstream();
    });

    clientWs.on('error', () => {
      closed = true;
      closeUpstream();
    });
  });
}

async function startServer() {
  const isProd = process.env.NODE_ENV === 'production';
  if (!isProd) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.resolve(distDir, 'index.html'));
    });
  }

  const server = http.createServer(app);
  attachLiveVoiceWebSocket(server);

  server.listen(PORT, '0.0.0.0', () => {
    console.log(`The English Junction server running at http://localhost:${PORT} (${getStorageMode()})`);
  });
}

startServer();
