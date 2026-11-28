import test from 'node:test';
import assert from 'node:assert/strict';
import { cp, writeFile, readFile, mkdtemp, mkdir, rm, stat } from 'node:fs/promises';
import { spawn } from 'node:child_process';
import http from 'node:http';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { setTimeout as delay } from 'node:timers/promises';

const root = fileURLToPath(new URL('../', import.meta.url));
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
  try {
    for (const entry of ['scripts', 'src', 'assets', 'node_modules', 'package.json']) await cp(path.join(root, entry), path.join(directory, entry), { recursive: true });
    await mkdir(path.join(directory, 'content'));
    await writeFile(path.join(directory, 'content/profile.md'), '---\nname: Anonymous\n---');
    await writeFile(path.join(directory, 'content/home.md'), '- notes\n');
    child = spawn(process.execPath, ['scripts/server.mjs'], { cwd: directory, env: { ...process.env, PORT: '0' }, windowsHide: true, stdio: ['ignore', 'pipe', 'pipe'] });
    child.stdout.on('data', data => { logs += data; });
    child.stderr.on('data', data => { logs += data; });
    await until(() => /Local: http:\/\/127.0.0.1:\d+/.test(logs));
    const url = logs.match(/Local: (http:\/\/127.0.0.1:\d+)/)[1];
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
    if (child && child.exitCode === null) {
      const closed = new Promise(resolve => child.once('close', resolve));
      child.kill();
      await closed;
    }
    if (!directory.startsWith(base + path.sep) || !path.basename(directory).startsWith('cvblog-server-')) throw new Error('Unsafe test cleanup path');
    await rm(directory, { recursive: true, force: true });
  }
});
