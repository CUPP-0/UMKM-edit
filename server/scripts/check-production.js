import { createPool } from '../src/db/connection.js';
import { drizzle } from 'drizzle-orm/node-postgres';
import { users } from '../src/db/schema.js';

// Only reconcile the additive identity and consent migrations on the live application DB.
if (process.env.VERCEL_ENV === 'production') {
  const pool = createPool(process.env.DATABASE_URL, 1);
  try {
    await drizzle(pool).transaction(async tx => {
      await tx.execute("SET LOCAL lock_timeout = '5s'");
      await tx.execute('SELECT pg_advisory_xact_lock(84977210)');
      const { rows } = await tx.execute(`SELECT table_name, column_name FROM information_schema.columns
        WHERE table_schema = current_schema() AND table_name IN ('users', 'businesses')`);
      const columns = new Set(rows.map(r => r.table_name + '.' + r.column_name));
      const required = {
        users: ['consent_at', 'consent_version'],
        businesses: ['owner_face_doc', 'owner_nik', 'owner_birth_date', 'owner_address'],
      };
      for (const [table, names] of Object.entries(required)) {
        const missing = names.filter(name => !columns.has(table + '.' + name));
        if (!missing.length) continue;
        console.log('Adding missing columns:', table, missing.join(', '));
        const additions = missing.map(name => 'ADD COLUMN IF NOT EXISTS ' + name +
          (name === 'consent_at' ? ' timestamptz' : ' text'));
        await tx.execute('ALTER TABLE ' + table + ' ' + additions.join(', '));
      }
      await tx.select().from(users).limit(0);
    });
    console.log('Login schema verified');
  } catch (error) {
    console.error('Schema check failed:', error.cause?.code ?? error.code ?? error.name);
    process.exitCode = 1;
  } finally {
    await pool.end();
  }
}
