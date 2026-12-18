import { randomBytes } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';

export async function createEnv(example, target, { jwt = false } = {}) {
  let template = await readFile(example, 'utf8');
  if (jwt) template = template.replace(/^OWNER_DATA_KEY=$/m, `OWNER_DATA_KEY=${randomBytes(32).toString('hex')}`).replace(/^JWT_SECRET=$/m, `JWT_SECRET=${randomBytes(48).toString('hex')}`);
  try {
    await writeFile(target, template, { flag: 'wx', mode: 0o600 });
    return true;
  } catch (error) {
    if (error.code !== 'EEXIST') throw error;
    return false;
  }
}
