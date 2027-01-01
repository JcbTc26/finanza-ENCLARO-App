/*
 * FM-02 backups: one password-encrypted format, using only the browser's Web
 * Crypto (PBKDF2-SHA-256 and AES-256-GCM). The password is never stored, so a
 * forgotten one cannot be recovered. Iterations follow the OWASP Password
 * Storage Cheat Sheet figure for PBKDF2-HMAC-SHA256.
 */
import { z } from 'zod';
import { DataError, readDataset } from './migrations';
import { SCHEMA_VERSION, type Dataset } from './model';

export const ITERATIONS = 600_000;
/** Bounds for an imported file: weak ones and runaway ones are refused. */
const MIN_ITERATIONS = 100_000;
const MAX_ITERATIONS = 2_000_000;
export const MIN_PASSWORD = 8;
export const MAX_FILE = 5_000_000;

const base64 = z.string().regex(/^[A-Za-z0-9+/]+={0,2}$/);
const envelopeSchema = z.strictObject({
  format: z.literal('enclaro.manager.backup'),
  schemaVersion: z.number().int().min(1),
  exportedAt: z.string().max(40),
  kdf: z.strictObject({
    name: z.literal('PBKDF2'),
    hash: z.literal('SHA-256'),
    iterations: z.number().int().min(MIN_ITERATIONS).max(MAX_ITERATIONS),
    salt: base64,
  }),
  cipher: z.strictObject({ name: z.literal('AES-GCM'), iv: base64 }),
  data: base64,
});
type Envelope = z.infer<typeof envelopeSchema>;

const encode = (bytes: Uint8Array) => {
  let text = '';
  for (const byte of bytes) text += String.fromCharCode(byte);
  return btoa(text);
};
const decode = (text: string) =>
  Uint8Array.from(atob(text), (c) => c.charCodeAt(0));

async function key(password: string, kdf: Envelope['kdf']) {
  const material = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(password.normalize('NFC')),
    'PBKDF2',
    false,
    ['deriveKey'],
  );
  return crypto.subtle.deriveKey(
    {
      name: 'PBKDF2',
      hash: kdf.hash,
      salt: decode(kdf.salt),
      iterations: kdf.iterations,
    },
    material,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt'],
  );
}

/** The readable header is authenticated with the data, so neither can change. */
const header = (e: Omit<Envelope, 'data'>) =>
  new TextEncoder().encode(
    JSON.stringify([
      e.format,
      e.schemaVersion,
      e.exportedAt,
      e.kdf.iterations,
      e.kdf.salt,
      e.cipher.iv,
    ]),
  );

export async function createBackup(
  data: Dataset,
  password: string,
  now: Date,
): Promise<string> {
  if (password.length < MIN_PASSWORD) throw new Error('short password');
  const head: Omit<Envelope, 'data'> = {
    format: 'enclaro.manager.backup',
    schemaVersion: SCHEMA_VERSION,
    exportedAt: now.toISOString(),
    kdf: {
      name: 'PBKDF2',
      hash: 'SHA-256',
      iterations: ITERATIONS,
      salt: encode(crypto.getRandomValues(new Uint8Array(16))),
    },
    cipher: {
      name: 'AES-GCM',
      iv: encode(crypto.getRandomValues(new Uint8Array(12))),
    },
  };
  const sealed = await crypto.subtle.encrypt(
    {
      name: 'AES-GCM',
      iv: decode(head.cipher.iv),
      additionalData: header(head),
    },
    await key(password, head.kdf),
    new TextEncoder().encode(JSON.stringify(data)),
  );
  return JSON.stringify({ ...head, data: encode(new Uint8Array(sealed)) });
}

export type BackupProblem = 'format' | 'password' | 'newer' | 'invalid';
export class BackupError extends Error {
  constructor(readonly problem: BackupProblem) {
    super(problem);
  }
}

/** Reads a backup without touching anything stored. */
export async function openBackup(
  text: string,
  password: string,
): Promise<{ data: Dataset; exportedAt: string }> {
  if (text.length > MAX_FILE) throw new BackupError('format');
  let envelope: Envelope;
  try {
    envelope = envelopeSchema.parse(JSON.parse(text));
  } catch {
    throw new BackupError('format');
  }
  if (envelope.schemaVersion > SCHEMA_VERSION) throw new BackupError('newer');
  let plain: ArrayBuffer;
  try {
    plain = await crypto.subtle.decrypt(
      {
        name: 'AES-GCM',
        iv: decode(envelope.cipher.iv),
        additionalData: header(envelope),
      },
      await key(password, envelope.kdf),
      decode(envelope.data),
    );
  } catch {
    // Wrong password and altered file are indistinguishable by design.
    throw new BackupError('password');
  }
  try {
    return {
      data: readDataset(JSON.parse(new TextDecoder().decode(plain))),
      exportedAt: envelope.exportedAt,
    };
  } catch (error) {
    throw new BackupError(
      error instanceof DataError ? error.problem : 'invalid',
    );
  }
}
