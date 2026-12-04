// Opens Remotion Studio (live preview in your browser) with the local CLI - no npx, no npm registry / update check.
// Usage (from the workspace): node tools/studio.mjs [--port=3000]     Stop it with Ctrl+C.
import {remotion} from './lib/remotion.mjs';

remotion(['studio', ...process.argv.slice(2)], {quiet: false});
