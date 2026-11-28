import http from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { watch, existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawn } from 'node:child_process';
import { listenWithFallback } from './preview-port.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const directory = path.join(root, 'dist');
const port = Number(process.env.PORT || 4173);
const types = { '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.json': 'application/json; charset=utf-8', '.md': 'text/plain; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.woff': 'font/woff', '.woff2': 'font/woff2', '.ttf': 'font/ttf', '.pdf': 'application/pdf' };
const clients = new Set();
const watchers = new Map();
const watchedDirectories = ['content', 'notes', 'assets', 'src', 'scripts'];
let version = Date.now();
let buildError = '';
let timer;
let running;
let buildProcess;
let pending = false;
let closing = false;

const send = response => response.write(`data: ${JSON.stringify({ version, error: buildError })}\n\n`);
const broadcast = () => { for (const response of clients) send(response); };

function build() {
  pending = true;
  if (running) return running;
  running = (async () => {
    while (pending && !closing) {
      pending = false;
      try {
        await new Promise((resolve, reject) => {
          let errors = '';
          buildProcess = spawn(process.execPath, [path.join(root, 'scripts/build.mjs')], { cwd: root, windowsHide: true, stdio: ['ignore', 'pipe', 'pipe'] });
          buildProcess.stdout.on('data', data => process.stdout.write(data));
          buildProcess.stderr.on('data', data => { process.stderr.write(data); errors = (errors + data).slice(-65536); });
          buildProcess.on('error', reject);
          buildProcess.on('close', code => code === 0 ? resolve() : reject(new Error(errors.match(/Error: ([\s\S]*?)(?:\n\s+at |\nNode\.js |$)/)?.[1]?.trim() || 'Build failed. Check the terminal for details.')));
        });
        buildError = '';
        version++;
      } catch (error) {
        buildError = error.message;
        console.error(`Build failed; keeping the last working output. ${buildError}`);
      } finally {
        buildProcess = undefined;
        broadcast();
      }
    }
  })().finally(() => { running = undefined; });
  return running;
}

function scheduleBuild() {
  if (closing) return;
  clearTimeout(timer);
  timer = setTimeout(build, 200);
}

function watchDirectory(name) {
  const filename = path.join(root, name);
  if (watchers.has(name) || !existsSync(filename)) return;
  const watcher = watch(filename, { recursive: true }, scheduleBuild);
  watcher.on('error', error => { console.error(`Watcher ${name}: ${error.message}`); watcher.close(); watchers.delete(name); });
  watchers.set(name, watcher);
}

for (const name of watchedDirectories) watchDirectory(name);
const rootWatcher = watch(root, (_, filename) => {
  const name = filename?.toString();
  if (watchedDirectories.includes(name)) {
    watchers.get(name)?.close();
    watchers.delete(name);
    watchDirectory(name);
    scheduleBuild();
  } else if (['package.json', 'package-lock.json'].includes(name)) scheduleBuild();
});
rootWatcher.on('error', error => console.error(`Root watcher: ${error.message}`));

await build();
const server = http.createServer(async (request, response) => {
  if (!['GET', 'HEAD'].includes(request.method)) { response.writeHead(405, { Allow: 'GET, HEAD' }); response.end(); return; }
  try {
    const pathname = decodeURIComponent(new URL(request.url, 'http://localhost').pathname);
    if (pathname === '/__dev/events') {
      response.writeHead(200, { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-cache, no-transform', Connection: 'keep-alive' });
      if (request.method === 'HEAD') { response.end(); return; }
      response.flushHeaders();
      clients.add(response);
      send(response);
      response.on('close', () => clients.delete(response));
      return;
    }
    if (pathname === '/__dev/client.js') {
      const client = await readFile(path.join(root, 'scripts/dev-client.js'));
      response.writeHead(200, { 'Content-Type': types['.js'], 'Cache-Control': 'no-store', 'Content-Length': client.length });
      response.end(request.method === 'HEAD' ? undefined : client);
      return;
    }
    if (running) await running;
    let filename = path.resolve(directory, '.' + pathname);
    if (filename !== directory && !filename.startsWith(directory + path.sep)) { response.writeHead(403); response.end('Forbidden'); return; }
    if ((await stat(filename)).isDirectory()) filename = path.join(filename, 'index.html');
    let body = await readFile(filename);
    if (path.extname(filename) === '.html') body = Buffer.from(body.toString('utf8').replace('</body>', '<script src="/__dev/client.js" defer></script>\n</body>'));
    response.writeHead(200, { 'Content-Type': types[path.extname(filename)] || 'application/octet-stream', 'Cache-Control': 'no-store', 'Content-Length': body.length });
    response.end(request.method === 'HEAD' ? undefined : body);
  } catch (error) {
    const status = error instanceof URIError ? 400 : 404;
    response.writeHead(status, { 'Content-Type': 'text/plain; charset=utf-8' });
    response.end(status === 400 ? 'Invalid URL' : 'Page not found');
  }
});
const heartbeat = setInterval(() => { for (const response of clients) response.write(': keep-alive\n\n'); }, 15000);
heartbeat.unref();
try {
  const address = await listenWithFallback(server, {
    port,
    onRetry: (occupied, next) => console.log(`Port ${occupied} is in use; trying ${next}...`),
  });
  console.log(`Local: http://127.0.0.1:${address.port}\nWatching content/, notes/, assets/, src/, and scripts/ recursively. Saved changes rebuild and refresh the browser automatically.`);
  server.on('error', error => { console.error(error.message); process.exitCode = 1; close(); });
} catch (error) {
  console.error(`Could not start preview: ${error.message}`);
  process.exitCode = 1;
  close();
}
function close() {
  closing = true;
  clearTimeout(timer);
  clearInterval(heartbeat);
  rootWatcher.close();
  for (const watcher of watchers.values()) watcher.close();
  for (const response of clients) response.end();
  buildProcess?.kill();
  if (server.listening) server.close();
  server.closeIdleConnections();
}
process.on('SIGINT', close);
process.on('SIGTERM', close);
