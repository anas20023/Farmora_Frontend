import { pathToFileURL } from 'node:url';
import path from 'node:path';
import { existsSync } from 'node:fs';

/**
 * Minimal ESM resolver hook that maps the `@/*` path alias to `src/*`.
 *
 * The frontend has no bundler-based test runner; the contract tests import
 * the same modules the application uses, so the alias must resolve exactly
 * as it does in Next.js.
 *
 * Usage:
 *   node --experimental-strip-types \
 *        --import ./src/tests/alias-loader.mjs \
 *        --test src/tests/*.test.ts
 */

const SRC_ROOT = path.resolve(process.cwd(), 'src');

export async function resolve(specifier, context, nextResolve) {
    if (specifier.startsWith('@/')) {
        const target = path.join(SRC_ROOT, specifier.slice('@/'.length));
        const candidates = [target, `${target}.ts`, `${target}.tsx`];
        for (const candidate of candidates) {
            if (existsSync(candidate)) {
                return {
                    url: pathToFileURL(candidate).href,
                    shortCircuit: true,
                };
            }
        }
    }
    return nextResolve(specifier, context);
}
