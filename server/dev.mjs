import { spawn } from 'node:child_process';

const apiPort = Number(process.env.ASSISTANT_API_PORT) || 8787;
const api = spawn(process.execPath, ['server/index.js'], { stdio: 'inherit' });
const children = [api];
let shuttingDown = false;

function stop(exitCode = 0) {
  if (shuttingDown) return;
  shuttingDown = true;
  for (const child of children) {
    if (child.exitCode === null) child.kill('SIGTERM');
  }
  process.exitCode = exitCode;
}

for (const signal of ['SIGINT', 'SIGTERM']) {
  process.on(signal, () => stop(signal === 'SIGINT' ? 130 : 143));
}

api.on('error', (error) => {
  console.error('Could not start the assistant API:', error.message);
  stop(1);
});
api.on('exit', (code) => {
  if (!shuttingDown) stop(code ?? 1);
});

let apiReady = false;
for (let attempt = 0; attempt < 40 && !shuttingDown; attempt += 1) {
  try {
    const response = await fetch(`http://127.0.0.1:${apiPort}/api/assistant/status`);
    if (response.ok) {
      apiReady = true;
      break;
    }
  } catch {
    await new Promise((resolve) => setTimeout(resolve, 100));
  }
}

if (!apiReady) {
  console.error(`Assistant API did not become ready on port ${apiPort}.`);
  stop(1);
} else if (!shuttingDown) {
  const vite = spawn(process.execPath, ['node_modules/vite/bin/vite.js'], { stdio: 'inherit' });
  children.push(vite);
  vite.on('error', (error) => {
    console.error('Could not start Vite:', error.message);
    stop(1);
  });
  vite.on('exit', (code) => {
    if (!shuttingDown) stop(code ?? 1);
  });
}
