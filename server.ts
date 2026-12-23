import express from 'express';
import next from 'next';
import { createServer } from 'http';
import { Server } from 'socket.io';
import crypto from 'crypto';
import argon2 from 'argon2';
import { authenticator } from 'otplib';
import QRCode from 'qrcode';
import dotenv from 'dotenv';
import * as pty from 'node-pty';
import { createFileManagerRouter } from './lib/file-manager-router';
import { createSqliteManagerRouter } from './lib/sqlite-manager-router';
import { JobManager } from './lib/job-manager';
import { createOperationsRouter } from './lib/operations-router';
import { escapeCsvCell, validateRuntimeConfig } from './lib/security-utils';
import { SqliteDatabase, type AuditEntry, type AuditLevel, type AuditResult, type Role, type StoredSession, type StoredUser } from './lib/sqlite-database';
import { RequestMetricsCollector } from './lib/observability';
import { collectHostMetrics, collectSqliteHealth, collectSystemSummary } from './lib/overview';
import { TerminalSessionRegistry } from './lib/terminal-session-registry';
import { hasCapability, type Capability } from './lib/capabilities';
import os from 'os';
import path from 'path';
import fs from 'fs';
import { execFile } from 'child_process';
import { promisify } from 'util';
import { createCorsMiddleware } from './lib/cors-config';
import { cookieValue, sessionCredential, StepUpGrants } from './lib/auth-credentials';
import { decryptNoteText, encryptNoteText, noteEncryptionKey } from './lib/secure-notes';
import { generateSharedTotp, readSharedTotp } from './lib/vault-share';
import { normalizeFestiveMusicConfig, parseYouTubeUrl, type FestiveMusicConfig } from './lib/festive-music';

dotenv.config({ path: path.join(process.cwd(), '.env'), override: false, quiet: true });

const dev = process.env.NODE_ENV !== 'production';
const backendOnly = process.argv.includes('--backend');
const nextApp = backendOnly ? null : next({ dev });
const handle = nextApp?.getRequestHandler();
const FILE_MANAGER_ROOT = path.resolve(process.env.FILE_MANAGER_ROOT || process.cwd());
const FILE_MANAGER_TRASH_DIR = path.resolve(process.env.FILE_MANAGER_TRASH_DIR || path.join(process.cwd(), '.terminal-trash'));
const FILE_MANAGER_DIRECT_DELETE_PATHS = String(process.env.FILE_MANAGER_DIRECT_DELETE_PATHS || '').split(',').map(value => value.trim()).filter(Boolean);
const SQLITE_MANAGER_ROOT = path.resolve(process.env.SQLITE_MANAGER_ROOT || FILE_MANAGER_ROOT);
const SQLITE_BROWSER_ROOT = path.resolve(process.env.SQLITE_BROWSER_ROOT || path.parse(process.cwd()).root);
const SQLITE_BACKUP_DIR = path.resolve(process.env.SQLITE_BACKUP_DIR || path.join(SQLITE_MANAGER_ROOT, '.terminal-sqlite-backups'));
const JOB_DATA_DIR = path.resolve(process.env.JOB_DATA_DIR || path.join(process.cwd(), '.terminal-jobs'));
let QUICK_SHARE_DIR = path.resolve(process.env.QUICK_SHARE_DIR || path.join(os.tmpdir(), 'terminal-quick-share'));
const quickShareMaxFileMb = Number(process.env.QUICK_SHARE_MAX_FILE_MB || 2048);
const quickShareTtlMinutes = Number(process.env.QUICK_SHARE_TTL_MINUTES || 1440);
const quickShareTotalGb = Number(process.env.QUICK_SHARE_MAX_TOTAL_GB || 20);
const quickSharePerIpGb = Number(process.env.QUICK_SHARE_MAX_PER_IP_GB || 4);
const QUICK_SHARE_MAX_SIZE = (Number.isFinite(quickShareMaxFileMb) ? Math.min(2048, Math.max(1, quickShareMaxFileMb)) : 2048) * 1024 * 1024;
const QUICK_SHARE_TTL_MS = (Number.isFinite(quickShareTtlMinutes) ? Math.min(1440, Math.max(1, quickShareTtlMinutes)) : 1440) * 60_000;
const QUICK_SHARE_MAX_TOTAL_SIZE = (Number.isFinite(quickShareTotalGb) ? Math.min(200, Math.max(1, quickShareTotalGb)) : 20) * 1024 * 1024 * 1024;
const QUICK_SHARE_MAX_PER_IP_SIZE = (Number.isFinite(quickSharePerIpGb) ? Math.min(20, Math.max(1, quickSharePerIpGb)) : 4) * 1024 * 1024 * 1024;
const QUICK_SHARE_DISABLED_ERROR = 'Tính năng truyền file nhanh hiện đang bị quản trị viên khóa tạm thời.';
const SESSION_COOKIE = 'terminal_session';
const STEP_UP_COOKIE = 'terminal_step_up';
const SESSION_TTL_MS = 12 * 60 * 60 * 1000;
const STEP_UP_TTL_MS = 5 * 60 * 1000;
const COMPROMISED_PASSWORD_SALT = 'ed74ba34ba1f20c6b1412f49bc818008';
const COMPROMISED_PASSWORD_HASH = 'b2a92f363ad27b41f5a5080674cd20c400940abbe6cfe2ab17eb6175375f735f';
const execFileAsync = promisify(execFile);
const DB_FILE = path.resolve(process.env.DATABASE_PATH || path.join(process.cwd(), 'terminal_database.sqlite'));
const LEGACY_DB_FILE = path.resolve(process.env.LEGACY_DATABASE_PATH || path.join(path.dirname(DB_FILE), 'terminal_database.json'));
const onlyOfficeDocumentServerUrl = (process.env.ONLYOFFICE_DOCUMENT_SERVER_URL || '').replace(/\/$/, '');
const onlyOfficePublicApiUrl = (process.env.ONLYOFFICE_PUBLIC_API_URL || '').replace(/\/$/, '');
const onlyOfficeJwtSecret = process.env.ONLYOFFICE_JWT_SECRET || '';
const onlyOffice = onlyOfficeDocumentServerUrl && onlyOfficePublicApiUrl && onlyOfficeJwtSecret.length >= 32
  ? { documentServerUrl: onlyOfficeDocumentServerUrl, publicApiUrl: onlyOfficePublicApiUrl, jwtSecret: onlyOfficeJwtSecret }
  : undefined;
let db: SqliteDatabase;
let imageInpaintBusy = false;
type ImageInpaintRuntimeStatus = {
  available: boolean;
  python: string | null;
  opencvVersion: string | null;
  numpyVersion: string | null;
  error?: string;
  checkedAt: number;
};
let cachedImageInpaintStatus: ImageInpaintRuntimeStatus | null = null;

async function detectImageInpaintRuntime(forceRefresh = false): Promise<ImageInpaintRuntimeStatus> {
  if (!forceRefresh && cachedImageInpaintStatus && Date.now() - cachedImageInpaintStatus.checkedAt < 60_000) {
    return cachedImageInpaintStatus;
  }
  const configured = (process.env.PYTHON_PATH || '').trim();
  const candidates = configured
    ? [configured]
    : process.platform === 'win32'
      ? ['python', 'python3']
      : ['python3', 'python'];
  let lastError = 'Chưa tìm thấy Python có cài opencv-python-headless và numpy trên máy chủ.';
  for (const candidate of candidates) {
    try {
      const { stdout } = await execFileAsync(
        candidate,
        ['-c', 'import json, cv2, numpy; print(json.dumps({"opencv": cv2.__version__, "numpy": numpy.__version__}))'],
        { timeout: 8000, maxBuffer: 65536 }
      );
      const parsed = JSON.parse(stdout.trim()) as { opencv?: string; numpy?: string };
      cachedImageInpaintStatus = {
        available: true,
        python: candidate,
        opencvVersion: typeof parsed.opencv === 'string' ? parsed.opencv : null,
        numpyVersion: typeof parsed.numpy === 'string' ? parsed.numpy : null,
        checkedAt: Date.now(),
      };
      return cachedImageInpaintStatus;
    } catch (err: any) {
      const stderrText = typeof err?.stderr === 'string' ? err.stderr.trim() : '';
      if (stderrText.includes('No module named')) {
        lastError = `Python (${candidate}) chưa cài thư viện OpenCV/NumPy (cài bằng: pip install opencv-python-headless numpy).`;
      } else if (err?.code === 'ENOENT') {
        lastError = `Không tìm thấy lệnh Python (${candidate}) trên máy chủ.`;
      } else if (stderrText) {
        lastError = stderrText.slice(0, 220);
      }
    }
  }
  cachedImageInpaintStatus = {
    available: false,
    python: null,
    opencvVersion: null,
    numpyVersion: null,
    error: lastError,
    checkedAt: Date.now(),
  };
  return cachedImageInpaintStatus;
}

// Helper: check session via persistent database
function hasSession(token: string): boolean {
  return db ? db.hasSession(token) : false;
}
function sessionRole(token: string): Role | null { const session = db?.getSession(token); return session ? db.getUserById(session.userId)?.role || null : null; }

function sessionToken(req: express.Request): string {
  return sessionCredential(req.headers.authorization, req.headers.cookie);
}

function authenticated(req: express.Request): boolean {
  return Boolean(authContext(req));
}

function authContext(req: express.Request): { token: string; session: StoredSession; user: StoredUser } | null {
  const token = sessionToken(req); const session = token ? db?.getSession(token) : undefined; const user = session ? db?.getUserById(session.userId) : undefined;
  return session && user?.enabled ? { token, session, user } : null;
}

const roleRank: Record<Role, number> = { viewer: 0, operator: 1, admin: 2, root: 3 };
function isRole(value: unknown): value is Role { return typeof value === 'string' && value in roleRank; }
function requireRole(req: express.Request, res: express.Response, minimum: Role) {
  const context = authContext(req);
  if (!context) { res.status(401).json({ success: false, error: 'Unauthorized' }); return null; }
  if (roleRank[context.user.role] < roleRank[minimum]) { res.status(403).json({ success: false, error: 'Bạn không có quyền thực hiện thao tác này' }); return null; }
  return context;
}

function requireCapability(req: express.Request, res: express.Response, capability: Capability) {
  const context = authContext(req);
  if (!context) { res.status(401).json({ success: false, error: 'Unauthorized' }); return null; }
  if (!hasCapability(context.user.role, capability)) { res.status(403).json({ success: false, error: 'Bạn không có quyền thực hiện thao tác này' }); return null; }
  return context;
}

function setSessionCookie(res: express.Response, token: string) {
  const secure = process.env.NODE_ENV === 'production' ? '; Secure' : '';
  res.setHeader('Set-Cookie', `${SESSION_COOKIE}=${encodeURIComponent(token)}; Path=/; HttpOnly; SameSite=None; Secure; Max-Age=${SESSION_TTL_MS / 1000}${secure}`);
}

function clearSessionCookie(res: express.Response) {
  const secure = process.env.NODE_ENV === 'production' ? '; Secure' : '';
  res.setHeader('Set-Cookie', `${SESSION_COOKIE}=; Path=/; HttpOnly; SameSite=None; Secure; Max-Age=0${secure}`);
}

const stepUpGrants = new StepUpGrants(STEP_UP_TTL_MS);
function setStepUpCookie(req: express.Request, res: express.Response): string {
  const grant = stepUpGrants.issue(sessionToken(req));
  res.setHeader('Set-Cookie', `${STEP_UP_COOKIE}=${encodeURIComponent(grant)}; Path=/api; HttpOnly; SameSite=None; Secure; Max-Age=${STEP_UP_TTL_MS / 1000}`);
  return grant;
}
function hasStepUp(req: express.Request): boolean {
  const grant = req.headers['x-step-up-token'];
  const selected = grant !== undefined ? (typeof grant === 'string' ? grant : '') : cookieValue(req.headers.cookie, STEP_UP_COOKIE);
  return stepUpGrants.valid(selected, sessionToken(req));
}

const previewTickets = new Map<string, { path: string; expiresAt: number; maxExpiresAt: number; remainingUses: number }>();
const socketTickets = new Map<string, { expiresAt: number; userId: string; sessionHash: string }>();
const loginChallenges = new Map<string, { expiresAt: number; ip: string; userAgent: string; userId: string }>();
const quickShareAttempts = new Map<string, { count: number; resetAt: number }>();
const quickShareDownloadAttempts = new Map<string, { count: number; resetAt: number }>();
type QuickShare = { code: string; name: string; size: number; offset: number; createdAt: string; expiresAt: number; ready: boolean; public?: boolean; uploadTokenHash: string; ipHash: string; checksum?: string };
function createTicket<T extends { expiresAt: number }>(store: Map<string, T>, value: T): string {
  const now = Date.now();
  for (const [key, entry] of store) if (entry.expiresAt <= now) store.delete(key);
  while (store.size >= 10_000) store.delete(store.keys().next().value!);
  const ticket = crypto.randomBytes(32).toString('base64url');
  store.set(ticket, value);
  return ticket;
}
function consumePreviewTicket(ticket: string, filePath: string): boolean {
  const entry = previewTickets.get(ticket);
  if (!entry || entry.expiresAt <= Date.now() || entry.path !== filePath) return false;
  entry.remainingUses--;
  entry.expiresAt = Math.min(entry.maxExpiresAt, Date.now() + 30 * 60_000);
  if (entry.remainingUses <= 0) previewTickets.delete(ticket);
  return true;
}
function consumeSocketTicket(ticket: string): { userId: string; sessionHash: string } | null {
  const entry = socketTickets.get(ticket);
  socketTickets.delete(ticket);
  return entry && entry.expiresAt > Date.now() ? { userId: entry.userId, sessionHash: entry.sessionHash } : null;
}

function quickShareCode(value: unknown): value is string { return typeof value === 'string' && /^\d{4}$/.test(value); }
function quickSharePaths(code: string) {
  if (!quickShareCode(code)) throw Object.assign(new Error('Mã truyền file không hợp lệ'), { status: 400 });
  return { data: path.join(QUICK_SHARE_DIR, `${code}.data`), metadata: path.join(QUICK_SHARE_DIR, `${code}.json`) };
}
async function readQuickShare(code: string): Promise<{ share: QuickShare; data: string; metadata: string }> {
  const paths = quickSharePaths(code);
  const share = JSON.parse(await fs.promises.readFile(paths.metadata, 'utf8')) as QuickShare;
  if (share.code !== code || !Number.isSafeInteger(share.size) || share.size < 1 || share.expiresAt <= Date.now()) {
    await fs.promises.rm(paths.data, { force: true }); await fs.promises.rm(paths.metadata, { force: true });
    throw Object.assign(new Error('Mã đã hết hạn hoặc không tồn tại'), { status: 404 });
  }
  return { share, ...paths };
}
function quickShareToken(req: express.Request) { return typeof req.headers['x-quick-share-token'] === 'string' ? req.headers['x-quick-share-token'] : ''; }
function ownsQuickShare(req: express.Request, share: QuickShare) {
  const token = quickShareToken(req); const hash = crypto.createHash('sha256').update(token).digest('hex');
  return Boolean(token) && hash.length === share.uploadTokenHash.length && crypto.timingSafeEqual(Buffer.from(hash), Buffer.from(share.uploadTokenHash));
}
async function quickShareUsage() {
  const entries = await fs.promises.readdir(QUICK_SHARE_DIR).catch(() => []);
  const usage = { total: 0, count: 0, byIp: new Map<string, number>() };
  await Promise.all(entries.filter(name => name.endsWith('.json')).map(async name => {
    try {
      const share = JSON.parse(await fs.promises.readFile(path.join(QUICK_SHARE_DIR, name), 'utf8')) as QuickShare;
      if (share.expiresAt > Date.now() && Number.isSafeInteger(share.size) && share.size > 0 && typeof share.ipHash === 'string') {
        usage.count += 1;
        usage.total += share.size;
        usage.byIp.set(share.ipHash, (usage.byIp.get(share.ipHash) || 0) + share.size);
      }
    } catch { /* Pruning handles malformed temporary metadata. */ }
  }));
  return usage;
}
function sha256File(filePath: string) {
  return new Promise<string>((resolve, reject) => {
    const hash = crypto.createHash('sha256');
    fs.createReadStream(filePath).on('data', chunk => hash.update(chunk)).on('end', () => resolve(hash.digest('hex'))).on('error', reject);
  });
}
function allowQuickShareUpload(ip: string) {
  const now = Date.now(); const current = quickShareAttempts.get(ip);
  if (!current || current.resetAt <= now) { quickShareAttempts.set(ip, { count: 1, resetAt: now + 15 * 60_000 }); return true; }
  if (current.count >= 10) return false;
  current.count++; return true;
}
function allowQuickShareDownload(ip: string) {
  const now = Date.now(); const current = quickShareDownloadAttempts.get(ip);
  if (!current || current.resetAt <= now) { quickShareDownloadAttempts.set(ip, { count: 1, resetAt: now + 15 * 60_000 }); return true; }
  if (current.count >= 10) return false;
  current.count++; return true;
}

