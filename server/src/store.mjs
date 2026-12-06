import { randomBytes, randomUUID } from 'node:crypto';
import * as fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { OVERVIEW_DATA, PROJECTS_DATA, WORKSHOP_DATA, SURVEY_INSIGHTS_DATA } from './seed-data.mjs';

export const inquiryTypes = Object.freeze(['government_enterprise', 'university_coop', 'student_join']);
const documents = { overview: OVERVIEW_DATA, workshop: WORKSHOP_DATA, survey_insights: SURVEY_INSIGHTS_DATA };
const writes = new Map();
const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

function newInquiry(input, hasCode) {
  const createdAt = new Date().toISOString();
  const date = createdAt.slice(0, 10).replaceAll('-', '');
  let referenceCode;
  do {
    const suffix = Array.from(randomBytes(4), byte => alphabet[byte % alphabet.length]).join('');
    referenceCode = `ORD-${date}-${suffix}`;
  } while (hasCode(referenceCode));
  const { inquiryType, name, contact, message, organization = null, email = null, projectScope = null } = input;
  return { id: randomUUID(), referenceCode, createdAt, inquiryType, name, contact, message, organization, email, projectScope };
}

function summary(counts) {
  const categories = Object.fromEntries(inquiryTypes.map(type => [type, 0]));
  for (const { inquiryType, count } of counts) categories[inquiryType] = count;
  return { totalReceived: Object.values(categories).reduce((a, b) => a + b, 0), responseSlaHours: 24, categories };
}

function sqliteStore(DatabaseSync, filename) {
  const db = new DatabaseSync(filename);
  try {
    db.exec(`
      PRAGMA busy_timeout=5000;
      PRAGMA journal_mode=WAL;
      PRAGMA synchronous=NORMAL;
      PRAGMA foreign_keys=ON;
      BEGIN IMMEDIATE;
      CREATE TABLE IF NOT EXISTS site_documents (key TEXT PRIMARY KEY, content TEXT NOT NULL);
      CREATE TABLE IF NOT EXISTS projects (slug TEXT PRIMARY KEY, category TEXT NOT NULL COLLATE NOCASE, indexCode TEXT NOT NULL, content TEXT NOT NULL);
      CREATE TABLE IF NOT EXISTS inquiries (
        id TEXT PRIMARY KEY, referenceCode TEXT UNIQUE NOT NULL, createdAt TEXT NOT NULL, inquiryType TEXT NOT NULL,
        name TEXT NOT NULL, contact TEXT NOT NULL, message TEXT NOT NULL, organization TEXT, email TEXT, projectScope TEXT
      );
      CREATE INDEX IF NOT EXISTS inquiries_by_date ON inquiries(createdAt DESC);
      DELETE FROM projects;
    `);
    const putDoc = db.prepare('INSERT INTO site_documents VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET content=excluded.content');
    for (const [key, value] of Object.entries(documents)) putDoc.run(key, JSON.stringify(value));
    const putProject = db.prepare('INSERT INTO projects VALUES (?, ?, ?, ?)');
    for (const p of PROJECTS_DATA) putProject.run(p.slug, p.category, p.indexCode, JSON.stringify(p));
    db.exec('COMMIT');
  } catch (error) {
    db.close();
    throw error;
  }

  const readDoc = db.prepare('SELECT content FROM site_documents WHERE key=?');
  const byCode = db.prepare('SELECT 1 FROM inquiries WHERE referenceCode=?');
  const insert = db.prepare(`INSERT INTO inquiries(id, referenceCode, createdAt, inquiryType, name, contact, message, organization, email, projectScope)
    VALUES ($id, $referenceCode, $createdAt, $inquiryType, $name, $contact, $message, $organization, $email, $projectScope)`);
  let open = true;
  return {
    storageEngine: 'node:sqlite',
    getOverview: () => JSON.parse(readDoc.get('overview').content),
    getWorkshop: () => JSON.parse(readDoc.get('workshop').content),
    getSurveyInsights: () => JSON.parse(readDoc.get('survey_insights').content),
    listProjects({ category = '' } = {}) {
      const filter = category.toLowerCase();
      const rows = db.prepare("SELECT content FROM projects WHERE ? IN ('','all') OR category=? ORDER BY indexCode").all(filter, filter);
      return rows.map(row => JSON.parse(row.content));
    },
    getProjectBySlug(slug) {
      const row = db.prepare('SELECT content FROM projects WHERE slug=?').get(slug);
      return row ? JSON.parse(row.content) : null;
    },
    createInquiry(input) {
      db.exec('BEGIN IMMEDIATE');
      try {
        const record = newInquiry(input, code => byCode.get(code));
        insert.run(record);
        db.exec('COMMIT');
        return record;
      } catch (error) {
        try { db.exec('ROLLBACK'); } catch { /* Preserve the original write error. */ }
        throw error;
      }
    },
    getInquiriesSummary() {
      return summary(db.prepare('SELECT inquiryType, count(*) AS count FROM inquiries GROUP BY inquiryType').all());
    },
    listAdminInquiries({ limit = 50, offset = 0, inquiryType = '' } = {}) {
      const where = inquiryType ? ' WHERE inquiryType=?' : '';
      const params = inquiryType ? [inquiryType] : [];
      db.exec('BEGIN');
      try {
        const { total } = db.prepare('SELECT count(*) AS total FROM inquiries' + where).get(...params);
        const items = db.prepare('SELECT * FROM inquiries' + where + ' ORDER BY createdAt DESC, rowid DESC LIMIT ? OFFSET ?').all(...params, limit, offset);
        db.exec('COMMIT');
        return { total, items };
      } catch (error) {
        db.exec('ROLLBACK');
        throw error;
      }
    },
    close() {
      if (!open) return;
      open = false;
      db.close();
    },
  };
}

