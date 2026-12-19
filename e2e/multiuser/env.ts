import { execFileSync } from 'child_process';
import { existsSync, readdirSync } from 'fs';
import { resolve } from 'path';

const CACHE = resolve(__dirname, '../../node_modules/.cache');

function version(release: string): number[] {
  return release.replace(/^v/, '').split('.').map(Number);
}

function compare(a: string, b: string): number {
  const va = version(a);
  const vb = version(b);
  for (let i = 0; i < Math.max(va.length, vb.length); i++) {
    if ((va[i] || 0) !== (vb[i] || 0)) {
      return (va[i] || 0) - (vb[i] || 0);
    }
  }
  return 0;
}

// the latest release on GitHub, the newest downloaded one when offline
function latestRelease(repository: string, cache: string, pattern: RegExp): string {
  try {
    const url = execFileSync(
      'curl',
      ['-fsSLI', '-o', '/dev/null', '-w', '%{url_effective}', `https://github.com/Lurkars/${repository}/releases/latest`],
      { encoding: 'utf8', timeout: 20_000 }
    );
    const tag = url.match(/\/releases\/tag\/(v[\d.]+)$/);
    if (tag) {
      return tag[1];
    }
  } catch {
    // offline
  }
  const cached = existsSync(cache)
    ? readdirSync(cache)
        .map((file) => file.match(pattern)?.[1])
        .filter((release): release is string => !!release)
        .sort(compare)
    : [];
  if (!cached.length) {
    throw new Error(`No ${repository} release found, set it via environment variable`);
  }
  return cached[cached.length - 1];
}

// resolved once, the test workers inherit the environment
function release(variable: string, repository: string, cache: string, pattern: RegExp): string {
  if (!process.env[variable] || process.env[variable] === 'latest') {
    process.env[variable] = latestRelease(repository, cache, pattern);
  }
  return process.env[variable]!;
}

// the released versions the current code has to stay compatible with, the latest release by default
export const SERVER_RELEASE = release('GHS_SERVER_RELEASE', 'ghs-server', CACHE + '/ghs-server', /^ghs-server-(v[\d.]+)\.jar$/);
export const CLIENT_RELEASE = release('GHS_CLIENT_RELEASE', 'gloomhavensecretariat', CACHE + '/ghs-client', /^(v[\d.]+)$/);

// sync with JSON patches exists since this version
const PATCHES = 'v1.5.0';
export const SERVER_RELEASE_PATCHES = compare(SERVER_RELEASE, PATCHES) >= 0;
export const CLIENT_RELEASE_PATCHES = compare(CLIENT_RELEASE, PATCHES) >= 0;

export const SERVER_PORT = Number(process.env['GHS_SERVER_PORT'] || 8099);
export const RELEASE_SERVER_PORT = Number(process.env['GHS_RELEASE_SERVER_PORT'] || 8098);
export const CLIENT_PORT = Number(process.env['GHS_CLIENT_PORT'] || 4321);
export const RELEASE_CLIENT_PORT = Number(process.env['GHS_RELEASE_CLIENT_PORT'] || 4322);
