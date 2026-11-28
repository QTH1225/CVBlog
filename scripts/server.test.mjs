import test from 'node:test';
import assert from 'node:assert/strict';
import { cp, writeFile, readFile, mkdtemp, mkdir, rm, stat } from 'node:fs/promises';
import { spawn } from 'node:child_process';
import http from 'node:http';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { setTimeout as delay } from 'node:timers/promises';
import { listenWithFallback } from './preview-port.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
test('preview skips an occupied port and serves the actual selected address', async () => {
  const occupied = http.createServer((_, response) => response.end('existing service'));
  const preview = http.createServer((_, response) => response.end('new preview'));
  try {
    const address = await listenWithFallback(occupied, { port: 0 });
    const retries = [];
    const selected = await listenWithFallback(preview, { port: address.port, onRetry: (from, to) => retries.push([from, to]) });
    assert.notEqual(selected.port, address.port);
    assert.deepEqual(retries[0], [address.port, address.port + 1]);
    assert.equal(await (await fetch(`http://127.0.0.1:${address.port}`)).text(), 'existing service');
    assert.equal(await (await fetch(`http://127.0.0.1:${selected.port}`)).text(), 'new preview');
  } finally {
    for (const server of [preview, occupied]) {
      server.closeAllConnections();
      if (server.listening) await new Promise(resolve => server.close(resolve));
    }
  }
});

test('preview port selection rejects invalid values and stops after its retry limit', async () => {
  for (const port of [-1, 65536, 1.5, NaN]) assert.throws(() => listenWithFallback(http.createServer(), { port }), /PORT must/);
  const occupied = http.createServer();
  const preview = http.createServer();
  try {
    const address = await listenWithFallback(occupied, { port: 0 });
    await assert.rejects(listenWithFallback(preview, { port: address.port, maxAttempts: 1 }), { code: 'EADDRINUSE' });
    assert.equal(preview.listening, false);
    const recovered = await listenWithFallback(preview, { port: 0 });
    assert.ok(recovered.port > 0);
  } finally {
    for (const server of [preview, occupied]) if (server.listening) await new Promise(resolve => server.close(resolve));
  }
});

async function until(check, timeout = 25000) {
  const deadline = Date.now() + timeout;
  while (Date.now() < deadline) {
    if (await check()) return;
    await delay(100);
  }
  throw new Error('Timed out waiting for the development server');
}

test('recursive watching rebuilds nested assets and reports failures without publishing dev scripts', { timeout: 120000 }, async () => {
  const base = path.resolve(tmpdir());
  const directory = await mkdtemp(path.join(base, 'cvblog-server-'));
  let child;
  let connection;
  let logs = '';
  const occupied = http.createServer((_, response) => response.end('existing preview'));
  try {
    for (const entry of ['scripts', 'src', 'assets', 'node_modules', 'package.json']) await cp(path.join(root, entry), path.join(directory, entry), { recursive: true });
    await mkdir(path.join(directory, 'content'));
    await writeFile(path.join(directory, 'content/profile.md'), '---\nname: Anonymous\n---');
    await writeFile(path.join(directory, 'content/home.md'), '- notes\n');
    const occupiedAddress = await listenWithFallback(occupied, { port: 0 });
    child = spawn(process.execPath, ['scripts/server.mjs'], { cwd: directory, env: { ...process.env, PORT: String(occupiedAddress.port) }, windowsHide: true, stdio: ['ignore', 'pipe', 'pipe'] });
    child.stdout.on('data', data => { logs += data; });
    child.stderr.on('data', data => { logs += data; });
    await until(() => /Local: http:\/\/127.0.0.1:\d+/.test(logs));
    const url = logs.match(/Local: (http:\/\/127.0.0.1:\d+)/)[1];
    assert.match(logs, new RegExp(`Port ${occupiedAddress.port} is in use; trying ${occupiedAddress.port + 1}`));
    assert.notEqual(new URL(url).port, String(occupiedAddress.port));
    assert.equal(await (await fetch(`http://127.0.0.1:${occupiedAddress.port}`)).text(), 'existing preview');
    const initial = await (await fetch(url)).text();
    assert.match(initial, /src="\/__dev\/client.js"/);
    assert.doesNotMatch(await readFile(path.join(directory, 'dist/index.html'), 'utf8'), /__dev/);
    const states = [];
    connection = http.get(url + '/__dev/events', response => {
      let buffer = '';
      response.setEncoding('utf8');
      response.on('data', chunk => {
        buffer += chunk;
        let end;
        while ((end = buffer.indexOf('\n\n')) >= 0) {
          const message = buffer.slice(0, end);
          buffer = buffer.slice(end + 2);
          if (message.startsWith('data: ')) states.push(JSON.parse(message.slice(6)));
        }
      });
    });
    connection.on('error', () => {});
    await until(() => states.length > 0);
    let version = states.at(-1).version;
    const nested = path.join(directory, 'assets/documents/new/deep');
    await mkdir(nested, { recursive: true });
    await writeFile(path.join(nested, 'report.pdf'), '%PDF-1.4 first');
    await until(async () => states.at(-1).version > version && await readFile(path.join(directory, 'dist/assets/documents/new/deep/report.pdf'), 'utf8').catch(() => '') === '%PDF-1.4 first');
    version = states.at(-1).version;
    await writeFile(path.join(nested, 'report.pdf'), '%PDF-1.4 updated');
    await until(async () => states.at(-1).version > version && await readFile(path.join(directory, 'dist/assets/documents/new/deep/report.pdf'), 'utf8').catch(() => '') === '%PDF-1.4 updated');
    version = states.at(-1).version;
    await mkdir(path.join(directory, 'notes'));
    await writeFile(path.join(directory, 'notes/new.md'), '---\ntitle: Newly Added\ndate: 2026-01-15\n---\nA new note.');
    await until(async () => states.at(-1).version > version && (await (await fetch(url)).text()).includes('Newly Added'));
    const lastWorking = await readFile(path.join(directory, 'dist/index.html'), 'utf8');
    await writeFile(path.join(directory, 'content/home.md'), '- invalid-section\n');
    await until(() => states.at(-1)?.error?.includes('Unknown homepage section'));
    assert.equal(await readFile(path.join(directory, 'dist/index.html'), 'utf8'), lastWorking);
    assert.equal((await fetch(url)).status, 200);
    version = states.at(-1).version;
    await writeFile(path.join(directory, 'content/home.md'), '- notes\n');
    await until(() => states.at(-1).version > version && !states.at(-1).error);
    version = states.at(-1).version;
    await rm(path.join(nested, 'report.pdf'));
    await until(async () => states.at(-1).version > version && !(await stat(path.join(directory, 'dist/assets/documents/new/deep/report.pdf')).catch(() => null)));
    assert.doesNotMatch(await readFile(path.join(directory, 'dist/index.html'), 'utf8'), /__dev/);
  } catch (error) {
    error.message += `\nServer output:\n${logs}`;
    throw error;
  } finally {
    connection?.destroy();
    occupied.closeAllConnections();
    if (occupied.listening) await new Promise(resolve => occupied.close(resolve));
    if (child && child.exitCode === null) {
      const closed = new Promise(resolve => child.once('close', resolve));
      child.kill();
      await closed;
    }
    if (!directory.startsWith(base + path.sep) || !path.basename(directory).startsWith('cvblog-server-')) throw new Error('Unsafe test cleanup path');
    await rm(directory, { recursive: true, force: true, maxRetries: 10, retryDelay: 100 });
  }
});
