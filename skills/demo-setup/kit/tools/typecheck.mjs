// TypeScript check of the studio, using the local compiler (no npx, no npm registry / update check).
// Usage (from the workspace): node tools/typecheck.mjs
import {runLocal} from './lib/remotion.mjs';

const r = runLocal('typescript/bin/tsc', ['--noEmit', '-p', '.']);
console.log(r.status === 0 ? '✓ typecheck passed' : '✗ typecheck failed (errors above)');
process.exit(r.status ?? 1);
