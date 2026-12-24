import { rmSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');

for (const relative of ['dist', 'coverage']) {
  rmSync(join(root, relative), { recursive: true, force: true });
}