async function readArchive(filename) {
  let bytes;
  try {
    bytes = await fs.readFile(filename);
  } catch (error) {
    if (error.code === 'ENOENT') return { version: 1, inquiries: [] };
    throw error;
  }
  let archive;
  // JSON.parse errors can include a fragment of the private archive.
  const invalid = () => Object.assign(new Error('Invalid inquiry archive'), { code: 'INVALID_ARCHIVE' });
  try { archive = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(bytes)); }
  catch { throw invalid(); }
  if (archive?.version !== 1 || !Array.isArray(archive.inquiries)) throw invalid();
  const ids = new Set();
  const codes = new Set();
  for (const row of archive.inquiries) {
    if (!inquiryTypes.includes(row?.inquiryType) ||
        !['id', 'referenceCode', 'createdAt', 'name', 'contact', 'message'].every(key => typeof row[key] === 'string' && row[key]) ||
        !Number.isFinite(Date.parse(row.createdAt)) || ids.has(row.id) || codes.has(row.referenceCode) ||
        !['organization', 'email', 'projectScope'].every(key => row[key] == null || typeof row[key] === 'string')) throw invalid();
    ids.add(row.id);
    codes.add(row.referenceCode);
  }
  return archive;
}

async function jsonStore(filename) {
  await readArchive(filename);
  async function append(input) {
    const archive = await readArchive(filename);
    const record = newInquiry(input, code => archive.inquiries.some(row => row.referenceCode === code));
    archive.inquiries.push(record);
    const temp = `${filename}.${process.pid}.${randomUUID()}.tmp`;
    const file = await fs.open(temp, 'wx', 0o600);
    try {
      try {
        await file.writeFile(JSON.stringify(archive, null, 2) + '\n');
        await file.sync();
      } finally {
        await file.close();
      }
      await fs.rename(temp, filename);
    } finally {
      await fs.rm(temp, { force: true });
    }
    return record;
  }
  return {
    storageEngine: 'json-atomic',
    getOverview: () => structuredClone(OVERVIEW_DATA),
    getWorkshop: () => structuredClone(WORKSHOP_DATA),
    getSurveyInsights: () => structuredClone(SURVEY_INSIGHTS_DATA),
    getProjectBySlug: slug => structuredClone(PROJECTS_DATA.find(p => p.slug === slug) ?? null),
    listProjects({ category = '' } = {}) {
      const filter = category.toLowerCase();
      return structuredClone(PROJECTS_DATA.filter(p => !filter || filter === 'all' || p.category === filter));
    },
    async createInquiry(input) {
      const previous = writes.get(filename) ?? Promise.resolve();
      const next = previous.catch(() => {}).then(() => append(input));
      writes.set(filename, next);
      try { return await next; }
      finally { if (writes.get(filename) === next) writes.delete(filename); }
    },
    async getInquiriesSummary() {
      const { inquiries } = await readArchive(filename);
      return summary(inquiryTypes.map(inquiryType => ({ inquiryType, count: inquiries.filter(row => row.inquiryType === inquiryType).length })));
    },
    async listAdminInquiries({ limit = 50, offset = 0, inquiryType } = {}) {
      const { inquiries } = await readArchive(filename);
      const rows = inquiries.reverse().filter(row => !inquiryType || row.inquiryType === inquiryType);
      rows.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
      return { total: rows.length, items: rows.slice(offset, offset + limit) };
    },
    async close() { await writes.get(filename); },
  };
}

async function restrictExistingFile(filename) {
  try { await fs.chmod(filename, 0o600); }
  catch (error) { if (error.code !== 'ENOENT') throw error; }
}

export async function createStore(options = {}) {
  const location = path.resolve(options.dataDir || process.env.DATA_DIR || fileURLToPath(new URL('../data', import.meta.url)));
  const database = /\.(sqlite|db)$/i.test(location) ? location : path.join(location, 'ordior.sqlite');
  const dir = path.dirname(database);
  await fs.mkdir(dir, { recursive: true, mode: 0o700 });
  if (!options.forceJsonFallback) {
    let sqlite;
    try { sqlite = await import('node:sqlite'); }
    catch (error) {
      if (!['ERR_UNKNOWN_BUILTIN_MODULE', 'ERR_MODULE_NOT_FOUND', 'ERR_DLOPEN_FAILED'].includes(error.code)) throw error;
    }
    if (sqlite) {
      // SQLite uses the main file's mode when creating journal sidecars.
      try {
        const file = await fs.open(database, 'wx', 0o600);
        await file.close();
      } catch (error) {
        if (error.code !== 'EEXIST') throw error;
        await fs.chmod(database, 0o600);
      }
      await Promise.all(['-wal', '-shm', '-journal'].map(suffix => restrictExistingFile(database + suffix)));
      return sqliteStore(sqlite.DatabaseSync, database);
    }
  }
  const archive = path.join(dir, 'inquiries.json');
  await restrictExistingFile(archive);
  return jsonStore(archive);
}
