const { registerHooks } = require('node:module');
const { extname } = require('node:path');
const { fileURLToPath, pathToFileURL } = require('node:url');
const { existsSync } = require('node:fs');

const root = pathToFileURL(`${__dirname}/../`);

// Node can strip types natively; resolve the same aliases and extensionless
// TypeScript imports that Next.js resolves for the application.
registerHooks({
  resolve(specifier, context, nextResolve) {
    let target;
    if (specifier.startsWith('@/')) {
      target = new URL(specifier.slice(2), root);
    } else if (specifier.startsWith('.') && context.parentURL?.startsWith(root.href)) {
      target = new URL(specifier, context.parentURL);
    }

    if (target && !extname(target.pathname)) {
      for (const candidate of [`${target.href}.ts`, `${target.href}/index.ts`]) {
        if (existsSync(fileURLToPath(candidate))) return nextResolve(candidate, context);
      }
    }
    return nextResolve(target?.href ?? specifier, context);
  },
});
