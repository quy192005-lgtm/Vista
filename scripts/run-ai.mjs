import { spawn } from 'node:child_process';
import fs from 'node:fs';
import net from 'node:net';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const aiDir = path.resolve(__dirname, '..', 'ai-service');

const isWindows = process.platform === 'win32';
const venvPython = isWindows
  ? path.join(aiDir, '.venv', 'Scripts', 'python.exe')
  : path.join(aiDir, '.venv', 'bin', 'python');
const pythonCmd = fs.existsSync(venvPython) ? venvPython : (isWindows ? 'python' : 'python3');

const env = {
  ...process.env,
  PYTHONIOENCODING: 'utf-8',
  PYTHONUTF8: '1',
};

const aiEnvFile = path.join(aiDir, '.env');
if (fs.existsSync(aiEnvFile)) {
  const content = fs.readFileSync(aiEnvFile, 'utf8');
  for (const line of content.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const match = trimmed.match(/^([^=]+)=(.*)$/);
    if (match) {
      const key = match[1].trim();
      const val = match[2].trim().replace(/^['"]|['"]$/g, '');
      env[key] = val;
    }
  }
}

if (!env.INTERNAL_TOKEN && !env.DEV) {
  env.DEV = '1';
}

const aiPort = Number(env.PORT || 8000);

function isPortOpen(port) {
  return new Promise((resolve) => {
    const socket = net.createConnection({ host: '127.0.0.1', port });
    socket.once('connect', () => {
      socket.destroy();
      resolve(true);
    });
    socket.once('error', () => {
      socket.destroy();
      resolve(false);
    });
    socket.setTimeout(800, () => {
      socket.destroy();
      resolve(false);
    });
  });
}

isPortOpen(aiPort).then((inUse) => {
  if (inUse) {
    console.log(`[AI RUNNER] Port ${aiPort} đã chạy sẵn, bỏ qua khởi chạy trùng lặp.`);
    process.exit(0);
  }

  console.log('[AI RUNNER] Đang khởi chạy VISTA Python AI Service từ:', aiDir);

  const proc = spawn(pythonCmd, ['run.py'], {
    cwd: aiDir,
    env,
    stdio: 'inherit'
  });

  proc.on('exit', (code) => {
    console.log(`[AI RUNNER] AI Service exited with code ${code}`);
    process.exit(code ?? 0);
  });

  proc.on('error', (err) => {
    console.error('[AI SERVICE ERROR] Không thể khởi chạy python run.py:', err);
    process.exit(1);
  });
});
