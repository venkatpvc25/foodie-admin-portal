import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const envPath = resolve(process.cwd(), '.env.production');

function parseEnv(content) {
  return Object.fromEntries(
    content
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter((line) => line && !line.startsWith('#'))
      .map((line) => {
        const separatorIndex = line.indexOf('=');
        if (separatorIndex === -1) return [line, ''];
        return [line.slice(0, separatorIndex).trim(), line.slice(separatorIndex + 1).trim()];
      }),
  );
}

let fileEnv = {};
try {
  fileEnv = parseEnv(readFileSync(envPath, 'utf8'));
} catch {
  // CI providers can inject VITE_API_BASE_URL directly without a local env file.
}

const apiBaseUrl = (process.env.VITE_API_BASE_URL ?? fileEnv.VITE_API_BASE_URL ?? '').trim();
const placeholderHosts = ['api.your-domain.com', 'localhost', '127.0.0.1'];

if (!apiBaseUrl) {
  console.error('Production build requires VITE_API_BASE_URL. Set it in .env.production or your deploy environment.');
  process.exit(1);
}

let parsedUrl;
try {
  parsedUrl = new URL(apiBaseUrl);
} catch {
  console.error(`VITE_API_BASE_URL must be a valid absolute URL. Received: ${apiBaseUrl}`);
  process.exit(1);
}

if (parsedUrl.protocol !== 'https:') {
  console.error(`Production VITE_API_BASE_URL must use https. Received: ${apiBaseUrl}`);
  process.exit(1);
}

if (placeholderHosts.includes(parsedUrl.hostname)) {
  console.error(`Production VITE_API_BASE_URL still points at a placeholder/local host: ${apiBaseUrl}`);
  process.exit(1);
}
