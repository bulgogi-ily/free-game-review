// Builds "Free Game Review.app" for this Mac into dist/ and signs it ad hoc.
// Usage: npm run package            (build only)
//        npm run package -- --install   (also copy it to ~/Applications)
import { packager } from '@electron/packager';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const pkg = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8'));
const arch = process.arch === 'arm64' ? 'arm64' : 'x64';

const [appDir] = await packager({
  dir: root,
  out: path.join(root, 'dist'),
  name: pkg.productName,
  executableName: pkg.productName,
  appVersion: pkg.version,
  buildVersion: pkg.version,
  platform: 'darwin',
  arch,
  icon: path.join(root, 'build', 'icon.icns'),
  appBundleId: 'local.free-game-review',
  appCategoryType: 'public.app-category.board-games',
  appCopyright: 'Stockfish is free software under the GPL-3.0',
  overwrite: true,
  prune: false,   // no runtime dependencies: node_modules holds build tools only
  // Only the app itself goes in: main process, preload and the web/ folder.
  ignore: [
    /^\/node_modules($|\/)/,
    /^\/dist($|\/)/,
    /^\/build($|\/)/,
    /^\/tools\/(?!selftest\.cjs$)/,
    /^\/README\.md$/,
    /^\/\.DS_Store$/,
  ],
});

const app = path.join(appDir, `${pkg.productName}.app`);
// Ad-hoc signature: required on Apple silicon, no developer account needed.
execFileSync('codesign', ['--force', '--deep', '--sign', '-', app], { stdio: 'inherit' });
console.log(`Built ${app}`);

if (process.argv.includes('--install')) {
  const dest = path.join(os.homedir(), 'Applications', `${pkg.productName}.app`);
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  fs.rmSync(dest, { recursive: true, force: true });
  execFileSync('ditto', [app, dest]);
  console.log(`Installed to ${dest}`);
}
