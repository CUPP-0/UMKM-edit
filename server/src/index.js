import { jwtSecret } from './config.js';
import { pool } from './db.js';
import { app } from './app.js';
import { startAdminDigestScheduler } from './services/admin-digest.js';
import { ensureAdmin } from './services/adminAccount.js';
import { validateOwnerDataKey } from './services/privateOwnerData.js';

function describeDatabaseError(error) {
  const code = String(error?.code ?? '');
  if (code === 'ECONNREFUSED') {
    return 'Database PostgreSQL tidak terhubung: koneksi ditolak. Pastikan service database aktif dan host/port di DATABASE_URL benar.';
  }
  if (code === 'ENOTFOUND' || code === 'EAI_AGAIN') {
    return 'Database PostgreSQL tidak ditemukan: hostname di DATABASE_URL tidak bisa di-resolve. Periksa host database dan koneksi internet/DNS.';
  }
  if (code === 'ETIMEDOUT' || code === 'ECONNRESET') {
    return 'Koneksi ke database PostgreSQL timeout atau terputus. Periksa jaringan, firewall, dan konfigurasi database.';
  }
  if (code === '28P01') {
    return 'Autentikasi database PostgreSQL gagal. Periksa username dan password di DATABASE_URL.';
  }
  if (code === '3D000') {
    return 'Database PostgreSQL tidak ditemukan. Periksa nama database di DATABASE_URL.';
  }
  if (code === '42P01' || code === '42703') {
    return 'Koneksi database berhasil, tetapi skema/tabel belum sesuai. Jalankan npm run db:push.';
  }
  return `Database PostgreSQL gagal diakses${code ? ` (${code})` : ''}: ${error?.message ?? 'Kesalahan tidak diketahui'}`;
}

// Tangkap error koneksi yang terjadi setelah pool berhasil dibuat.
pool.on('error', (error) => {
  console.error('[DATABASE] Koneksi PostgreSQL bermasalah:', describeDatabaseError(error));
});

try {
  jwtSecret();
  validateOwnerDataKey();

  console.log('[DATABASE] Memeriksa koneksi PostgreSQL...');
  await pool.query('SELECT 1');
  console.log('[DATABASE] Database PostgreSQL berhasil terhubung.');

  await pool.query('SELECT email, email_verified_at, token_version, consent_at, consent_version FROM users LIMIT 0');
  await pool.query('SELECT id FROM platform_settings LIMIT 0');
  await pool.query('SELECT owner_face_doc, owner_address, owner_birth_date, owner_nik FROM businesses LIMIT 0');
  // admin dari ADMIN_* dibuat otomatis saat server menyala agar bisa langsung masuk tanpa langkah seeder terpisah
  if (process.env.ADMIN_EMAIL) {
    const seeded = await ensureAdmin(pool);
    if (seeded.status !== 'exists') console.log(`Akun admin ${seeded.status === 'created' ? 'dibuat' : 'diperbarui'}: ${seeded.email}`);
  }
  const { rows: [admins] } = await pool.query("SELECT count(*)::int AS n FROM users WHERE role = 'admin'");
  if (admins.n === 0) console.warn('Belum ada akun admin. Isi ADMIN_* di server/.env lalu jalankan npm run db:seed-admin.');
  const port = Number(process.env.PORT ?? 5000);
  if (!Number.isInteger(port) || port < 1 || port > 65535) throw new Error('PORT harus 1–65535.');
  const stopDigest = startAdminDigestScheduler();
  const server = app.listen(port, () => console.log(`PesanLokal API siap di port ${port}`));
  server.on('close', stopDigest);
} catch (error) {
  const code = String(error?.code ?? '');
  const isDatabaseError = Boolean(code) && !code.startsWith('ADMIN_SEED');
  console.error(
    isDatabaseError
      ? `[DATABASE] ${describeDatabaseError(error)}`
      : 'PesanLokal API gagal dimulai:',
    isDatabaseError ? '' : ['42P01', '42703'].includes(code)
      ? 'Skema belum tersedia. Jalankan npm run db:push.'
      : code.startsWith('ADMIN_SEED') ? error.message : code || error.message,
  );
  process.exitCode = 1;
  await pool.end();
}
