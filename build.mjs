import { cp, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';

const root = process.cwd();
const output = path.join(root, 'dist');
const version = `${new Date().toISOString().replace(/[-:.TZ]/g, '')}-${process.env.BUILD_ID || 'local'}`;
const files = ['index.html', 'app.js', 'styles.css', 'manifest.webmanifest'];

await rm(output, { recursive: true, force: true });
await mkdir(output, { recursive: true });
for (const file of files) await cp(path.join(root, file), path.join(output, file));
await cp(path.join(root, 'icons'), path.join(output, 'icons'), { recursive: true });

const serviceWorkerPath = path.join(output, 'sw.js');
const serviceWorker = await readFile(path.join(root, 'sw.js'), 'utf8');
await writeFile(serviceWorkerPath, serviceWorker.replaceAll('__BUILD_VERSION__', version));
await writeFile(path.join(output, 'build-version.js'), `window.CUTTRACK_BUILD_VERSION=${JSON.stringify(version)};\n`);

console.log(`Built CutTrack ${version} into dist/`);