async function verifyPassword(password: string, user?: StoredUser): Promise<boolean> {
  if (user?.passwordHash) {
    if (user.passwordHash.startsWith('$argon2')) return argon2.verify(user.passwordHash, password);
    if (!user.legacySalt) return false;
    const legacyHash = hashPassword(password, user.legacySalt); const valid = legacyHash.length === user.passwordHash.length && crypto.timingSafeEqual(Buffer.from(legacyHash), Buffer.from(user.passwordHash));
    if (valid) { user.passwordHash = await argon2.hash(password, { type: argon2.argon2id }); delete user.legacySalt; db.saveUser(user); }
    return valid;
  }
  const hashRow = await db.get('SELECT value FROM settings WHERE key = ?', 'password_hash');
  if (!hashRow) return false;
  if (hashRow.value.startsWith('$argon2')) return argon2.verify(hashRow.value, password);
  const saltRow = await db.get('SELECT value FROM settings WHERE key = ?', 'password_salt');
  if (!saltRow) return false;
  const legacyHash = hashPassword(password, saltRow.value);
  const valid = legacyHash.length === hashRow.value.length && crypto.timingSafeEqual(Buffer.from(legacyHash), Buffer.from(hashRow.value));
  if (valid) await db.run('UPDATE settings SET value = ? WHERE key = ?', await argon2.hash(password, { type: argon2.argon2id }), 'password_hash');
  return valid;
}

function encryptionKey(): Buffer | null {
  const value = process.env.AUTH_ENCRYPTION_KEY;
  return value && value.length >= 32 ? crypto.createHash('sha256').update(value).digest() : null;
}

function encryptSecret(secret: string): string {
  const key = encryptionKey();
  if (!key) throw Object.assign(new Error('AUTH_ENCRYPTION_KEY must contain at least 32 characters'), { status: 503 });
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', key, iv);
  const encrypted = Buffer.concat([cipher.update(secret, 'utf8'), cipher.final()]);
  return [iv, cipher.getAuthTag(), encrypted].map(value => value.toString('base64url')).join('.');
}

function decryptSecret(payload: string): string {
  const key = encryptionKey();
  if (!key) throw Object.assign(new Error('AUTH_ENCRYPTION_KEY is missing'), { status: 503 });
  const [iv, tag, encrypted] = payload.split('.').map(value => Buffer.from(value, 'base64url'));
  const decipher = crypto.createDecipheriv('aes-256-gcm', key, iv);
  decipher.setAuthTag(tag);
  return Buffer.concat([decipher.update(encrypted), decipher.final()]).toString('utf8');
}

function requestInfo(req: express.Request) {
  return {
    ip: req.ip || req.socket.remoteAddress || 'unknown',
    userAgent: String(req.headers['user-agent'] || 'unknown')
  };
}

function audit(entry: { category: string; action: string; event: string; level?: AuditLevel; result?: AuditResult; ip: string; sessionId?: string; metadata?: Record<string, unknown> }) {
  db.addAudit({ level: 'info', result: 'success', ...entry });
}

function auditRequest(req: express.Request, entry: Omit<Parameters<typeof audit>[0], 'ip' | 'sessionId'>) {
  const token = sessionToken(req);
  const context = authContext(req);
  audit({ ...entry, ip: requestInfo(req).ip, sessionId: token ? crypto.createHash('sha256').update(token).digest('hex').slice(0, 16) : undefined, metadata: { username: context?.user.username, ...(entry.metadata || {}) } });
}

function redactCommand(command: string): string {
  return command.slice(0, 2000)
    .replace(/((?:password|passwd|token|secret|api[_-]?key)\s*[=:]\s*)([^\s]+)/gi, '$1[REDACTED]')
    .replace(/(authorization:\s*bearer\s+)[^\s]+/gi, '$1[REDACTED]');
}

async function runSystemCommand(file: string, args: string[], timeout = 15_000) {
  if (process.platform === 'win32') throw Object.assign(new Error('Tính năng này chỉ hỗ trợ Linux'), { status: 501 });
  try { return await execFileAsync(file, args, { timeout, maxBuffer: 2 * 1024 * 1024, encoding: 'utf8' }); }
  catch (error: any) { throw Object.assign(new Error(String(error.stderr || error.message).trim()), { status: error.code === 'ENOENT' ? 501 : 422 }); }
}

function validUnitName(value: unknown): value is string { return typeof value === 'string' && /^[A-Za-z0-9@_.:-]{1,255}$/.test(value); }

function createSession(req: express.Request, res: express.Response, userId: string) {
  const token = crypto.randomBytes(32).toString('hex');
  const { ip, userAgent } = requestInfo(req);
  db.addSession(token, userId, ip, userAgent);
  setSessionCookie(res, token);
  return token;
}

function recoveryHash(code: string): string {
  return crypto.createHash('sha256').update(code.replace(/\s|-/g, '').toUpperCase()).digest('hex');
}

function generateRecoveryCodes(): string[] {
  return Array.from({ length: 10 }, () => `${crypto.randomBytes(3).toString('hex').toUpperCase()}-${crypto.randomBytes(3).toString('hex').toUpperCase()}`);
}

async function verifySecondFactor(code: string, user: StoredUser): Promise<boolean> {
  if (!user.totpSecret || typeof code !== 'string') return false;
  const normalized = code.replace(/\s/g, '');
  if (/^\d{6}$/.test(normalized) && authenticator.check(normalized, decryptSecret(user.totpSecret))) return true;
  const hashes = user.recoveryCodes || [];
  const hash = recoveryHash(normalized);
  if (!hashes.includes(hash)) return false;
  user.recoveryCodes = hashes.filter(item => item !== hash); db.saveUser(user);
  return true;
}

// Simple rate limiter for auth endpoint: max 10 attempts per IP per 15 minutes
const authAttempts = new Map<string, { count: number; resetAt: number }>();
function checkRateLimit(ip: string): boolean {
  const now = Date.now();
  const WINDOW_MS = 15 * 60 * 1000; // 15 minutes
  const MAX_ATTEMPTS = 10;
  if (authAttempts.size >= 10_000) for (const [key, value] of authAttempts) if (value.resetAt <= now) authAttempts.delete(key);
  while (authAttempts.size >= 20_000) authAttempts.delete(authAttempts.keys().next().value!);
  const entry = authAttempts.get(ip);
  if (!entry || now > entry.resetAt) {
    authAttempts.set(ip, { count: 1, resetAt: now + WINDOW_MS });
    return true;
  }
  if (entry.count >= MAX_ATTEMPTS) return false;
  entry.count++;
  return true;
}
function resetRateLimit(ip: string) {
  authAttempts.delete(ip);
}

function hashPassword(password: string, salt: string): string {
  return crypto.createHmac('sha256', salt).update(password).digest('hex');
}

async function initializeDatabase() {
  db = new SqliteDatabase(DB_FILE, LEGACY_DB_FILE, SESSION_TTL_MS, process.env.AUDIT_HMAC_KEY);

  // New installations must receive an explicit password; there is no shared fallback credential.
  const dbPasswordHash = await db.get('SELECT value FROM settings WHERE key = ?', 'password_hash');
  const dbPasswordSalt = await db.get('SELECT value FROM settings WHERE key = ?', 'password_salt');
  const compromisedCredential = dbPasswordHash?.value === COMPROMISED_PASSWORD_HASH && dbPasswordSalt?.value === COMPROMISED_PASSWORD_SALT;
  const compromisedUsers = db.getUsers().filter((user: StoredUser) => user.passwordHash === COMPROMISED_PASSWORD_HASH && user.legacySalt === COMPROMISED_PASSWORD_SALT);
  let replacementHash: string | undefined;
  if (!dbPasswordHash || compromisedCredential) {
    const initialPassword = process.env.TERMINAL_PASSWORD;
    if (!initialPassword || initialPassword.length < 12 || initialPassword.toLowerCase() === 'admin') {
      throw new Error(`${compromisedCredential ? 'The committed admin credential is compromised' : 'No password is configured'}. Set TERMINAL_PASSWORD to a new password of at least 12 characters.`);
    }
    replacementHash = await argon2.hash(initialPassword, { type: argon2.argon2id });
    await db.run('INSERT INTO settings (key, value) VALUES (?, ?)', 'password_hash', replacementHash);
    db.deleteSetting('password_salt');
    console.log(`[DB] ${compromisedCredential ? 'Replaced compromised credentials' : 'Initialized credentials'} from TERMINAL_PASSWORD.`);
  }

  if (compromisedUsers.length) {
    const initialPassword = process.env.TERMINAL_PASSWORD;
    if (!initialPassword || initialPassword.length < 12 || initialPassword.toLowerCase() === 'admin') {
      throw new Error('A user still has the committed admin credential. Set TERMINAL_PASSWORD to a new password of at least 12 characters.');
    }
    replacementHash ||= await argon2.hash(initialPassword, { type: argon2.argon2id });
    for (const user of compromisedUsers) {
      user.passwordHash = replacementHash;
      delete user.legacySalt;
      db.saveUser(user);
      db.clearUserSessions(user.id);
    }
    console.log(`[DB] Replaced compromised credentials for ${compromisedUsers.length} user(s) and revoked their sessions.`);
  }

  if (!db.getUsers().length) {
    const passwordRow = await db.get('SELECT value FROM settings WHERE key = ?', 'password_hash');
    const legacySalt = await db.get('SELECT value FROM settings WHERE key = ?', 'password_salt');
    const passwordHash = passwordRow?.value;
    if (!passwordHash) throw new Error('Cannot create root user without a password hash');
    const totpRow = await db.get('SELECT value FROM settings WHERE key = ?', 'totp_secret');
    const recoveryRow = await db.get('SELECT value FROM settings WHERE key = ?', 'recovery_codes');
    db.saveUser({ id: 'root', username: 'root', passwordHash, legacySalt: passwordHash?.startsWith('$argon2') ? undefined : legacySalt?.value, role: 'root', enabled: true, createdAt: Date.now(), totpSecret: totpRow?.value, recoveryCodes: recoveryRow ? JSON.parse(recoveryRow.value) : undefined });
    console.log('[DB] Migrated existing credentials to root user.');
  }

  // Set default terminal settings if not present
  const dbFontSize = await db.get('SELECT value FROM terminal_settings WHERE key = ?', 'font_size');
  if (!dbFontSize) {
    await db.run('INSERT INTO terminal_settings (key, value) VALUES (?, ?)', 'font_size', '14');
    await db.run('INSERT INTO terminal_settings (key, value) VALUES (?, ?)', 'theme', 'dark-classic');
  }

  console.log('[DB] Database tables verified & connected successfully.');
}

