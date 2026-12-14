import bcrypt from 'bcrypt';
import { PHONE_PATTERN, normalizeEmail, validEmail } from '../validators/account.js';

const SEED_LOCK = 84977211;

export function adminSeedConfig(env = process.env) {
  const name = env.ADMIN_NAME?.trim() || 'Administrator PesanLokal';
  const email = normalizeEmail(env.ADMIN_EMAIL);
  const phone = env.ADMIN_PHONE?.trim() || '081299990000';
  const password = env.ADMIN_PASSWORD ?? '';
  const problems = [];
  if (!validEmail(email)) problems.push('ADMIN_EMAIL harus email yang valid');
  if (!PHONE_PATTERN.test(phone)) problems.push('ADMIN_PHONE harus nomor HP Indonesia (08…/628…)');
  if (name.length > 100) problems.push('ADMIN_NAME maksimal 100 karakter');
  if (password.length < 12 || Buffer.byteLength(password) > 72 || !/\p{L}/u.test(password) || !/\d/.test(password)) {
    problems.push('ADMIN_PASSWORD minimal 12 karakter, memuat huruf dan angka, maksimal 72 byte');
  }
  if (problems.length) throw Object.assign(new Error(problems.join('; ')), { code: 'ADMIN_SEED_CONFIG' });
  return { name, email, phone, password };
}

// ADMIN_PASSWORD hanya digunakan saat membuat akun pertama; perubahan password dari dashboard harus tetap tersimpan.
export async function ensureAdmin(pool, env = process.env) {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    // Lock key and all parameter types are explicit to avoid PostgreSQL 42P08.
    await client.query('SELECT pg_advisory_xact_lock($1::bigint)', [SEED_LOCK]);
    const { rows: [existing] } = await client.query("SELECT id, email FROM users WHERE role = 'admin' ORDER BY id LIMIT 1");

    if (existing && !env.ADMIN_PASSWORD) {
      await client.query('COMMIT');
      return { status: 'exists', id: existing.id, email: existing.email };
    }

    if (existing) {
      const email = normalizeEmail(env.ADMIN_EMAIL);
      if (!validEmail(email)) throw Object.assign(new Error('ADMIN_EMAIL harus email yang valid'), { code: 'ADMIN_SEED_CONFIG' });
      if (existing.email !== email) {
        const { rows: [taken] } = await client.query(
          'SELECT id FROM users WHERE email = $1::varchar AND id <> $2::integer',
          [email, existing.id],
        );
        if (taken) throw Object.assign(new Error('ADMIN_EMAIL sudah dipakai akun lain. Gunakan email khusus admin.'), { code: 'ADMIN_SEED_CONFLICT' });
      }
      await client.query(
        `UPDATE users SET email = $2::varchar, email_verified_at = COALESCE(email_verified_at, NOW()), suspended_at = NULL,
           token_version = token_version + CASE WHEN email IS DISTINCT FROM $2::varchar THEN 1 ELSE 0 END
         WHERE id = $1::integer`,
        [existing.id, email],
      );
      await client.query('COMMIT');
      return { status: existing.email === email ? 'exists' : 'updated', id: existing.id, email };
    }

    const config = adminSeedConfig(env);
    const { rows: [taken] } = await client.query(
      'SELECT id FROM users WHERE email = $1::varchar OR phone = $2::varchar',
      [config.email, config.phone],
    );
    if (taken) {
      throw Object.assign(new Error('ADMIN_EMAIL atau ADMIN_PHONE sudah dipakai akun lain. Gunakan identitas khusus admin.'), { code: 'ADMIN_SEED_CONFLICT' });
    }
    const hash = await bcrypt.hash(config.password, 12);
    const { rows: [created] } = await client.query(
      `INSERT INTO users (name, phone, email, password, role, email_verified_at)
       VALUES ($1::varchar, $2::varchar, $3::varchar, $4::text, 'admin', NOW()) RETURNING id, email`,
      [config.name, config.phone, config.email, hash],
    );
    await client.query('COMMIT');
    return { status: 'created', id: created.id, email: created.email };
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
}
