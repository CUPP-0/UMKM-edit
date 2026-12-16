import { createPool } from '../src/db/connection.js';
import { encryptOwnerData, validateOwnerDataKey } from '../src/services/privateOwnerData.js';

validateOwnerDataKey();
const pool = createPool();
try {
  const { rows } = await pool.query(
    `SELECT id, owner_id_doc FROM businesses
     WHERE owner_id_doc IS NOT NULL AND owner_id_doc NOT LIKE 'enc:v1:%'`
  );
  for (const row of rows) {
    await pool.query(
      'UPDATE businesses SET owner_id_doc = $1 WHERE id = $2 AND owner_id_doc = $3',
      [encryptOwnerData(row.owner_id_doc), row.id, row.owner_id_doc]
    );
  }
  console.log(`Dokumen KTP lama dienkripsi: ${rows.length}.`);
} catch (error) {
  console.error('Gagal mengenkripsi dokumen KTP lama:', error.code ?? error.message);
  process.exitCode = 1;
} finally {
  await pool.end();
}