async function startServer() {
  await nextApp?.prepare();
  const expressApp = express();
  const runtimeConfig = validateRuntimeConfig({ frontendOrigin: process.env.FRONTEND_ORIGIN, encryptionKey: process.env.AUTH_ENCRYPTION_KEY, terminalPassword: process.env.TERMINAL_PASSWORD, production: !dev, backendOnly });
  const trustProxy = process.env.TRUST_PROXY?.trim();
  if (trustProxy) expressApp.set('trust proxy', /^\d+$/.test(trustProxy) ? Number(trustProxy) : trustProxy);
  const httpServer = createServer(expressApp);
  const requestMetrics = new RequestMetricsCollector();
  const fileDeletionMetrics = { total: 0, failed: 0, totalDurationMs: 0, queueDepth: 0, orphans: 0 };
  const authKeyLength = process.env.AUTH_ENCRYPTION_KEY?.length || 0;
  console.log(`[SECURITY] AUTH_ENCRYPTION_KEY: ${authKeyLength >= 32 ? 'configured' : authKeyLength ? `invalid (${authKeyLength} characters)` : 'missing'}`);
  
  // Set up socket.io server
  const allowedOriginsList = runtimeConfig.frontendOrigin ? runtimeConfig.frontendOrigin.split(',').map(s => s.trim()).filter(Boolean) : [];
  const io = new Server(httpServer, {
    cors: {
      origin: allowedOriginsList.length > 0 ? (allowedOriginsList.length === 1 ? allowedOriginsList[0] : allowedOriginsList) : false,
      credentials: true,
      methods: ['GET', 'POST', 'PATCH', 'DELETE']
    }
  });

  expressApp.disable('x-powered-by');
  expressApp.use((req, res, nextMiddleware) => {
    const requestId = crypto.randomUUID();
    const startedAt = process.hrtime.bigint();
    const completeRequest = req.path.startsWith('/api/') ? requestMetrics.start() : null;
    res.setHeader('X-Request-ID', requestId);
    res.locals.requestId = requestId;
    res.once('finish', () => completeRequest?.({
      method: req.method,
      path: req.path,
      statusCode: res.statusCode,
      durationMs: Number(process.hrtime.bigint() - startedAt) / 1_000_000
    }));
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('X-Frame-Options', 'DENY');
    res.setHeader('Referrer-Policy', 'no-referrer');
    res.setHeader('Permissions-Policy', 'camera=(self), microphone=(), geolocation=()');
    res.setHeader('Cross-Origin-Resource-Policy', 'same-site');
    res.setHeader('Content-Security-Policy', `default-src 'self'; base-uri 'self'; object-src 'none'; frame-ancestors 'none'; frame-src 'self' https:; form-action 'self'; script-src 'self' 'unsafe-inline' https://static.cloudflareinsights.com https://*.luugame.fun${dev ? " 'unsafe-eval'" : ''}; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob: https:; media-src 'self' blob: https:; font-src 'self' data:; connect-src 'self' https: wss: https://cloudflareinsights.com; worker-src 'self' blob:; manifest-src 'self'`);
    if (!dev) res.setHeader('Strict-Transport-Security', 'max-age=31536000');
    nextMiddleware();
  });
  expressApp.use((req, res, nextMiddleware) => req.path === '/api/image-inpaint' ? nextMiddleware() : express.json({ limit: '2mb' })(req, res, nextMiddleware));

  if (backendOnly) {
    const allowedOrigin = runtimeConfig.frontendOrigin!;
    expressApp.use(createCorsMiddleware(allowedOrigin));
  }

  expressApp.use('/api', (_req, res, nextMiddleware) => { res.setHeader('Cache-Control', 'no-store'); nextMiddleware(); });
  expressApp.use('/api/image-inpaint', (req, res, nextMiddleware) => {
    if (!authenticated(req)) return res.status(401).json({ error: 'Unauthorized' });
    nextMiddleware();
  }, express.json({ limit: '16mb' }));

  expressApp.get('/healthz', (_req, res) => res.json({ status: 'ok' }));

  expressApp.get('/api/image-inpaint/status', async (req, res) => {
    if (!authenticated(req)) return res.status(401).json({ error: 'Unauthorized' });
    const status = await detectImageInpaintRuntime(req.query.refresh === '1');
    return res.json({
      available: status.available,
      python: status.python,
      opencvVersion: status.opencvVersion,
      numpyVersion: status.numpyVersion,
      ...(status.error ? { error: status.error } : {}),
    });
  });

  expressApp.post('/api/image-inpaint', async (req, res) => {
    if (!authenticated(req)) return res.status(401).json({ error: 'Unauthorized' });
    const { image, mask, method = 'telea', radius = 5, dilate = 2 } = req.body || {};
    if (
      typeof image !== 'string' ||
      typeof mask !== 'string' ||
      image.length === 0 ||
      mask.length === 0 ||
      image.length > 12_000_000 ||
      mask.length > 3_000_000 ||
      !/^[A-Za-z0-9+/=]+$/.test(image) ||
      !/^[A-Za-z0-9+/=]+$/.test(mask)
    ) {
      return res.status(400).json({ error: 'Ảnh hoặc vùng chọn không hợp lệ hoặc vượt giới hạn kích thước.' });
    }
    if (method !== 'telea' && method !== 'ns') {
      return res.status(400).json({ error: 'Thuật toán xử lý không hợp lệ (chỉ hỗ trợ telea hoặc ns).' });
    }
    const parsedRadius = Number(radius);
    const parsedDilate = Number(dilate);
    if (!Number.isInteger(parsedRadius) || parsedRadius < 1 || parsedRadius > 30) {
      return res.status(400).json({ error: 'Bán kính nội suy phải từ 1 đến 30.' });
    }
    if (!Number.isInteger(parsedDilate) || parsedDilate < 0 || parsedDilate > 12) {
      return res.status(400).json({ error: 'Độ mở rộng viền phải từ 0 đến 12.' });
    }
    const runtime = await detectImageInpaintRuntime();
    if (!runtime.available || !runtime.python) {
      return res.status(503).json({ error: runtime.error || 'OpenCV chưa sẵn sàng trên máy chủ.' });
    }
    if (imageInpaintBusy) return res.status(429).json({ error: 'Công cụ đang xử lý ảnh khác, vui lòng thử lại.' });
    imageInpaintBusy = true;
    try {
      const child = execFile(
        runtime.python,
        [path.join(process.cwd(), 'lib/image-inpaint.py')],
        { timeout: 30000, maxBuffer: 32_000_000 },
        (error, stdout, stderr) => {
          imageInpaintBusy = false;
          if (error) {
            let detail = 'Không thể xử lý ảnh. Kiểm tra vùng chọn hoặc định dạng ảnh.';
            if (typeof stderr === 'string' && stderr.trim()) {
              try {
                const parsedErr = JSON.parse(stderr.trim()) as { error?: string };
                if (parsedErr.error) detail = parsedErr.error;
              } catch {
                if ((error as NodeJS.ErrnoException & { killed?: boolean }).killed) {
                  detail = 'Quá thời gian xử lý ảnh (30 giây). Hãy thu nhỏ ảnh hoặc vùng chọn.';
                }
              }
            }
            return res.status(422).json({ error: detail });
          }
          try {
            return res.json(JSON.parse(stdout));
          } catch {
            return res.status(500).json({ error: 'Không thể đọc kết quả xử lý.' });
          }
        }
      );
      child.stdin?.on('error', () => {});
      child.stdin?.end(JSON.stringify({ image, mask, method, radius: parsedRadius, dilate: parsedDilate }));
    } catch {
      imageInpaintBusy = false;
      return res.status(500).json({ error: 'Không thể khởi động công cụ ảnh.' });
    }
  });

  // Wait for database initialization
  try {
    await initializeDatabase();
  } catch (err) {
    console.error('[DB ERROR] Failed to initialize database:', err);
    throw err;
  }

  const quickShareDirectory = await db.get('SELECT value FROM settings WHERE key = ?', 'quick_share_dir');
  if (quickShareDirectory?.value) QUICK_SHARE_DIR = path.resolve(quickShareDirectory.value);
  const quickShareEnabledRow = await db.get('SELECT value FROM settings WHERE key = ?', 'quick_share_enabled');
  let quickShareEnabled = quickShareEnabledRow
    ? quickShareEnabledRow.value === 'true'
    : process.env.QUICK_SHARE_ENABLED?.trim().toLowerCase() !== 'false';
  const festiveMusicRow = await db.get('SELECT value FROM settings WHERE key = ?', 'festive_music_config');
  let festiveMusicConfig: FestiveMusicConfig = (() => {
    if (!festiveMusicRow?.value) return { theme: 'christmas', autoPlay: true, activeAlbumId: null, albums: [] };
    try {
      return normalizeFestiveMusicConfig(JSON.parse(festiveMusicRow.value));
    } catch {
      return { theme: 'christmas', autoPlay: true, activeAlbumId: null, albums: [] };
    }
  })();

  const pruneQuickShares = async () => {
    const entries = await fs.promises.readdir(QUICK_SHARE_DIR).catch(() => []);
    await Promise.all(entries.filter(name => name.endsWith('.json')).map(async name => {
      try {
        const metadataPath = path.join(QUICK_SHARE_DIR, name);
        const share = JSON.parse(await fs.promises.readFile(metadataPath, 'utf8')) as QuickShare;
        if (share.expiresAt <= Date.now()) {
          const code = name.slice(0, -5);
          if (quickShareCode(code)) { const paths = quickSharePaths(code); await fs.promises.rm(paths.data, { force: true }); await fs.promises.rm(paths.metadata, { force: true }); }
        }
      } catch { /* Ignore malformed or concurrently removed temporary entries. */ }
    }));
  };
  void pruneQuickShares();
  const quickSharePruneTimer = setInterval(() => void pruneQuickShares(), 60_000);
  quickSharePruneTimer.unref();

  const numberConfig = (name: string, fallback: number) => {
    const raw = process.env[name]?.trim();
    if (!raw) return fallback;
    const value = Number(raw);
    if (!Number.isInteger(value) || value < 0) throw new Error(`${name} must be a non-negative integer`);
    return value;
  };
  const auditRetentionDays = numberConfig('AUDIT_RETENTION_DAYS', 90);
  const auditMaxEntries = numberConfig('AUDIT_MAX_ENTRIES', 100_000);
  const pruneAudit = () => {
    try {
      const result = db.pruneAudit({ retentionDays: auditRetentionDays, maxEntries: auditMaxEntries });
      if (result.pruned) console.log(`[AUDIT] Pruned ${result.pruned} entries; ${result.retained} retained.`);
    } catch (error) { console.error('[AUDIT] Retention prune skipped:', error); }
  };
  pruneAudit();
  const auditPruneTimer = setInterval(pruneAudit, 6 * 60 * 60 * 1000);
  auditPruneTimer.unref();
  const pruneVaultTrash = () => {
    const removed = db.pruneVaultTrash(new Date(Date.now() - 30 * 86_400_000).toISOString());
    db.pruneVaultShares();
    if (removed) console.log(`[VAULT] Permanently removed ${removed} expired trash items.`);
  };
  pruneVaultTrash();
  const vaultTrashTimer = setInterval(pruneVaultTrash, 6 * 60 * 60 * 1000);
  vaultTrashTimer.unref();
  const scheduledDatabases = (process.env.SQLITE_SCHEDULED_DATABASES || '').split(',').map(value => value.trim()).filter(Boolean);
  const jobManager = await JobManager.create({
    dataDir: JOB_DATA_DIR,
    sqliteRoot: SQLITE_MANAGER_ROOT,
    sqliteBrowserRoot: SQLITE_BROWSER_ROOT,
    sqliteBackupDir: SQLITE_BACKUP_DIR,
    historyLimit: numberConfig('JOB_HISTORY_LIMIT', 200),
    backupRetentionCount: numberConfig('SQLITE_BACKUP_RETENTION_COUNT', 10),
    alertWebhookUrl: process.env.ALERT_WEBHOOK_URL,
    alertWebhookHosts: (process.env.ALERT_WEBHOOK_HOSTS || '').split(',').map(value => value.trim()).filter(Boolean),
    production: !dev
  });
  jobManager.startSchedule(numberConfig('SQLITE_BACKUP_SCHEDULE_MINUTES', 0), scheduledDatabases);
  const terminalRegistry = new TerminalSessionRegistry({
    maxSessionsPerUser: numberConfig('TERMINAL_MAX_SESSIONS_PER_USER', 3),
    idleTimeoutMs: numberConfig('TERMINAL_IDLE_TIMEOUT_MINUTES', 30) * 60_000,
    maxLifetimeMs: numberConfig('TERMINAL_MAX_LIFETIME_MINUTES', 480) * 60_000
  });

  expressApp.get('/readyz', (_req, res) => db?.ping() ? res.json({ status: 'ready' }) : res.status(503).json({ status: 'unavailable' }));

  // --- API Routes ---

  let overviewCache: { expiresAt: number; host: Awaited<ReturnType<typeof collectHostMetrics>>; system: Awaited<ReturnType<typeof collectSystemSummary>>; databases: Awaited<ReturnType<typeof collectSqliteHealth>> } | null = null;
  async function collectOverviewInfrastructure() {
    if (overviewCache && overviewCache.expiresAt > Date.now()) return overviewCache;
    const [host, system, databases] = await Promise.all([
      collectHostMetrics(),
      collectSystemSummary(),
      collectSqliteHealth(SQLITE_MANAGER_ROOT, DB_FILE)
    ]);
    overviewCache = { expiresAt: Date.now() + 15_000, host, system, databases };
    return overviewCache;
  }

  expressApp.get('/api/observability', async (req, res) => {
    if (!requireCapability(req, res, 'overview:read')) return;
    try {
      const { host } = await collectOverviewInfrastructure();
      return res.json({
        success: true,
        generatedAt: new Date().toISOString(),
        application: { uptimeSeconds: Math.floor(process.uptime()), startedAt: new Date(Date.now() - process.uptime() * 1000).toISOString() },
        host,
        api: requestMetrics.snapshot(),
        terminalConnections: io.sockets.sockets.size
      });
    } catch (error: any) { return res.status(500).json({ success: false, error: error.message }); }
  });

  expressApp.get('/api/overview', async (req, res) => {
    if (!requireCapability(req, res, 'overview:read')) return;
    try {
      const [{ host, system, databases }, critical, warning, recent] = await Promise.all([
        collectOverviewInfrastructure(),
        Promise.resolve(db.queryAudit({ level: 'critical', offset: 0, limit: 1 }).total),
        Promise.resolve(db.queryAudit({ level: 'warning', offset: 0, limit: 1 }).total),
        Promise.resolve(db.queryAudit({ offset: 0, limit: 8 }).items)
      ]);
      return res.json({
        success: true,
        generatedAt: new Date().toISOString(),
        application: { uptimeSeconds: Math.floor(process.uptime()), startedAt: new Date(Date.now() - process.uptime() * 1000).toISOString() },
        host,
        system,
        audit: {
          critical,
          warning,
          recent: recent.map(({ id, category, action, event, level, result, timestamp }) => ({ id, category, action, event, level, result, timestamp }))
        },
        sessions: { active: db.getSessions().length },
        databases,
        api: requestMetrics.snapshot(),
        terminalConnections: io.sockets.sockets.size
      });
    } catch (error: any) { return res.status(500).json({ success: false, error: error.message }); }
  });

  // Auth check & login endpoint
  expressApp.post('/api/auth', async (req, res) => {
    try {
      const { username, password } = req.body;
      const clientIp = requestInfo(req).ip;

      if (!checkRateLimit(clientIp)) {
        audit({ category: 'auth', action: 'rate_limit', event: 'Auth blocked: Rate limit exceeded', level: 'critical', result: 'failure', ip: clientIp });
        return res.status(429).json({ success: false, error: 'Quá nhiều lần thử. Vui lòng đợi 15 phút.' });
      }

      if (!username || !password) {
        audit({ category: 'auth', action: 'login', event: 'Auth attempt failed: Missing password input', level: 'warning', result: 'failure', ip: clientIp });
        return res.status(400).json({ success: false, error: 'Password is required' });
      }

      const user = db.getUserByName(String(username));
      if (user?.enabled && await verifyPassword(password, user)) {
        resetRateLimit(clientIp);
        if (user.totpSecret) {
          const challenge = createTicket(loginChallenges, { expiresAt: Date.now() + 5 * 60_000, userId: user.id, ...requestInfo(req) });
          return res.json({ success: true, requiresTwoFactor: true, challenge });
        }
        const token = createSession(req, res, user.id);
        audit({ category: 'auth', action: 'login', event: 'Login successful - Session started', ip: clientIp, metadata: { username: user.username } });
        return res.json({ success: true, token, user: { username: user.username, role: user.role } });
      } else {
        audit({ category: 'auth', action: 'login', event: 'Login failed: Incorrect password attempt', level: 'warning', result: 'failure', ip: clientIp });
        return res.status(401).json({ success: false, error: 'Incorrect password!' });
      }
    } catch (error: any) {
      console.error('[API AUTH ERROR]', error);
      return res.status(500).json({ success: false, error: error.message });
    }
  });

  expressApp.post('/api/auth/2fa', async (req, res) => {
    const { challenge, code } = req.body || {};
    const entry = typeof challenge === 'string' ? loginChallenges.get(challenge) : undefined;
    if (!entry || entry.expiresAt <= Date.now() || entry.ip !== requestInfo(req).ip) return res.status(401).json({ success: false, error: 'Yêu cầu xác thực đã hết hạn' });
    if (!checkRateLimit(`2fa:${entry.ip}`)) return res.status(429).json({ success: false, error: 'Quá nhiều lần thử. Vui lòng đợi 15 phút.' });
    try {
      const user = db.getUserById(entry.userId);
      if (!user?.enabled || !await verifySecondFactor(code, user)) return res.status(401).json({ success: false, error: 'Mã xác thực không hợp lệ' });
      loginChallenges.delete(challenge);
      resetRateLimit(`2fa:${entry.ip}`);
      const token = createSession(req, res, user.id);
      audit({ category: 'auth', action: 'two_factor_login', event: 'Two-factor login successful', ip: entry.ip });
      return res.json({ success: true, token, user: { username: user.username, role: user.role } });
    } catch (error: any) {
      return res.status(error.status || 500).json({ success: false, error: error.message });
    }
  });

  // Verify session token
  expressApp.post('/api/auth/verify', (req, res) => {
    const context = authContext(req);
    if (context) {
      return res.json({ success: true, user: { username: context.user.username, role: context.user.role } });
    }
    return res.status(401).json({ success: false, error: 'Invalid or expired session token' });
  });

  const PUBLIC_SHARE_PREVIEW_MIMES: Record<string, string> = {
    '.aac': 'audio/aac', '.avif': 'image/avif', '.bmp': 'image/bmp', '.flac': 'audio/flac',
    '.gif': 'image/gif', '.ico': 'image/x-icon', '.jpeg': 'image/jpeg', '.jpg': 'image/jpeg',
    '.m4a': 'audio/mp4', '.m4v': 'video/x-m4v', '.mov': 'video/quicktime', '.mp3': 'audio/mpeg',
    '.mp4': 'video/mp4', '.oga': 'audio/ogg', '.ogg': 'audio/ogg', '.ogv': 'video/ogg',
    '.opus': 'audio/ogg', '.pdf': 'application/pdf', '.png': 'image/png', '.wav': 'audio/wav',
    '.webm': 'video/webm', '.webp': 'image/webp', '.txt': 'text/plain; charset=utf-8',
    '.md': 'text/plain; charset=utf-8', '.json': 'text/plain; charset=utf-8',
    '.csv': 'text/plain; charset=utf-8', '.log': 'text/plain; charset=utf-8',
    '.yml': 'text/plain; charset=utf-8', '.yaml': 'text/plain; charset=utf-8'
  };

  // Public, short-lived transfer channel. It is deliberately isolated from File Manager.
  expressApp.use('/api/quick-share', (_req, res, nextMiddleware) => {
    if (!quickShareEnabled) {
      res.setHeader('Cache-Control', 'no-store');
      return res.status(403).json({
        success: false,
        code: 'QUICK_SHARE_DISABLED',
        enabled: false,
        error: QUICK_SHARE_DISABLED_ERROR
      });
    }
    nextMiddleware();
  });

  expressApp.get('/api/quick-share/public', async (_req, res) => {
    try {
      const entries = await fs.promises.readdir(QUICK_SHARE_DIR).catch(() => []);
      const files = await Promise.all(entries.filter(name => /^\d{4}\.json$/.test(name)).map(async name => {
        try {
          const { share, data } = await readQuickShare(name.slice(0, -5));
          if (!share.public || !share.ready || share.offset !== share.size) return null;
          const stat = await fs.promises.stat(data);
          if (stat.size !== share.size) return null;
          return { code: share.code, name: share.name, size: share.size, createdAt: share.createdAt, expiresAt: share.expiresAt, checksum: share.checksum };
        } catch { return null; }
      }));
      res.setHeader('Cache-Control', 'no-store');
      return res.json({ success: true, enabled: true, files: files.filter(file => file !== null).sort((a, b) => b.createdAt.localeCompare(a.createdAt)) });
    } catch (error: any) { return res.status(500).json({ success: false, error: error.message }); }
  });

  expressApp.get('/api/quick-share/public/:code/info', async (req, res) => {
    try {
      const { share, data } = await readQuickShare(req.params.code);
      if (!share.public || !share.ready || share.offset !== share.size || (await fs.promises.stat(data)).size !== share.size) return res.status(404).json({ success: false, error: 'File không tồn tại hoặc đã hết hạn' });
      const ext = path.extname(share.name).toLowerCase();
      res.setHeader('Cache-Control', 'no-store');
      return res.json({
        success: true,
        file: {
          code: share.code,
          name: share.name,
          size: share.size,
          createdAt: share.createdAt,
          expiresAt: share.expiresAt,
          checksum: share.checksum,
          previewMime: PUBLIC_SHARE_PREVIEW_MIMES[ext] || null
        }
      });
    } catch (error: any) { return res.status(error.status || (error.code === 'ENOENT' ? 404 : 500)).json({ success: false, error: error.message }); }
  });

  expressApp.get('/api/quick-share/public/:code', async (req, res) => {
    try {
      const { share, data } = await readQuickShare(req.params.code);
      if (!share.public || !share.ready || share.offset !== share.size || (await fs.promises.stat(data)).size !== share.size) return res.status(404).json({ success: false, error: 'File không tồn tại hoặc chưa sẵn sàng' });
      const ext = path.extname(share.name).toLowerCase();
      const previewMime = req.query.inline === '1' ? PUBLIC_SHARE_PREVIEW_MIMES[ext] : undefined;
      res.setHeader('Cache-Control', 'no-store');
      res.setHeader('Accept-Ranges', 'bytes');
      res.setHeader('Content-Type', previewMime || 'application/octet-stream');
      res.setHeader('Content-Disposition', `${previewMime ? 'inline' : 'attachment'}; filename*=UTF-8''${encodeURIComponent(share.name)}`);
      const range = req.headers.range;
      if (previewMime && range) {
        const match = /^bytes=(\d*)-(\d*)$/.exec(range);
        if (!match) { res.setHeader('Content-Range', `bytes */${share.size}`); return res.sendStatus(416); }
        const start = match[1] ? Number(match[1]) : Math.max(0, share.size - Number(match[2]));
        const end = match[2] && match[1] ? Number(match[2]) : share.size - 1;
        if (!Number.isSafeInteger(start) || !Number.isSafeInteger(end) || start < 0 || start > end || start >= share.size) {
          res.setHeader('Content-Range', `bytes */${share.size}`); return res.sendStatus(416);
        }
        const boundedEnd = Math.min(end, share.size - 1);
        res.status(206);
        res.setHeader('Content-Range', `bytes ${start}-${boundedEnd}/${share.size}`);
        res.setHeader('Content-Length', boundedEnd - start + 1);
        return fs.createReadStream(data, { start, end: boundedEnd }).on('error', error => res.destroy(error)).pipe(res);
      }
      res.setHeader('Content-Length', share.size);
      return fs.createReadStream(data).on('error', error => res.destroy(error)).pipe(res);
    } catch (error: any) { return res.status(error.status || (error.code === 'ENOENT' ? 404 : 500)).json({ success: false, error: error.message }); }
  });

  expressApp.delete('/api/quick-share/public/:code', async (req, res) => {
    try {
      const { share, data, metadata } = await readQuickShare(req.params.code);
      if (!share.public) return res.status(404).json({ success: false, error: 'File không tồn tại' });
      if (!ownsQuickShare(req, share)) return res.status(403).json({ success: false, error: 'Bạn không có quyền gỡ file này' });
      await fs.promises.rm(data, { force: true });
      await fs.promises.rm(metadata, { force: true });
      audit({ category: 'quick_share', action: 'delete', event: 'Public quick-share file removed by uploader', ip: requestInfo(req).ip, metadata: { size: share.size } });
      res.setHeader('Cache-Control', 'no-store');
      return res.json({ success: true });
    } catch (error: any) { return res.status(error.status || (error.code === 'ENOENT' ? 404 : 500)).json({ success: false, error: error.message }); }
  });

  expressApp.post('/api/quick-share', async (req, res) => {
    try {
      if (!allowQuickShareUpload(requestInfo(req).ip)) return res.status(429).json({ success: false, error: 'Đã đạt giới hạn 10 file trong 15 phút. Vui lòng thử lại sau.' });
      const name = typeof req.body?.name === 'string' ? req.body.name : '';
      const size = Number(req.body?.size);
      if (!name || name.length > 255 || /[\\/\0]/.test(name)) return res.status(400).json({ success: false, error: 'Tên file không hợp lệ' });
      if (!Number.isSafeInteger(size) || size < 1 || size > QUICK_SHARE_MAX_SIZE) return res.status(400).json({ success: false, error: `File phải có dung lượng từ 1 byte đến ${QUICK_SHARE_MAX_SIZE / 1024 / 1024}MB` });
      await fs.promises.mkdir(QUICK_SHARE_DIR, { recursive: true });
      const ipHash = crypto.createHash('sha256').update(requestInfo(req).ip).digest('hex');
      const usage = await quickShareUsage();
      if (usage.total + size > QUICK_SHARE_MAX_TOTAL_SIZE) return res.status(507).json({ success: false, error: 'Kho truyền file đang đầy. Vui lòng thử lại sau.' });
      if ((usage.byIp.get(ipHash) || 0) + size > QUICK_SHARE_MAX_PER_IP_SIZE) return res.status(429).json({ success: false, error: 'Đã đạt hạn mức dung lượng truyền file của IP này.' });
      let code = '';
      for (let attempt = 0; attempt < 5; attempt++) {
        code = crypto.randomInt(10_000).toString().padStart(4, '0');
        try { await fs.promises.access(quickSharePaths(code).metadata); } catch { break; }
        code = '';
      }
      if (!code) throw Object.assign(new Error('Không thể tạo mã truyền file, vui lòng thử lại'), { status: 503 });
      const paths = quickSharePaths(code); const now = Date.now();
      const uploadToken = crypto.randomBytes(32).toString('base64url');
      const isPublic = req.body?.public === true;
      const share: QuickShare = { code, name, size, offset: 0, createdAt: new Date(now).toISOString(), expiresAt: now + (isPublic ? 60 * 60_000 : QUICK_SHARE_TTL_MS), ready: false, public: isPublic, uploadTokenHash: crypto.createHash('sha256').update(uploadToken).digest('hex'), ipHash };
      await fs.promises.writeFile(paths.metadata, JSON.stringify(share), { flag: 'wx', mode: 0o600 });
      return res.status(201).json({ success: true, code, uploadToken, chunkSize: 8 * 1024 * 1024, expiresAt: share.expiresAt });
    } catch (error: any) { return res.status(error.status || 500).json({ success: false, error: error.message }); }
  });

  expressApp.put('/api/quick-share/:code', express.raw({ type: 'application/octet-stream', limit: '8mb' }), async (req, res) => {
    try {
      const { share, data, metadata } = await readQuickShare(req.params.code);
      if (!ownsQuickShare(req, share)) return res.status(403).json({ success: false, error: 'Token upload không hợp lệ' });
      if (share.ready) return res.status(409).json({ success: false, error: 'File đã hoàn tất upload' });
      const offset = Number(req.headers['x-upload-offset']);
      if (!Number.isSafeInteger(offset) || offset !== share.offset || !Buffer.isBuffer(req.body) || !req.body.length || share.offset + req.body.length > share.size) return res.status(409).json({ success: false, error: 'Dữ liệu upload hoặc vị trí không hợp lệ' });
      await fs.promises.appendFile(data, req.body, { mode: 0o600 });
      share.offset += req.body.length; await fs.promises.writeFile(metadata, JSON.stringify(share), { mode: 0o600 });
      return res.json({ success: true, offset: share.offset });
    } catch (error: any) { return res.status(error.status || (error.code === 'ENOENT' ? 404 : 500)).json({ success: false, error: error.message }); }
  });

  expressApp.post('/api/quick-share/:code/complete', async (req, res) => {
    try {
      const { share, data, metadata } = await readQuickShare(req.params.code);
      if (!ownsQuickShare(req, share)) return res.status(403).json({ success: false, error: 'Token upload không hợp lệ' });
      if (share.offset !== share.size) return res.status(409).json({ success: false, error: 'File chưa được tải lên đầy đủ' });
      share.checksum = await sha256File(data); share.ready = true;
      if (share.public) { share.createdAt = new Date().toISOString(); share.expiresAt = Date.now() + 60 * 60_000; }
      await fs.promises.writeFile(metadata, JSON.stringify(share), { mode: 0o600 });
      audit({ category: 'quick_share', action: 'upload_complete', event: 'Public quick-share upload completed', ip: requestInfo(req).ip, metadata: { size: share.size } });
      return res.json({ success: true, code: share.code, checksum: share.checksum, expiresAt: share.expiresAt });
    } catch (error: any) { return res.status(error.status || (error.code === 'ENOENT' ? 404 : 500)).json({ success: false, error: error.message }); }
  });

  expressApp.get('/api/quick-share/:code/upload', async (req, res) => {
    try {
      const { share } = await readQuickShare(req.params.code);
      if (!ownsQuickShare(req, share)) return res.status(403).json({ success: false, error: 'Token upload không hợp lệ' });
      return res.json({ success: true, offset: share.offset, size: share.size, ready: share.ready, expiresAt: share.expiresAt });
    } catch (error: any) { return res.status(error.status || (error.code === 'ENOENT' ? 404 : 500)).json({ success: false, error: error.message }); }
  });

  expressApp.get('/api/quick-share/:code/status', async (req, res) => {
    try {
      if (!allowQuickShareDownload(requestInfo(req).ip)) return res.status(429).json({ success: false, error: 'Đã đạt giới hạn thử mã. Vui lòng thử lại sau 15 phút.' });
      const { share, data } = await readQuickShare(req.params.code);
      if (share.public || !share.ready || share.offset !== share.size || (await fs.promises.stat(data)).size !== share.size) return res.status(404).json({ success: false, error: 'Mã không đúng hoặc file chưa sẵn sàng' });
      res.setHeader('Cache-Control', 'no-store');
      return res.json({ success: true });
    } catch (error: any) {
      const status = error.status || (error.code === 'ENOENT' ? 404 : 500);
      return res.status(status).json({ success: false, error: status === 404 ? 'Mã không đúng, đã hết hạn hoặc file đã được nhận' : error.message });
    }
  });

  expressApp.get('/api/quick-share/:code', async (req, res) => {
    try {
      if (!allowQuickShareDownload(requestInfo(req).ip)) return res.status(429).json({ success: false, error: 'Đã đạt giới hạn thử mã. Vui lòng thử lại sau 15 phút.' });
      const { share, data, metadata } = await readQuickShare(req.params.code);
      if (share.public) return res.status(404).json({ success: false, error: 'File không tồn tại' });
      if (!share.ready || share.offset !== share.size) return res.status(404).json({ success: false, error: 'File chưa sẵn sàng hoặc đã được nhận' });
      const sending = `${data}.${crypto.randomUUID()}.sending`;
      await fs.promises.rename(data, sending); await fs.promises.rm(metadata, { force: true });
      res.setHeader('Cache-Control', 'no-store');
      res.setHeader('Content-Type', 'application/octet-stream');
      res.setHeader('Content-Length', share.size);
      res.setHeader('Content-Disposition', `attachment; filename*=UTF-8''${encodeURIComponent(share.name)}`);
      if (share.checksum) res.setHeader('X-Checksum-SHA256', share.checksum);
      return fs.createReadStream(sending).on('error', error => res.destroy(error)).on('close', () => void fs.promises.rm(sending, { force: true })).pipe(res);
    } catch (error: any) { return res.status(error.status || (error.code === 'ENOENT' ? 404 : 500)).json({ success: false, error: error.message }); }
  });

  // Fetch log history
  expressApp.get('/api/logs', async (req, res) => {
    try {
      if (!requireCapability(req, res, 'audit:read')) return;

      const limit = Math.min(200, Math.max(1, Number(req.query.limit) || 50));
      const offset = Math.max(0, Number(req.query.offset) || 0);
      const history = db.queryAudit({ query: typeof req.query.q === 'string' ? req.query.q : undefined, category: typeof req.query.category === 'string' ? req.query.category : undefined, level: typeof req.query.level === 'string' ? req.query.level : undefined, result: typeof req.query.result === 'string' ? req.query.result : undefined, offset, limit });
      return res.json({ success: true, logs: history.items, total: history.total, offset, limit });
    } catch (error: any) {
      return res.status(500).json({ success: false, error: error.message });
    }
  });

  expressApp.get('/api/logs/export', (req, res) => {
    if (!requireCapability(req, res, 'audit:read')) return;
    const items = db.queryAudit({ query: typeof req.query.q === 'string' ? req.query.q : undefined, category: typeof req.query.category === 'string' ? req.query.category : undefined, level: typeof req.query.level === 'string' ? req.query.level : undefined, result: typeof req.query.result === 'string' ? req.query.result : undefined, offset: 0, limit: 20_000 }).items;
    if (req.query.format === 'csv') {
      const csv = ['timestamp,category,action,level,result,ip,sessionId,event,metadata', ...items.map((entry: AuditEntry) => [entry.timestamp, entry.category, entry.action, entry.level, entry.result, entry.ip, entry.sessionId, entry.event, JSON.stringify(entry.metadata || {})].map(escapeCsvCell).join(','))].join('\n');
      res.setHeader('Content-Type', 'text/csv; charset=utf-8'); res.setHeader('Content-Disposition', 'attachment; filename="audit-log.csv"'); return res.send('\uFEFF' + csv);
    }
    res.setHeader('Content-Type', 'application/json'); res.setHeader('Content-Disposition', 'attachment; filename="audit-log.json"'); return res.send(JSON.stringify(items, null, 2));
  });

  expressApp.get('/api/logs/integrity', (req, res) => {
    if (!requireCapability(req, res, 'audit:read')) return;
    return res.json({ success: true, ...db.verifyAuditIntegrity() });
  });

  // Get terminal settings
  expressApp.get('/api/settings', async (req, res) => {
    try {
      if (!authenticated(req)) {
        return res.status(401).json({ success: false, error: 'Unauthorized' });
      }

      const fontSizeRow = await db.get('SELECT value FROM terminal_settings WHERE key = ?', 'font_size');
      const themeRow = await db.get('SELECT value FROM terminal_settings WHERE key = ?', 'theme');
      const defaultCwdRow = await db.get('SELECT value FROM terminal_settings WHERE key = ?', 'default_terminal_cwd');

      return res.json({
        success: true,
        settings: {
          fontSize: fontSizeRow ? fontSizeRow.value : '14',
          theme: themeRow ? themeRow.value : 'dark-classic',
          defaultTerminalCwd: defaultCwdRow ? defaultCwdRow.value : ''
        }
      });
    } catch (error: any) {
      return res.status(500).json({ success: false, error: error.message });
    }
  });

  // Save terminal settings
  expressApp.post('/api/settings', async (req, res) => {
    try {
      if (!authenticated(req)) {
        return res.status(401).json({ success: false, error: 'Unauthorized' });
      }

      const { fontSize, theme, defaultTerminalCwd } = req.body;
      if (defaultTerminalCwd !== undefined && typeof defaultTerminalCwd !== 'string') {
        return res.status(400).json({ success: false, error: 'Default terminal directory must be a string' });
      }
      if (fontSize) {
        await db.run('INSERT OR REPLACE INTO terminal_settings (key, value) VALUES (?, ?)', 'font_size', String(fontSize));
      }
      if (theme) {
        await db.run('INSERT OR REPLACE INTO terminal_settings (key, value) VALUES (?, ?)', 'theme', String(theme));
      }
      if (defaultTerminalCwd !== undefined) {
        await db.run('INSERT OR REPLACE INTO terminal_settings (key, value) VALUES (?, ?)', 'default_terminal_cwd', defaultTerminalCwd);
      }

      return res.json({ success: true, message: 'Settings saved successfully' });
    } catch (error: any) {
      return res.status(500).json({ success: false, error: error.message });
    }
  });

  expressApp.get('/api/settings/quick-share', async (req, res) => {
    const context = requireRole(req, res, 'admin');
    if (!context) return;
    res.setHeader('Cache-Control', 'no-store');
    try {
      await fs.promises.mkdir(QUICK_SHARE_DIR, { recursive: true, mode: 0o700 });
      const usage = await quickShareUsage();
      return res.json({
        success: true,
        enabled: quickShareEnabled,
        ...(context.user.role === 'root' ? { directory: QUICK_SHARE_DIR } : {}),
        maxFileMb: QUICK_SHARE_MAX_SIZE / 1024 / 1024,
        ttlMinutes: QUICK_SHARE_TTL_MS / 60_000,
        activeFiles: usage.count,
        activeBytes: usage.total,
        maxTotalBytes: QUICK_SHARE_MAX_TOTAL_SIZE
      });
    } catch (error: any) { return res.status(500).json({ success: false, error: error.message }); }
  });

  expressApp.post('/api/settings/quick-share', async (req, res) => {
    const context = requireRole(req, res, 'admin');
    if (!context) return;
    res.setHeader('Cache-Control', 'no-store');
    const body = req.body && typeof req.body === 'object' && !Array.isArray(req.body) ? req.body as Record<string, unknown> : {};
    const hasEnabled = Object.prototype.hasOwnProperty.call(body, 'enabled');
    const hasDirectory = Object.prototype.hasOwnProperty.call(body, 'directory');

    if (!hasEnabled && !hasDirectory) {
      return res.status(400).json({ success: false, error: 'Cần cung cấp trạng thái truy cập hoặc đường dẫn lưu trữ' });
    }
    if (hasEnabled && typeof body.enabled !== 'boolean') {
      return res.status(400).json({ success: false, error: 'Trạng thái truy cập không hợp lệ' });
    }

    let nextDirectory: string | undefined;
    if (hasDirectory) {
      if (context.user.role !== 'root') {
        return res.status(403).json({ success: false, error: 'Chỉ tài khoản root mới được thay đổi thư mục lưu trữ' });
      }
      const requested = typeof body.directory === 'string' ? body.directory.trim() : '';
      if (!requested || !path.isAbsolute(requested)) {
        return res.status(400).json({ success: false, error: 'Đường dẫn phải là đường dẫn tuyệt đối trên máy chủ' });
      }
      const directory = path.resolve(requested);
      try {
        await fs.promises.mkdir(directory, { recursive: true, mode: 0o700 });
        const stat = await fs.promises.stat(directory);
        if (!stat.isDirectory()) return res.status(400).json({ success: false, error: 'Đường dẫn không phải thư mục' });
        await fs.promises.access(directory, fs.constants.R_OK | fs.constants.W_OK);
        nextDirectory = directory;
      } catch (error: any) {
        return res.status(400).json({ success: false, error: `Không thể dùng thư mục này: ${error.message}` });
      }
    }

    try {
      if (nextDirectory !== undefined) {
        QUICK_SHARE_DIR = nextDirectory;
        await db.run('INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)', 'quick_share_dir', nextDirectory);
        auditRequest(req, {
          category: 'quick_share',
          action: 'storage_directory',
          event: 'Quick-share storage directory changed',
          level: 'critical',
          metadata: { directory: nextDirectory }
        });
      }
      if (hasEnabled) {
        quickShareEnabled = body.enabled as boolean;
        await db.run('INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)', 'quick_share_enabled', quickShareEnabled ? 'true' : 'false');
        auditRequest(req, {
          category: 'quick_share',
          action: quickShareEnabled ? 'enable' : 'disable',
          event: quickShareEnabled ? 'Quick-share access enabled' : 'Quick-share access locked',
          level: 'critical',
          metadata: { enabled: quickShareEnabled }
        });
      }
      const usage = await quickShareUsage();
      return res.json({
        success: true,
        enabled: quickShareEnabled,
        ...(context.user.role === 'root' ? { directory: QUICK_SHARE_DIR } : {}),
        activeFiles: usage.count,
        activeBytes: usage.total,
        maxTotalBytes: QUICK_SHARE_MAX_TOTAL_SIZE
      });
    } catch (error: any) { return res.status(500).json({ success: false, error: error.message }); }
  });

  // Public festive theme & background music albums configured by administrators
  expressApp.get('/api/festive/music', (_req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    return res.json({
      success: true,
      theme: festiveMusicConfig.theme,
      autoPlay: festiveMusicConfig.autoPlay,
      activeAlbumId: festiveMusicConfig.activeAlbumId,
      tetAlbumId: festiveMusicConfig.tetAlbumId ?? null,
      albums: festiveMusicConfig.albums
    });
  });

  expressApp.get('/api/settings/festive-music', (req, res) => {
    const context = requireRole(req, res, 'admin');
    if (!context) return;
    res.setHeader('Cache-Control', 'no-store');
    return res.json({
      success: true,
      theme: festiveMusicConfig.theme,
      autoPlay: festiveMusicConfig.autoPlay,
      activeAlbumId: festiveMusicConfig.activeAlbumId,
      tetAlbumId: festiveMusicConfig.tetAlbumId ?? null,
      albums: festiveMusicConfig.albums
    });
  });

  expressApp.post('/api/settings/festive-music', async (req, res) => {
    const context = requireRole(req, res, 'admin');
    if (!context) return;
    res.setHeader('Cache-Control', 'no-store');
    const body = req.body && typeof req.body === 'object' && !Array.isArray(req.body)
      ? req.body as Record<string, unknown>
      : null;
    if (!body || !Array.isArray(body.albums)) {
      return res.status(400).json({ success: false, error: 'Danh sách album không hợp lệ' });
    }
    for (const rawAlbum of body.albums) {
      if (!rawAlbum || typeof rawAlbum !== 'object' || Array.isArray(rawAlbum)) {
        return res.status(400).json({ success: false, error: 'Cấu trúc album không hợp lệ' });
      }
      const albumObj = rawAlbum as Record<string, unknown>;
      if (typeof albumObj.name !== 'string' || !albumObj.name.trim()) {
        return res.status(400).json({ success: false, error: 'Tên album không được để trống' });
      }
      const rawTracks = Array.isArray(albumObj.tracks) ? albumObj.tracks : [];
      for (const rawTrack of rawTracks) {
        const trackObj = rawTrack && typeof rawTrack === 'object' && !Array.isArray(rawTrack)
          ? rawTrack as Record<string, unknown>
          : null;
        if (!trackObj || typeof trackObj.url !== 'string' || !parseYouTubeUrl(trackObj.url)) {
          return res.status(400).json({
            success: false,
            error: `Link YouTube không hợp lệ trong album "${albumObj.name.trim()}"`
          });
        }
      }
    }

    const nextConfig = normalizeFestiveMusicConfig(body);
    try {
      festiveMusicConfig = nextConfig;
      await db.run(
        'INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)',
        'festive_music_config',
        JSON.stringify(nextConfig)
      );
      auditRequest(req, {
        category: 'settings',
        action: 'festive_music_update',
        event: 'Festive theme and music albums updated',
        metadata: {
          theme: nextConfig.theme,
          autoPlay: nextConfig.autoPlay,
          albumCount: nextConfig.albums.length,
          activeAlbumId: nextConfig.activeAlbumId,
          tetAlbumId: nextConfig.tetAlbumId ?? null
        }
      });
      return res.json({
        success: true,
        theme: festiveMusicConfig.theme,
        autoPlay: festiveMusicConfig.autoPlay,
        activeAlbumId: festiveMusicConfig.activeAlbumId,
        tetAlbumId: festiveMusicConfig.tetAlbumId ?? null,
        albums: festiveMusicConfig.albums
      });
    } catch (error: any) {
      return res.status(500).json({ success: false, error: error.message });
    }
  });

  // Change password endpoint
  expressApp.post('/api/settings/password', async (req, res) => {
    try {
      const context = authContext(req); if (!context) return res.status(401).json({ success: false, error: 'Unauthorized' });

      const { currentPassword, newPassword } = req.body;
      if (!currentPassword || !newPassword) {
        return res.status(400).json({ success: false, error: 'Both current and new passwords are required' });
      }
      if (typeof newPassword !== 'string' || newPassword.length < 12) {
        return res.status(400).json({ success: false, error: 'New password must be at least 12 characters long' });
      }

      if (!await verifyPassword(currentPassword, context.user)) {
        return res.status(400).json({ success: false, error: 'Incorrect current password' });
      }

      // Update password hash and salt
      const newHash = await argon2.hash(newPassword, { type: argon2.argon2id });
      context.user.passwordHash = newHash; db.saveUser(context.user);
      db.clearUserSessions(context.user.id);
      terminalRegistry.disconnectUser(context.user.id, 'password changed');
      const nextToken = crypto.randomBytes(32).toString('hex');
      const info = requestInfo(req); db.addSession(nextToken, context.user.id, info.ip, info.userAgent);
      setSessionCookie(res, nextToken);

      const clientIp = (req.headers['x-forwarded-for'] as string) || req.socket.remoteAddress || '127.0.0.1';
      audit({ category: 'security', action: 'password_change', event: 'Master password was changed successfully', level: 'critical', ip: clientIp });

      return res.json({ success: true, token: nextToken, message: 'Password updated successfully' });
    } catch (error: any) {
      return res.status(500).json({ success: false, error: error.message });
    }
  });

  // System metrics endpoint (CPU & RAM usage)
  expressApp.get('/api/metrics', async (req, res) => {
    try {
      if (!authenticated(req)) {
        return res.status(401).json({ success: false, error: 'Unauthorized' });
      }

      const metrics = await collectHostMetrics();

      return res.json({
        success: true,
        cpu: metrics.cpu,
        memUsedMB: metrics.memory.usedMB,
        memTotalMB: metrics.memory.totalMB,
        memPercent: metrics.memory.percent,
        diskUsedGB: metrics.disk.usedGB,
        diskTotalGB: metrics.disk.totalGB,
        diskPercent: metrics.disk.percent
        ,fileDeletion: { ...fileDeletionMetrics, averageDurationMs: fileDeletionMetrics.total ? Math.round(fileDeletionMetrics.totalDurationMs / fileDeletionMetrics.total) : 0 }
      });
    } catch (error: any) {
      return res.status(500).json({ success: false, error: error.message });
    }
  });

  const noteKey = () => noteEncryptionKey(process.env.AUTH_ENCRYPTION_KEY);
  const noteAad = (userId: string, noteId: string, field: 'title' | 'content') => `${userId}:${noteId}:${field}`;
  const publicNote = (note: ReturnType<typeof db.getNotes>[number]) => ({
    id: note.id,
    title: decryptNoteText(note.titleCipher, noteKey(), noteAad(note.userId, note.id, 'title')),
    content: decryptNoteText(note.contentCipher, noteKey(), noteAad(note.userId, note.id, 'content')),
    pinned: note.pinned,
    createdAt: note.createdAt,
    updatedAt: note.updatedAt
  });
  const validNoteInput = (title: unknown, content: unknown) => typeof title === 'string' && title.trim().length > 0 && title.trim().length <= 200 && typeof content === 'string' && content.length <= 100_000;

  expressApp.get('/api/notes', (req, res) => {
    const context = authContext(req); if (!context) return res.status(401).json({ success: false, error: 'Unauthorized' });
    try { return res.json({ success: true, notes: db.getNotes(context.user.id).map(publicNote) }); }
    catch (error: any) { return res.status(error.status || 500).json({ success: false, error: error.message || 'Không thể đọc ghi chú' }); }
  });

  expressApp.post('/api/notes', (req, res) => {
    const context = authContext(req); if (!context) return res.status(401).json({ success: false, error: 'Unauthorized' });
    try {
      const { title, content = '', pinned = false } = req.body;
      if (!validNoteInput(title, content) || typeof pinned !== 'boolean') return res.status(400).json({ success: false, error: 'Tiêu đề phải có 1-200 ký tự và nội dung không vượt quá 100.000 ký tự' });
      const id = crypto.randomUUID(); const now = new Date().toISOString(); const key = noteKey();
      db.saveNote({ id, userId: context.user.id, titleCipher: encryptNoteText(title.trim(), key, noteAad(context.user.id, id, 'title')), contentCipher: encryptNoteText(content, key, noteAad(context.user.id, id, 'content')), pinned, createdAt: now, updatedAt: now });
      auditRequest(req, { category: 'notes', action: 'create', event: 'Secure note created', metadata: { noteId: id } });
      return res.status(201).json({ success: true, note: publicNote(db.getNote(context.user.id, id)!) });
    } catch (error: any) { return res.status(error.status || 500).json({ success: false, error: error.message || 'Không thể tạo ghi chú' }); }
  });

  expressApp.put('/api/notes/:id', (req, res) => {
    const context = authContext(req); if (!context) return res.status(401).json({ success: false, error: 'Unauthorized' });
    try {
      const existing = db.getNote(context.user.id, req.params.id); if (!existing) return res.status(404).json({ success: false, error: 'Không tìm thấy ghi chú' });
      const { title, content = '', pinned = false } = req.body;
      if (!validNoteInput(title, content) || typeof pinned !== 'boolean') return res.status(400).json({ success: false, error: 'Tiêu đề phải có 1-200 ký tự và nội dung không vượt quá 100.000 ký tự' });
      const key = noteKey();
      db.saveNote({ ...existing, titleCipher: encryptNoteText(title.trim(), key, noteAad(context.user.id, existing.id, 'title')), contentCipher: encryptNoteText(content, key, noteAad(context.user.id, existing.id, 'content')), pinned, updatedAt: new Date().toISOString() });
      auditRequest(req, { category: 'notes', action: 'update', event: 'Secure note updated', metadata: { noteId: existing.id } });
      return res.json({ success: true, note: publicNote(db.getNote(context.user.id, existing.id)!) });
    } catch (error: any) { return res.status(error.status || 500).json({ success: false, error: error.message || 'Không thể cập nhật ghi chú' }); }
  });

  expressApp.delete('/api/notes/:id', (req, res) => {
    const context = authContext(req); if (!context) return res.status(401).json({ success: false, error: 'Unauthorized' });
    if (!db.deleteNote(context.user.id, req.params.id)) return res.status(404).json({ success: false, error: 'Không tìm thấy ghi chú' });
    auditRequest(req, { category: 'notes', action: 'delete', event: 'Secure note deleted', metadata: { noteId: req.params.id } });
    return res.json({ success: true });
  });

  const vaultAttempts = new Map<string, { count: number; resetAt: number }>();
  const allowVaultRequest = (userId: string, limit = 120) => {
    const now = Date.now(); const current = vaultAttempts.get(userId);
    if (!current || current.resetAt <= now) { vaultAttempts.set(userId, { count: 1, resetAt: now + 60_000 }); return true; }
    if (current.count >= limit) return false; current.count++; return true;
  };
  const vaultContext = (req: express.Request, res: express.Response, stepUp = false) => {
    const context = authContext(req);
    if (!context) { res.status(401).json({ success: false, error: 'Unauthorized' }); return null; }
    if (!allowVaultRequest(context.user.id)) { res.status(429).json({ success: false, error: 'Quá nhiều yêu cầu tới két. Vui lòng thử lại sau.' }); return null; }
    if (stepUp && !hasStepUp(req)) { res.status(428).json({ success: false, code: 'STEP_UP_REQUIRED', error: 'Hãy xác thực lại để truy cập két' }); return null; }
    return context;
  };
  const validCipher = (value: unknown, max = 200_000) => typeof value === 'string' && value.length >= 16 && value.length <= max;
  const vaultPublic = (item: ReturnType<typeof db.listVaultItems>[number], includeContent = false) => ({ id: item.id, envelope: item.envelope, ...(includeContent ? { content: item.content } : {}), version: item.version, pinned: item.pinned, deletedAt: item.deletedAt, createdAt: item.createdAt, updatedAt: item.updatedAt });

  const shareAttempts = new Map<string, { count: number; resetAt: number }>();
  expressApp.get('/api/vault/shared/:token', (req, res) => {
    const ip = requestInfo(req).ip;
    const now = Date.now();
    if (shareAttempts.size >= 10_000) for (const [key, value] of shareAttempts) if (value.resetAt <= now) shareAttempts.delete(key);
    while (shareAttempts.size >= 20_000) shareAttempts.delete(shareAttempts.keys().next().value!);
    const attempts = shareAttempts.get(ip);
    if (!attempts || attempts.resetAt <= now) shareAttempts.set(ip, { count: 1, resetAt: now + 60_000 });
    else if (++attempts.count > 120) return res.status(429).json({ success: false, error: 'Quá nhiều yêu cầu. Vui lòng thử lại sau.' });
    const token = req.params.token;
    if (typeof token !== 'string' || !/^[A-Za-z0-9_-]{43}$/.test(token)) return res.status(404).json({ success: false, error: 'Link không tồn tại hoặc đã hết hạn.' });
    const share = db.getVaultShareByTokenHash(crypto.createHash('sha256').update(token).digest('hex'));
    const owner = share && db.getUserById(share.userId);
    const item = share && db.getVaultItem(share.userId, share.itemId);
    const config = share && db.getVaultConfig(share.userId);
    if (!share || !owner?.enabled || !item || item.deletedAt || config?.salt !== 'managed-v1') return res.status(404).json({ success: false, error: 'Link không tồn tại hoặc đã hết hạn.' });
    try {
      const totp = readSharedTotp(item, decryptSecret(config.checkCipher));
      const expiresAt = share.expiresAt;
      const serverTime = Date.now();
      if (serverTime >= expiresAt) return res.status(404).json({ success: false, error: 'Link không tồn tại hoặc đã hết hạn.' });
      return res.json({ success: true, title: totp.title, account: totp.account, code: generateSharedTotp(totp, serverTime), period: totp.period, expiresAt, serverTime });
    } catch { return res.status(404).json({ success: false, error: 'Link không tồn tại hoặc đã hết hạn.' }); }
  });

  expressApp.get('/api/vault/shares', (req, res) => {
    const context = vaultContext(req, res); if (!context) return;
    return res.json({ success: true, shares: db.listActiveVaultShares(context.user.id) });
  });

  expressApp.get('/api/vault/items/:id/shares', (req, res) => {
    const context = vaultContext(req, res); if (!context) return;
    const item = db.getVaultItem(context.user.id, req.params.id);
    if (!item || item.deletedAt) return res.status(404).json({ success: false, error: 'Không tìm thấy mã 2FA.' });
    return res.json({ success: true, shares: db.listVaultShares(context.user.id, item.id) });
  });
  expressApp.post('/api/vault/items/:id/shares', (req, res) => {
    const context = vaultContext(req, res, true); if (!context) return;
    const durationMinutes = req.body?.durationMinutes;
    if (![5, 15, 60, 360, 1440].includes(durationMinutes)) return res.status(400).json({ success: false, error: 'Thời gian chia sẻ không hợp lệ.' });
    const rawNote = typeof req.body?.note === 'string' ? req.body.note.trim() : '';
    if (rawNote.length > 150) return res.status(400).json({ success: false, error: 'Ghi chú không được vượt quá 150 ký tự.' });
    const note = rawNote || undefined;
    const item = db.getVaultItem(context.user.id, req.params.id);
    const config = db.getVaultConfig(context.user.id);
    if (!item || item.deletedAt || config?.salt !== 'managed-v1') return res.status(404).json({ success: false, error: 'Không tìm thấy mã 2FA.' });
    if (db.listVaultShares(context.user.id, item.id).length >= 10) return res.status(409).json({ success: false, error: 'Đã có 10 link đang hoạt động. Hãy thu hồi một link trước.' });
    try { readSharedTotp(item, decryptSecret(config.checkCipher)); }
    catch { return res.status(400).json({ success: false, error: 'Mục này không phải mã 2FA hợp lệ.' }); }
    const token = crypto.randomBytes(32).toString('base64url');
    const share = { id: crypto.randomUUID(), userId: context.user.id, itemId: item.id, tokenHash: crypto.createHash('sha256').update(token).digest('hex'), ...(note ? { note } : {}), createdAt: Date.now(), expiresAt: Date.now() + durationMinutes * 60_000 };
    db.createVaultShare(share);
    auditRequest(req, { category: 'vault', action: 'share_create', event: '2FA share link created', level: 'warning', metadata: { itemId: item.id, shareId: share.id, ...(note ? { note } : {}), expiresAt: share.expiresAt } });
    return res.status(201).json({ success: true, share: { id: share.id, ...(note ? { note } : {}), createdAt: share.createdAt, expiresAt: share.expiresAt }, token });
  });
  expressApp.patch('/api/vault/items/:id/shares/:shareId', (req, res) => {
    const context = vaultContext(req, res); if (!context) return;
    const rawNote = typeof req.body?.note === 'string' ? req.body.note.trim() : '';
    if (rawNote.length > 150) return res.status(400).json({ success: false, error: 'Ghi chú không được vượt quá 150 ký tự.' });
    const note = rawNote || undefined;
    if (!db.updateVaultShareNote(context.user.id, req.params.id, req.params.shareId, note)) return res.status(404).json({ success: false, error: 'Không tìm thấy link chia sẻ.' });
    return res.json({ success: true, note });
  });
  expressApp.delete('/api/vault/items/:id/shares/:shareId', (req, res) => {
    const context = vaultContext(req, res); if (!context) return;
    if (!db.revokeVaultShare(context.user.id, req.params.id, req.params.shareId)) return res.status(404).json({ success: false, error: 'Không tìm thấy link chia sẻ.' });
    auditRequest(req, { category: 'vault', action: 'share_revoke', event: '2FA share link revoked', metadata: { itemId: req.params.id, shareId: req.params.shareId } });
    return res.json({ success: true });
  });

  expressApp.get('/api/vault/config', (req, res) => {
    const context = vaultContext(req, res); if (!context) return;
    let config = db.getVaultConfig(context.user.id); let reset = false;
    if (!config || config.salt !== 'managed-v1') {
      const key = crypto.randomBytes(32).toString('base64url');
      db.resetManagedVault(context.user.id, encryptSecret(key)); config = db.getVaultConfig(context.user.id); reset = true;
      auditRequest(req, { category: 'vault', action: 'reset', event: 'Vault reset and switched to account-managed key', level: 'warning' });
    }
    auditRequest(req, { category: 'vault', action: 'open', event: 'Encrypted vault accessed' });
    return res.json({ success: true, mode: 'managed', key: decryptSecret(config!.checkCipher), reset });
  });
  expressApp.post('/api/vault/config', (req, res) => {
    const context = vaultContext(req, res); if (!context) return;
    return res.status(410).json({ success: false, error: 'Két hiện được mở bằng tài khoản và không còn dùng mật khẩu két riêng' });
  });
  expressApp.get('/api/vault/items', (req, res) => {
    const context = vaultContext(req, res); if (!context) return;
    const trash = req.query.trash === 'true'; const includeContent = req.query.content === 'true';
    return res.json({ success: true, items: db.listVaultItems(context.user.id, trash).map(item => vaultPublic(item, includeContent)) });
  });
  expressApp.get('/api/vault/items/:id', (req, res) => {
    const context = vaultContext(req, res); if (!context) return;
    const item = db.getVaultItem(context.user.id, req.params.id); if (!item) return res.status(404).json({ success: false, error: 'Không tìm thấy mục trong két' });
    return res.json({ success: true, item: vaultPublic(item, true) });
  });
  expressApp.post('/api/vault/items', (req, res) => {
    const context = vaultContext(req, res); if (!context) return;
    const { envelope, content, pinned = false, clientId } = req.body;
    if (!validCipher(envelope, 20_000) || !validCipher(content) || typeof pinned !== 'boolean' || (clientId !== undefined && (typeof clientId !== 'string' || !/^[0-9a-f-]{36}$/i.test(clientId)))) return res.status(400).json({ success: false, error: 'Dữ liệu mã hóa không hợp lệ' });
    const now = new Date().toISOString(); const item = { id: clientId || crypto.randomUUID(), userId: context.user.id, envelope, content, version: 1, pinned, deletedAt: undefined, createdAt: now, updatedAt: now };
    db.createVaultItem(item); auditRequest(req, { category: 'vault', action: 'create', event: 'Encrypted vault item created', metadata: { itemId: item.id } });
    return res.status(201).json({ success: true, item: vaultPublic(item) });
  });
  expressApp.put('/api/vault/items/:id', (req, res) => {
    const context = vaultContext(req, res); if (!context) return;
    const { envelope, content, pinned = false, version } = req.body;
    if (!validCipher(envelope, 20_000) || !validCipher(content) || typeof pinned !== 'boolean' || !Number.isInteger(version)) return res.status(400).json({ success: false, error: 'Dữ liệu mã hóa không hợp lệ' });
    const existing = db.getVaultItem(context.user.id, req.params.id); if (!existing) return res.status(404).json({ success: false, error: 'Không tìm thấy mục trong két' });
    if (!db.updateVaultItem(context.user.id, existing.id, version, envelope, content, pinned)) return res.status(409).json({ success: false, code: 'VERSION_CONFLICT', error: 'Mục đã được thay đổi ở phiên khác. Hãy tải lại trước khi lưu.' });
    auditRequest(req, { category: 'vault', action: 'update', event: 'Encrypted vault item updated', metadata: { itemId: existing.id } });
    return res.json({ success: true, item: vaultPublic(db.getVaultItem(context.user.id, existing.id)!) });
  });
  expressApp.delete('/api/vault/items/:id', (req, res) => {
    const context = vaultContext(req, res); if (!context) return;
    if (!db.trashVaultItem(context.user.id, req.params.id)) return res.status(404).json({ success: false, error: 'Không tìm thấy mục trong két' });
    auditRequest(req, { category: 'vault', action: 'trash', event: 'Vault item moved to trash', metadata: { itemId: req.params.id } }); return res.json({ success: true });
  });
  expressApp.post('/api/vault/items/:id/restore', (req, res) => {
    const context = vaultContext(req, res); if (!context) return;
    if (!db.restoreVaultItem(context.user.id, req.params.id)) return res.status(404).json({ success: false, error: 'Không tìm thấy mục trong thùng rác' });
    auditRequest(req, { category: 'vault', action: 'restore', event: 'Vault item restored', metadata: { itemId: req.params.id } }); return res.json({ success: true });
  });
  expressApp.delete('/api/vault/items/:id/purge', (req, res) => {
    const context = vaultContext(req, res); if (!context) return;
    if (!db.purgeVaultItem(context.user.id, req.params.id)) return res.status(404).json({ success: false, error: 'Không tìm thấy mục trong thùng rác' });
    auditRequest(req, { category: 'vault', action: 'purge', event: 'Vault item permanently deleted', level: 'warning', metadata: { itemId: req.params.id } }); return res.json({ success: true });
  });
  expressApp.get('/api/vault/items/:id/versions', (req, res) => {
    const context = vaultContext(req, res); if (!context) return;
    if (!db.getVaultItem(context.user.id, req.params.id)) return res.status(404).json({ success: false, error: 'Không tìm thấy mục trong két' });
    return res.json({ success: true, versions: db.getVaultVersions(context.user.id, req.params.id) });
  });
  expressApp.get('/api/vault/export', (req, res) => {
    const context = vaultContext(req, res); if (!context) return;
    const config = db.getVaultConfig(context.user.id); if (!config) return res.status(404).json({ success: false, error: 'Két chưa được khởi tạo' });
    auditRequest(req, { category: 'vault', action: 'export', event: 'Encrypted vault exported' });
    return res.json({ success: true, format: 'nodeshell-vault-v1', exportedAt: new Date().toISOString(), config, items: [...db.listVaultItems(context.user.id), ...db.listVaultItems(context.user.id, true)].map(item => vaultPublic(item, true)) });
  });
  expressApp.get('/api/vault/legacy', (req, res) => {
    const context = vaultContext(req, res); if (!context) return;
    try { return res.json({ success: true, notes: db.getNotes(context.user.id).map(publicNote) }); }
    catch (error: any) { return res.status(error.status || 500).json({ success: false, error: error.message || 'Không thể đọc ghi chú cũ' }); }
  });
  expressApp.delete('/api/vault/legacy/:id', (req, res) => {
    const context = vaultContext(req, res); if (!context) return;
    if (!db.deleteNote(context.user.id, req.params.id)) return res.status(404).json({ success: false, error: 'Không tìm thấy ghi chú cũ' });
    auditRequest(req, { category: 'vault', action: 'migrate', event: 'Legacy note migrated to zero-knowledge vault', metadata: { legacyId: req.params.id } }); return res.json({ success: true });
  });

  expressApp.get('/api/metrics/prometheus', (req, res) => {
    if (!authenticated(req)) return res.status(401).type('text/plain').send('Unauthorized\n');
    const requestSnapshot = requestMetrics.snapshot();
    const lines = [
      '# HELP terminal_file_delete_total Total file deletion operations', '# TYPE terminal_file_delete_total counter', `terminal_file_delete_total ${fileDeletionMetrics.total}`,
      '# HELP terminal_file_delete_failed_total Failed file deletion operations', '# TYPE terminal_file_delete_failed_total counter', `terminal_file_delete_failed_total ${fileDeletionMetrics.failed}`,
      '# HELP terminal_file_delete_queue_depth Current deletion queue depth', '# TYPE terminal_file_delete_queue_depth gauge', `terminal_file_delete_queue_depth ${fileDeletionMetrics.queueDepth}`,
      '# HELP terminal_trash_orphans_total Trash orphan records detected', '# TYPE terminal_trash_orphans_total counter', `terminal_trash_orphans_total ${fileDeletionMetrics.orphans}`,
      '# HELP terminal_file_delete_duration_milliseconds_total Total deletion duration', '# TYPE terminal_file_delete_duration_milliseconds_total counter', `terminal_file_delete_duration_milliseconds_total ${fileDeletionMetrics.totalDurationMs}`,
      '# HELP terminal_http_requests_total Total API requests', '# TYPE terminal_http_requests_total counter', `terminal_http_requests_total ${requestSnapshot.requests}`,
      '# HELP terminal_http_errors_total Total API errors', '# TYPE terminal_http_errors_total counter', `terminal_http_errors_total ${requestSnapshot.errors}`
    ];
    return res.type('text/plain; version=0.0.4; charset=utf-8').send(`${lines.join('\n')}\n`);
  });

  // Log logout event
  expressApp.post('/api/auth/logout', async (req, res) => {
    try {
      const token = sessionToken(req);
      if (token) {
        const sessionHash = crypto.createHash('sha256').update(token).digest('hex');
        db.removeSession(token);
        terminalRegistry.disconnectSession(sessionHash, 'logout');
        const clientIp = (req.headers['x-forwarded-for'] as string) || req.socket.remoteAddress || '127.0.0.1';
        audit({ category: 'auth', action: 'logout', event: 'User logged out', ip: clientIp });
      }
      clearSessionCookie(res);
      return res.json({ success: true });
    } catch (error: any) {
      return res.status(500).json({ success: false, error: error.message });
    }
  });

  expressApp.post('/api/auth/socket-ticket', (req, res) => {
    const context = requireCapability(req, res, 'terminal:use'); if (!context) return;
    return res.json({ success: true, ticket: createTicket(socketTickets, { expiresAt: Date.now() + 30_000, userId: context.user.id, sessionHash: context.session.tokenHash }) });
  });

  expressApp.post('/api/auth/preview-ticket', (req, res) => {
    if (!authenticated(req) || typeof req.body.path !== 'string') return res.status(401).json({ success: false, error: 'Unauthorized' });
    const now = Date.now();
    return res.json({ success: true, ticket: createTicket(previewTickets, { path: req.body.path, expiresAt: now + 30 * 60_000, maxExpiresAt: now + 8 * 60 * 60_000, remainingUses: 512 }) });
  });

  expressApp.post('/api/auth/step-up', async (req, res) => {
    const context = authContext(req); if (!context) return res.status(401).json({ success: false, error: 'Unauthorized' });
    try {
      const rateKey = `step-up:${requestInfo(req).ip}`;
      if (!checkRateLimit(rateKey)) return res.status(429).json({ success: false, error: 'Quá nhiều lần thử. Vui lòng đợi 15 phút.' });
      const passwordValid = await verifyPassword(String(req.body?.password || ''), context.user);
      const secondFactorValid = passwordValid && (!context.user.totpSecret || await verifySecondFactor(String(req.body?.code || ''), context.user));
      if (!passwordValid || !secondFactorValid) {
        auditRequest(req, { category: 'security', action: 'step_up', event: 'Step-up authorization failed', level: 'warning', result: 'failure' });
        return res.status(401).json({ success: false, error: 'Mật khẩu hoặc mã xác thực không đúng' });
      }
      resetRateLimit(rateKey);
      const grant = setStepUpCookie(req, res);
      auditRequest(req, { category: 'security', action: 'step_up', event: 'Step-up authorization granted', level: 'critical' });
      return res.json({ success: true, stepUpToken: grant, expiresIn: STEP_UP_TTL_MS / 1000 });
    } catch (error: any) { return res.status(error.status || 500).json({ success: false, error: error.message }); }
  });

  expressApp.get('/api/security', async (req, res) => {
    const context = authContext(req); if (!context) return res.status(401).json({ success: false, error: 'Unauthorized' });
    const currentHash = crypto.createHash('sha256').update(sessionToken(req)).digest('hex');
    return res.json({
      success: true,
      twoFactorEnabled: Boolean(context.user.totpSecret),
      twoFactorAvailable: Boolean(encryptionKey()),
      recoveryCodesRemaining: context.user.recoveryCodes?.length || 0,
      sessions: db.getSessions().filter((session: StoredSession) => context.user.role === 'root' || session.userId === context.user.id).map((session: StoredSession) => ({ id: session.tokenHash.slice(0, 16), username: db.getUserById(session.userId)?.username || 'unknown', createdAt: session.createdAt, expiresAt: session.expiresAt, ip: session.ip, userAgent: session.userAgent, current: session.tokenHash === currentHash }))
    });
  });

  expressApp.post('/api/security/2fa/setup', async (req, res) => {
    const context = authContext(req); if (!context) return res.status(401).json({ success: false, error: 'Unauthorized' });
    try {
      if (context.user.totpSecret) return res.status(409).json({ success: false, error: '2FA đã được bật' });
      if (!await verifyPassword(req.body?.password, context.user)) return res.status(400).json({ success: false, error: 'Mật khẩu hiện tại không đúng' });
      const secret = authenticator.generateSecret();
      const issuer = process.env.TOTP_ISSUER || 'Terminal Admin';
      const uri = authenticator.keyuri(context.user.username, issuer, secret);
      context.user.pendingTotpSecret = encryptSecret(secret); db.saveUser(context.user);
      return res.json({ success: true, secret, qrCode: await QRCode.toDataURL(uri) });
    } catch (error: any) {
      return res.status(error.status || 500).json({ success: false, error: error.message });
    }
  });

  expressApp.post('/api/security/2fa/confirm', async (req, res) => {
    const context = authContext(req); if (!context) return res.status(401).json({ success: false, error: 'Unauthorized' });
    if (context.user.totpSecret) return res.status(409).json({ success: false, error: '2FA đã được bật' });
    const rateKey = `2fa-confirm:${requestInfo(req).ip}`;
    if (!checkRateLimit(rateKey)) return res.status(429).json({ success: false, error: 'Quá nhiều lần thử. Vui lòng đợi 15 phút.' });
    try {
      const pending = context.user.pendingTotpSecret;
      if (!pending || !authenticator.check(String(req.body?.code || ''), decryptSecret(pending))) return res.status(400).json({ success: false, error: 'Mã xác thực không hợp lệ' });
      const recoveryCodes = generateRecoveryCodes();
      context.user.totpSecret = pending; context.user.recoveryCodes = recoveryCodes.map(recoveryHash); delete context.user.pendingTotpSecret; db.saveUser(context.user);
      resetRateLimit(rateKey);
      auditRequest(req, { category: 'security', action: 'two_factor_enable', event: 'Two-factor authentication enabled', level: 'critical' });
      return res.json({ success: true, recoveryCodes });
    } catch (error: any) {
      return res.status(error.status || 500).json({ success: false, error: error.message });
    }
  });

  expressApp.post('/api/security/2fa/disable', async (req, res) => {
    const context = authContext(req); if (!context) return res.status(401).json({ success: false, error: 'Unauthorized' });
    if (!context.user.totpSecret) return res.status(400).json({ success: false, error: '2FA chưa được bật' });
    const rateKey = `2fa-manage:${requestInfo(req).ip}`;
    if (!checkRateLimit(rateKey)) return res.status(429).json({ success: false, error: 'Quá nhiều lần thử. Vui lòng đợi 15 phút.' });
    try {
      if (!await verifyPassword(req.body?.password, context.user) || !await verifySecondFactor(req.body?.code, context.user)) return res.status(400).json({ success: false, error: 'Mật khẩu hoặc mã xác thực không đúng' });
      delete context.user.totpSecret; delete context.user.pendingTotpSecret; delete context.user.recoveryCodes; db.saveUser(context.user);
      resetRateLimit(rateKey);
      auditRequest(req, { category: 'security', action: 'two_factor_disable', event: 'Two-factor authentication disabled', level: 'critical' });
      return res.json({ success: true });
    } catch (error: any) {
      return res.status(error.status || 500).json({ success: false, error: error.message });
    }
  });

  expressApp.post('/api/security/2fa/recovery-codes', async (req, res) => {
    const context = authContext(req); if (!context) return res.status(401).json({ success: false, error: 'Unauthorized' });
    if (!context.user.totpSecret) return res.status(400).json({ success: false, error: '2FA chưa được bật' });
    const rateKey = `2fa-manage:${requestInfo(req).ip}`;
    if (!checkRateLimit(rateKey)) return res.status(429).json({ success: false, error: 'Quá nhiều lần thử. Vui lòng đợi 15 phút.' });
    try {
      if (!await verifyPassword(req.body?.password, context.user) || !await verifySecondFactor(req.body?.code, context.user)) {
        auditRequest(req, { category: 'security', action: 'recovery_codes_regenerate', event: 'Recovery code regeneration failed', level: 'warning', result: 'failure' });
        return res.status(401).json({ success: false, error: 'Mật khẩu hoặc mã xác thực không đúng' });
      }
      const recoveryCodes = generateRecoveryCodes();
      context.user.recoveryCodes = recoveryCodes.map(recoveryHash); db.saveUser(context.user);
      resetRateLimit(rateKey);
      auditRequest(req, { category: 'security', action: 'recovery_codes_regenerate', event: 'Recovery codes regenerated', level: 'critical' });
      return res.json({ success: true, recoveryCodes });
    } catch (error: any) { return res.status(error.status || 500).json({ success: false, error: error.message }); }
  });

  expressApp.delete('/api/security/sessions/:id', (req, res) => {
    const context = authContext(req); if (!context) return res.status(401).json({ success: false, error: 'Unauthorized' });
    const currentHash = crypto.createHash('sha256').update(sessionToken(req)).digest('hex');
    if (currentHash.startsWith(req.params.id)) return res.status(400).json({ success: false, error: 'Hãy dùng đăng xuất để kết thúc phiên hiện tại' });
    const target = db.getSessions().find((session: StoredSession) => session.tokenHash.startsWith(req.params.id));
    if (!target || context.user.role !== 'root' && target.userId !== context.user.id) return res.status(404).json({ success: false, error: 'Không tìm thấy phiên' });
    db.removeSessionById(req.params.id);
    terminalRegistry.disconnectSession(target.tokenHash, 'session revoked');
    auditRequest(req, { category: 'security', action: 'session_revoke', event: 'Session revoked', level: 'warning', metadata: { sessionId: req.params.id } });
    return res.json({ success: true });
  });

  expressApp.delete('/api/security/sessions', (req, res) => {
    const context = authContext(req); if (!context) return res.status(401).json({ success: false, error: 'Unauthorized' });
    const currentToken = sessionToken(req); const info = requestInfo(req);
    if (context.user.role === 'root') { db.clearSessions(); db.addSession(currentToken, context.user.id, info.ip, info.userAgent); terminalRegistry.disconnectAll('all sessions revoked', context.session.tokenHash); }
    else { db.clearUserSessions(context.user.id); db.addSession(currentToken, context.user.id, info.ip, info.userAgent); terminalRegistry.disconnectUser(context.user.id, 'all sessions revoked', context.session.tokenHash); }
    auditRequest(req, { category: 'security', action: 'sessions_revoke_others', event: 'All other sessions revoked', level: 'warning' });
    return res.json({ success: true });
  });

  expressApp.get('/api/users', (req, res) => {
    if (!requireRole(req, res, 'root')) return;
    return res.json({ success: true, users: db.getUsers().map((user: StoredUser) => ({ id: user.id, username: user.username, role: user.role, enabled: user.enabled, twoFactorEnabled: Boolean(user.totpSecret), createdAt: user.createdAt, sessions: db.getSessions().filter((session: StoredSession) => session.userId === user.id).length })) });
  });

  expressApp.post('/api/users/:id/2fa/reset', async (req, res) => {
    const context = requireRole(req, res, 'root'); if (!context) return;
    const user = db.getUserById(req.params.id);
    if (!user) return res.status(404).json({ success: false, error: 'Không tìm thấy user' });
    if (user.id === context.user.id) return res.status(400).json({ success: false, error: 'Hãy quản lý 2FA của chính bạn trong phần Xác Thực Hai Lớp' });
    if (!user.totpSecret && !user.pendingTotpSecret) return res.status(400).json({ success: false, error: 'Tài khoản chưa bật 2FA' });
    const rateKey = `2fa-admin-reset:${requestInfo(req).ip}`;
    if (!checkRateLimit(rateKey)) return res.status(429).json({ success: false, error: 'Quá nhiều lần thử. Vui lòng đợi 15 phút.' });
    try {
      if (!await verifyPassword(req.body?.password, context.user) || context.user.totpSecret && !await verifySecondFactor(req.body?.code, context.user)) {
        auditRequest(req, { category: 'security', action: 'user_2fa_reset', event: 'User 2FA reset failed', level: 'warning', result: 'failure', metadata: { target: user.username } });
        return res.status(401).json({ success: false, error: 'Mật khẩu hoặc mã xác thực của root không đúng' });
      }
      delete user.totpSecret; delete user.pendingTotpSecret; delete user.recoveryCodes; db.saveUser(user);
      db.clearUserSessions(user.id);
      terminalRegistry.disconnectUser(user.id, '2FA reset');
      resetRateLimit(rateKey);
      auditRequest(req, { category: 'security', action: 'user_2fa_reset', event: 'User 2FA reset by root', level: 'critical', metadata: { target: user.username } });
      return res.json({ success: true });
    } catch (error: any) { return res.status(error.status || 500).json({ success: false, error: error.message }); }
  });

  expressApp.post('/api/users', async (req, res) => {
    const context = requireRole(req, res, 'root'); if (!context) return;
    const username = String(req.body?.username || '').trim(); const password = String(req.body?.password || ''); const role = req.body?.role as Role;
    if (!/^[a-zA-Z0-9_.-]{3,32}$/.test(username) || password.length < 12 || !['viewer', 'operator', 'admin', 'root'].includes(role)) return res.status(400).json({ success: false, error: 'Username, mật khẩu hoặc vai trò không hợp lệ' });
    if (db.getUserByName(username)) return res.status(409).json({ success: false, error: 'Username đã tồn tại' });
    const user: StoredUser = { id: crypto.randomUUID(), username, passwordHash: await argon2.hash(password, { type: argon2.argon2id }), role, enabled: true, createdAt: Date.now() };
    db.saveUser(user); auditRequest(req, { category: 'security', action: 'user_create', event: 'User created', level: 'critical', metadata: { target: username, role } });
    return res.status(201).json({ success: true });
  });

  expressApp.patch('/api/users/:id', async (req, res) => {
    const context = requireRole(req, res, 'root'); if (!context) return;
    const user = db.getUserById(req.params.id); if (!user) return res.status(404).json({ success: false, error: 'Không tìm thấy user' });
    if (user.id === 'root' && (req.body.role && req.body.role !== 'root' || req.body.enabled === false)) return res.status(400).json({ success: false, error: 'Không thể khóa hoặc hạ quyền tài khoản root' });
    const previousRole = user.role;
    if (req.body.role !== undefined) { if (!['viewer', 'operator', 'admin', 'root'].includes(req.body.role)) return res.status(400).json({ success: false, error: 'Vai trò không hợp lệ' }); user.role = req.body.role; }
    if (req.body.enabled !== undefined) user.enabled = Boolean(req.body.enabled);
    const passwordChanged = req.body.password !== undefined;
    if (passwordChanged) { if (String(req.body.password).length < 12) return res.status(400).json({ success: false, error: 'Mật khẩu phải có ít nhất 12 ký tự' }); user.passwordHash = await argon2.hash(String(req.body.password), { type: argon2.argon2id }); }
    db.saveUser(user); auditRequest(req, { category: 'security', action: 'user_update', event: 'User updated', level: 'critical', metadata: { target: user.username, role: user.role, enabled: user.enabled } });
    if (passwordChanged || !user.enabled) db.clearUserSessions(user.id);
    const disconnectReason = user.role !== previousRole ? 'role changed' : !user.enabled ? 'user disabled' : passwordChanged ? 'password reset' : undefined;
    if (disconnectReason) terminalRegistry.disconnectUser(user.id, disconnectReason);
    return res.json({ success: true });
  });

  expressApp.delete('/api/users/:id', (req, res) => {
    if (!requireRole(req, res, 'root')) return;
    const user = db.getUserById(req.params.id); if (!user) return res.status(404).json({ success: false, error: 'Không tìm thấy user' });
    if (user.id === 'root') return res.status(400).json({ success: false, error: 'Không thể xóa tài khoản root' });
    terminalRegistry.disconnectUser(user.id, 'user deleted'); db.deleteUser(user.id); auditRequest(req, { category: 'security', action: 'user_delete', event: 'User deleted', level: 'critical', metadata: { target: user.username } });
    return res.json({ success: true });
  });

  expressApp.get('/api/system/services', async (req, res) => {
    if (!requireCapability(req, res, 'system:manage')) return;
    try {
      const { stdout } = await runSystemCommand('systemctl', ['list-units', '--type=service', '--all', '--no-legend', '--no-pager', '--plain']);
      const services = stdout.split(/\r?\n/).filter(Boolean).map(line => {
        line = line.replace(/^\s*[●*]\s*/, '');
        const match = /^\s*(\S+)\s+(\S+)\s+(\S+)\s+(\S+)\s+(.*)$/.exec(line);
        return match ? { unit: match[1], load: match[2], active: match[3], sub: match[4], description: match[5] } : null;
      }).filter(Boolean).slice(0, 1000);
      return res.json({ success: true, services });
    } catch (error: any) { return res.status(error.status || 500).json({ success: false, error: error.message }); }
  });

  expressApp.get('/api/system/services/:unit/logs', async (req, res) => {
    if (!requireCapability(req, res, 'system:manage')) return;
    if (!validUnitName(req.params.unit)) return res.status(400).json({ success: false, error: 'Tên service không hợp lệ' });
    try {
      const lines = Math.min(500, Math.max(10, Number(req.query.lines) || 100));
      const { stdout } = await runSystemCommand('journalctl', ['-u', req.params.unit, '-n', String(lines), '--no-pager', '--output=short-iso'], 20_000);
      return res.json({ success: true, unit: req.params.unit, logs: stdout });
    } catch (error: any) { return res.status(error.status || 500).json({ success: false, error: error.message }); }
  });

  expressApp.post('/api/system/services/:unit/action', async (req, res) => {
    const context = requireCapability(req, res, 'system:manage'); if (!context) return;
    if (!hasStepUp(req)) return res.status(428).json({ success: false, code: 'STEP_UP_REQUIRED', error: 'Điều khiển service yêu cầu xác nhận lại danh tính' });
    const action = req.body?.action; if (!validUnitName(req.params.unit) || !['start', 'stop', 'restart', 'enable', 'disable'].includes(action)) return res.status(400).json({ success: false, error: 'Service hoặc hành động không hợp lệ' });
    if (['stop', 'disable'].includes(action) && context.user.role !== 'root') return res.status(403).json({ success: false, error: 'Chỉ root được dừng hoặc disable service' });
    try {
      await runSystemCommand('systemctl', [action, req.params.unit], 30_000);
      auditRequest(req, { category: 'system', action: `service_${action}`, event: `Service ${action}: ${req.params.unit}`, level: ['stop', 'disable'].includes(action) ? 'critical' : 'warning', metadata: { unit: req.params.unit } });
      return res.json({ success: true });
    } catch (error: any) { auditRequest(req, { category: 'system', action: `service_${action}`, event: `Service action failed: ${req.params.unit}`, level: 'critical', result: 'failure', metadata: { unit: req.params.unit, error: error.message } }); return res.status(error.status || 500).json({ success: false, error: error.message }); }
  });

  expressApp.get('/api/system/processes', async (req, res) => {
    const context = requireCapability(req, res, 'system:manage'); if (!context) return;
    try {
      const { stdout } = await runSystemCommand('ps', ['-eo', 'pid=,ppid=,user=,%cpu=,%mem=,rss=,etime=,args=', '--sort=-%cpu']);
      const processes = stdout.split(/\r?\n/).filter(Boolean).slice(0, 500).map(line => {
        const match = /^\s*(\d+)\s+(\d+)\s+(\S+)\s+(\S+)\s+(\S+)\s+(\d+)\s+(\S+)\s+(.*)$/.exec(line);
        return match ? { pid: Number(match[1]), ppid: Number(match[2]), user: match[3], cpu: Number(match[4]), memory: Number(match[5]), rssKB: Number(match[6]), elapsed: match[7], command: match[8] } : null;
      }).filter(Boolean);
      return res.json({ success: true, processes });
    } catch (error: any) { return res.status(error.status || 500).json({ success: false, error: error.message }); }
  });

  expressApp.post('/api/system/processes/:pid/signal', async (req, res) => {
    const context = requireCapability(req, res, 'system:manage'); if (!context) return;
    if (!hasStepUp(req)) return res.status(428).json({ success: false, code: 'STEP_UP_REQUIRED', error: 'Gửi signal yêu cầu xác nhận lại danh tính' });
    const pid = Number(req.params.pid); const signal = req.body?.signal;
    if (!Number.isInteger(pid) || pid <= 1 || pid === process.pid || !['SIGTERM', 'SIGKILL'].includes(signal)) return res.status(400).json({ success: false, error: 'PID hoặc signal không hợp lệ' });
    if (signal === 'SIGKILL' && context.user.role !== 'root') return res.status(403).json({ success: false, error: 'Chỉ root được gửi SIGKILL' });
    try {
      process.kill(pid, signal); auditRequest(req, { category: 'system', action: 'process_signal', event: `${signal} sent to process ${pid}`, level: signal === 'SIGKILL' ? 'critical' : 'warning', metadata: { pid, signal } }); return res.json({ success: true });
    } catch (error: any) { auditRequest(req, { category: 'system', action: 'process_signal', event: `Failed to signal process ${pid}`, level: 'critical', result: 'failure', metadata: { pid, signal, error: error.message } }); return res.status(error.code === 'ESRCH' ? 404 : 500).json({ success: false, error: error.message }); }
  });

  expressApp.use('/api/files', createFileManagerRouter({
    hasSession,
    sessionRole,
    sessionUserId: token => { const session = db.getSession(token); return session?.userId || null; },
    hasStepUp,
    consumePreviewTicket,
    log: async (event, ip, details) => audit({ category: 'file', action: details?.action || event.split(':', 1)[0].slice(0, 80), event, level: details?.level || (/xóa|metadata|quyền/i.test(event) ? 'warning' : 'info'), result: details?.result || 'success', ip, metadata: details?.metadata }),
    rootDir: FILE_MANAGER_ROOT,
    trashDir: FILE_MANAGER_TRASH_DIR,
    directDeletePaths: FILE_MANAGER_DIRECT_DELETE_PATHS,
    deleteJobStore: db,
    deletionMetrics: { record: event => { if (event.durationMs || !event.orphaned) { fileDeletionMetrics.total++; if (!event.success) fileDeletionMetrics.failed++; fileDeletionMetrics.totalDurationMs += event.durationMs; } fileDeletionMetrics.orphans += event.orphaned || 0; }, queueDepth: value => { fileDeletionMetrics.queueDepth = value; } },
    alert: (event, details) => jobManager.sendOperationalAlert(event, details),
    previewFrameAncestor: (runtimeConfig.frontendOrigin ? runtimeConfig.frontendOrigin.split(',').join(' ') : "'self'"),
    onlyOffice
  }));

  expressApp.use('/api/sqlite', createSqliteManagerRouter({
    authorize: (req, res, minimum) => Boolean(requireCapability(req, res, minimum === 'root' ? 'sqlite:dangerous' : 'sqlite:manage')),
    hasStepUp,
    rootDir: SQLITE_MANAGER_ROOT,
    browserRoot: SQLITE_BROWSER_ROOT,
    backupDir: SQLITE_BACKUP_DIR,
    protectedFiles: [DB_FILE],
    log: (req, action, event, metadata) => auditRequest(req, { category: 'database', action, event, level: action === 'sqlite_query' ? 'info' : 'warning', metadata })
  }));

  expressApp.use('/api/jobs', createOperationsRouter({
    manager: jobManager,
    deletionJobs: db,
    authorize: (req, res, minimum) => requireCapability(req, res, minimum === 'root' ? 'sqlite:dangerous' : 'jobs:manage'),
    log: (req, action, metadata) => auditRequest(req, { category: 'operations', action, event: action === 'job_create' ? 'Background job created' : 'Background job cancellation requested', level: 'warning', metadata })
  }));

  // --- Socket.io Terminal Implementation ---

  io.use((socket, nextFn) => {
    const ticket = socket.handshake.auth?.ticket;
      const ticketEntry = typeof ticket === 'string' ? consumeSocketTicket(ticket) : null;
      const session = ticketEntry ? db.getSessionByHash(ticketEntry.sessionHash) : undefined;
      const user: StoredUser | undefined = session && session.userId === ticketEntry?.userId ? db.getUserById(session.userId) : undefined;
      if (session && user?.enabled && isRole(user.role) && hasCapability(user.role, 'terminal:use')) {
        socket.data.user = { id: user.id, username: user.username, role: user.role };
        socket.data.sessionHash = session.tokenHash;
        return nextFn();
      }
    console.log('[SOCKET] Rejecting unauthenticated socket connection attempt.');
    return nextFn(new Error('Authentication failed: Invalid terminal session token'));
  });

  io.on('connection', async (socket) => {
    const clientIp = socket.handshake.address || '127.0.0.1';
    console.log(`[SOCKET] User connected to terminal session. Socket ID: ${socket.id} | IP: ${clientIp}`);
    
    audit({ category: 'terminal', action: 'connect', event: 'Terminal process spawned', ip: clientIp, sessionId: socket.id, metadata: { username: socket.data.user?.username } });

    // Spawn shell process. On Windows: cmd.exe. On POSIX: bash or sh.
    const isWin = os.platform() === 'win32';
    const shellExec = isWin ? 'cmd.exe' : '/bin/bash';
    const args = isWin ? [] : ['-i']; // Interactive mode to force bash prompt
    let terminalCwd = process.cwd();
    let requestedCwd = socket.handshake.auth?.cwd ?? socket.handshake.query?.cwd;
    if (requestedCwd == null) {
      const defaultCwdRow = await db.get('SELECT value FROM terminal_settings WHERE key = ?', 'default_terminal_cwd');
      requestedCwd = defaultCwdRow?.value || undefined;
    }
    if (typeof requestedCwd === 'string') {
      const candidate = path.resolve(FILE_MANAGER_ROOT, requestedCwd.replace(/^[/\\]+/, ''));
      const relativeCandidate = path.relative(FILE_MANAGER_ROOT, candidate);
      try {
        if (!relativeCandidate.startsWith('..' + path.sep) && relativeCandidate !== '..' && !path.isAbsolute(relativeCandidate) && (await fs.promises.stat(candidate)).isDirectory()) terminalCwd = candidate;
        else throw new Error('CWD is not a directory');
      } catch {
        socket.emit('output', '\r\n\x1b[33m[SYSTEM] Requested working directory is invalid; using the server default.\x1b[0m\r\n');
      }
    }

    let shell: pty.IPty | null = null;
    let commandBuffer = '';
    let acceptingCommandInput = false;
    const registered = terminalRegistry.register({
      id: socket.id,
      userId: socket.data.user.id,
      sessionHash: socket.data.sessionHash,
      disconnect: reason => {
        socket.emit('output', `\r\n\x1b[33m[SYSTEM] Terminal closed: ${reason}.\x1b[0m\r\n`);
        socket.disconnect(true);
      }
    });
    if (!registered) {
      socket.emit('output', '\r\n\x1b[31;1m[SYSTEM] Terminal session limit reached.\x1b[0m\r\n');
      socket.disconnect(true);
      return;
    }

    try {
      const requestedCols = Number(socket.handshake.auth?.cols);
      const requestedRows = Number(socket.handshake.auth?.rows);
      shell = pty.spawn(shellExec, args, {
        name: 'xterm-256color',
        cols: Number.isInteger(requestedCols) ? Math.max(2, Math.min(requestedCols, 500)) : 80,
        rows: Number.isInteger(requestedRows) ? Math.max(1, Math.min(requestedRows, 200)) : 24,
        cwd: terminalCwd,
        env: {
          ...process.env,
          TERM: 'xterm-256color',
          COLORTERM: 'truecolor',
          LANG: process.env.TERMINAL_LANG || process.env.LANG || 'C.UTF-8'
        }
      });
    } catch (err: any) {
      console.error('[SPAWN ERROR] Failed to spawn bash child process:', err);
      socket.emit('output', `\r\n\x1b[31;1m[SYSTEM ERROR] Failed to spawn local shell process: ${err.message}\x1b[0m\r\n`);
      socket.disconnect();
      return;
    }

    // Stream shell output back to frontend
    shell.onData((data) => {
      socket.emit('output', data);
      if (/(?:^|[\r\n])[^\r\n]*[#$]\s$/.test(data)) acceptingCommandInput = true;
    });

    // Handle clean close from the shell itself
    shell.onExit(async ({ exitCode }) => {
      console.log(`[SHELL] Shell process exited with code ${exitCode}. Socket ID: ${socket.id}`);
      socket.emit('output', `\r\n\r\n\x1b[33m[SHELL EXIT] Terminal process exited (code ${exitCode}). Closing connection...\x1b[0m\r\n`);
      audit({ category: 'terminal', action: 'exit', event: `Terminal shell exited with code ${exitCode}`, level: exitCode === 0 ? 'info' : 'warning', result: exitCode === 0 ? 'success' : 'failure', ip: clientIp, sessionId: socket.id, metadata: { exitCode } });
      socket.disconnect();
    });

    // Handle inputs from frontend
    socket.on('input', (data: string) => {
      if (typeof data !== 'string' || Buffer.byteLength(data, 'utf8') > 64 * 1024) {
        terminalRegistry.disconnectTerminal(socket.id, 'invalid input packet');
        return;
      }
      terminalRegistry.touch(socket.id);
      for (const char of acceptingCommandInput ? data : '') {
        if (char === '\r' || char === '\n') {
          const command = commandBuffer.trim(); commandBuffer = '';
          if (command) audit({ category: 'terminal', action: 'command', event: 'Terminal command executed', ip: clientIp, sessionId: socket.id, metadata: { command: redactCommand(command), cwd: terminalCwd } });
          acceptingCommandInput = false;
        } else if (char === '\u007f') commandBuffer = commandBuffer.slice(0, -1);
        else if (char >= ' ' && commandBuffer.length < 2000) commandBuffer += char;
      }
      shell?.write(data);
    });

    socket.on('resize', (payload: unknown) => {
      if (!payload || typeof payload !== 'object') return;
      const { cols, rows } = payload as { cols?: unknown; rows?: unknown };
      if (!shell || !Number.isInteger(cols) || !Number.isInteger(rows)) return;
      shell.resize(Math.max(2, Math.min(cols as number, 500)), Math.max(1, Math.min(rows as number, 200)));
    });

    // Handle disconnect (CRITICAL security & cleanup step!)
    socket.on('disconnect', async () => {
      terminalRegistry.remove(socket.id);
      console.log(`[SOCKET] Socket disconnected. Forcefully killing active shell process: ${socket.id}`);
      
      if (shell) {
        try {
          // Send SIGKILL immediately to terminate shell process & avoid resource leakage
          shell.kill();
          console.log(`[CLEANUP] Successfully killed terminal shell process for Socket ID ${socket.id}`);
        } catch (err) {
          console.error(`[CLEANUP ERROR] Failed to kill terminal process for Socket ID ${socket.id}:`, err);
        }
        shell = null;
      }
      
      audit({ category: 'terminal', action: 'disconnect', event: 'Terminal session disconnected and process killed', ip: clientIp, sessionId: socket.id });
    });
  });


  // --- Next.js Pages routing fallback ---
  if (handle) {
    expressApp.all(/.*/, (req, res) => handle(req, res));
  }

  const port = backendOnly ? Number(process.env.BACKEND_PORT) || 3001 : Number(process.env.PORT) || 3000;
  httpServer.listen(port, () => {
    const mode = backendOnly ? 'Backend-only' : 'Full-stack Web Terminal';
    console.log(`> ${mode} server running on port ${port}`);
  });

  let shutdownPromise: Promise<void> | undefined;
  const shutdown = () => {
    if (shutdownPromise) return shutdownPromise;
    const fallback = setTimeout(() => process.exit(1), 10_000);
    fallback.unref();
    shutdownPromise = (async () => {
      clearInterval(auditPruneTimer);
      clearInterval(quickSharePruneTimer);
      terminalRegistry.disconnectAll('server shutdown');
      const listenerClosed = new Promise<void>((resolve, reject) => httpServer.close(error => error && (error as NodeJS.ErrnoException).code !== 'ERR_SERVER_NOT_RUNNING' ? reject(error) : resolve()));
      const results = await Promise.allSettled([
        listenerClosed,
        new Promise<void>(resolve => io.close(() => resolve())),
        jobManager.close()
      ]);
      let databaseError: unknown;
      try { db.close(); } catch (error) { databaseError = error; }
      clearTimeout(fallback);
      const errors = results.filter((result): result is PromiseRejectedResult => result.status === 'rejected').map(result => result.reason);
      if (databaseError) errors.push(databaseError);
      if (errors.length) throw new AggregateError(errors, 'One or more resources failed to close');
    })().catch(error => {
      console.error('[SHUTDOWN ERROR]', error);
      process.exitCode = 1;
    });
    return shutdownPromise;
  };
  process.once('SIGINT', () => { void shutdown(); });
  process.once('SIGTERM', () => { void shutdown(); });
}

startServer().catch((err) => {
  console.error('[STARTUP ERROR]', err);
  process.exitCode = 1;
});
