import { createPool } from '../src/db/connection.js';
import { migrateDatabase } from '../src/db/migrate.js';
import { ensureAdmin } from '../src/services/adminAccount.js';

const url = process.env.MIGRATION_DATABASE_URL || process.env.DATABASE_URL;
let pool;
try {
  if (url && /pooler\.supabase\.com:6543(?:[/?]|$)/i.test(url)) {
    console.error('Untuk migrasi, isi MIGRATION_DATABASE_URL dengan direct connection atau Session pooler (port 5432).');
    process.exitCode = 1;
  } else {
    pool = createPool(url, 1);
    await migrateDatabase(pool);
    console.log('Migrasi PesanLokal berhasil diterapkan.');
    if (process.env.ADMIN_EMAIL) {
      const admin = await ensureAdmin(pool);
      console.log(admin.status === 'created' ? `Akun admin dibuat (id ${admin.id}).` : 'Akun admin sudah ada; tidak dibuat ulang.');
    }
  }
} catch (error) {
  console.error('Migrasi PesanLokal gagal.');
  console.error('Pesan:', error.message);
  console.error('Kode:', error.code ?? error.cause?.code ?? error.name);
  if (error.detail) console.error('Detail:', error.detail);
  if (error.hint) console.error('Petunjuk:', error.hint);
  if (error.position) console.error('Posisi query:', error.position);
  if (error.where) console.error('Lokasi:', error.where);
  if (!pool && !process.env.DATABASE_URL && !process.env.MIGRATION_DATABASE_URL) {
    console.error('Isi DATABASE_URL atau MIGRATION_DATABASE_URL di server/.env.');
  }
  process.exitCode = 1;
} finally {
  await pool?.end();
}
