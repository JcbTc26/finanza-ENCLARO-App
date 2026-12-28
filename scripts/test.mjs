// Starts Vitest from the canonical on-disk path. On Windows a terminal can report
// the drive as "c:" instead of "C:", and Node then loads Vitest twice
// ("Cannot read properties of undefined (reading 'config')"). See docs/TESTING.md.
import { spawnSync } from 'node:child_process';
import { realpathSync } from 'node:fs';
import { join } from 'node:path';
import process from 'node:process';
import { fileURLToPath, URL } from 'node:url';

const root = realpathSync.native(fileURLToPath(new URL('..', import.meta.url)));
const vitest = join(root, 'node_modules', 'vitest', 'vitest.mjs');

const { status } = spawnSync(
  process.execPath,
  [vitest, 'run', ...process.argv.slice(2)],
  { cwd: root, stdio: 'inherit' },
);
process.exit(status ?? 1);
