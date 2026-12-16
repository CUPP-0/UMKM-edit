import { createDecipheriv, createCipheriv, randomBytes } from 'node:crypto';

function keyBytes() {
  const raw = process.env.OWNER_DATA_KEY?.trim();
  if (!raw) throw new Error('OWNER_DATA_KEY belum dikonfigurasi di server.');
  const key = /^[a-f0-9]{64}$/i.test(raw) ? Buffer.from(raw, 'hex') : Buffer.from(raw, 'base64');
  if (key.length !== 32) throw new Error('OWNER_DATA_KEY harus berupa 32 byte (base64 atau 64 karakter hex).');
  return key;
}

export function validateOwnerDataKey() { keyBytes(); }

export function encryptOwnerData(value) {
  if (value == null || value === '') return null;
  if (typeof value !== 'string') throw new TypeError('Data identitas tidak valid.');
  if (value.startsWith('enc:v1:')) return value;
  const iv = randomBytes(12);
  const cipher = createCipheriv('aes-256-gcm', keyBytes(), iv);
  const encrypted = Buffer.concat([cipher.update(value, 'utf8'), cipher.final()]);
  return `enc:v1:${iv.toString('base64')}:${cipher.getAuthTag().toString('base64')}:${encrypted.toString('base64')}`;
}

export function decryptOwnerData(value) {
  if (!value) return null;
  if (!value.startsWith('enc:v1:')) return value;
  const [, , ivText, tagText, dataText] = value.split(':');
  const decipher = createDecipheriv('aes-256-gcm', keyBytes(), Buffer.from(ivText, 'base64'));
  decipher.setAuthTag(Buffer.from(tagText, 'base64'));
  return Buffer.concat([decipher.update(Buffer.from(dataText, 'base64')), decipher.final()]).toString('utf8');
}
