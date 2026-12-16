import assert from 'node:assert/strict';
import fs from 'node:fs';
import Module from 'node:module';
import path from 'node:path';
import test from 'node:test';
import ts from 'typescript';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const proxyPath = path.resolve(here, '../src/proxy.ts');
const proxySource = fs.readFileSync(proxyPath, 'utf8');
const compiled = ts.transpileModule(proxySource, {
  compilerOptions: {
    module: ts.ModuleKind.CommonJS,
    target: ts.ScriptTarget.ES2022,
    esModuleInterop: true,
  },
}).outputText;
const loadedProxy = new Module(proxyPath);
loadedProxy.filename = proxyPath;
loadedProxy.paths = Module._nodeModulePaths(path.dirname(proxyPath));
loadedProxy._compile(compiled, proxyPath);
const { proxy, config } = loadedProxy.exports;
const { NextRequest } = loadedProxy.require('next/server');

const fakeToken = (roles = ['ROLE_ADMIN']) => {
  const payload = Buffer.from(JSON.stringify({ roles })).toString('base64url');
  return `eyJhbGciOiJub25lIn0.${payload}.`;
};
const user = (roles) => ({
  id: '11111111-1111-1111-1111-111111111111',
  email: 'verified@vista.vn',
  roles,
});
const request = (token = 'test-access-token', url = 'https://vista.test/users?next=overview') =>
  new NextRequest(url, {
    headers: token ? { cookie: `vista_token=${token}` } : {},
  });
const json = (body, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json' },
  });

test('missing session redirects to login without forwarding query credentials', async () => {
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async () => assert.fail('Backend must not be called without a token');
  try {
    const response = await proxy(request(null, 'https://vista.test/users?access_token=secret'));
    const location = new URL(response.headers.get('location'));
    assert.equal(location.pathname, '/login');
    assert.equal(location.searchParams.get('redirect'), '/users');
    assert.equal(location.search.includes('secret'), false);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test('forged admin payload is denied when Backend returns a regular user', async () => {
  const originalFetch = globalThis.fetch;
  let observedAuthorization;
  globalThis.fetch = async (url, init) => {
    assert.equal(url, 'http://api.test/api/v1/auth/me');
    observedAuthorization = init.headers.Authorization;
    return json(user(['ROLE_USER']));
  };
  process.env.VISTA_BACKEND_API_URL = 'http://api.test/api/v1/';
  try {
    const response = await proxy(request(fakeToken(['ROLE_ADMIN'])));
    assert.equal(response.status, 403);
    assert.equal(observedAuthorization, `Bearer ${fakeToken(['ROLE_ADMIN'])}`);
    assert.equal(response.headers.get('location'), null);
  } finally {
    globalThis.fetch = originalFetch;
    delete process.env.VISTA_BACKEND_API_URL;
  }
});

test('Backend-confirmed admin or moderator role grants the protected route', async (context) => {
  const originalFetch = globalThis.fetch;
  for (const role of ['ROLE_ADMIN', 'ROLE_MODERATOR']) {
    await context.test(role, async () => {
      globalThis.fetch = async () => json(user([role]));
      const response = await proxy(request('verified-access-token'));
      assert.equal(response.status, 200);
    });
  }
  globalThis.fetch = originalFetch;
});

test('role matching is exact and rejects missing or invalid roles', async (context) => {
  const originalFetch = globalThis.fetch;
  for (const roles of [[], ['ROLE_ADMINISTRATOR'], ['SUPER_MODERATOR'], ['ROLE_USER']]) {
    await context.test(JSON.stringify(roles), async () => {
      globalThis.fetch = async () => json(user(roles));
      const response = await proxy(request());
      assert.equal(response.status, 403);
    });
  }
  globalThis.fetch = originalFetch;
});

test('Backend 401 redirects to login and clears the stale access cookie', async () => {
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async () => json({ detail: 'unauthorized' }, 401);
  try {
    const response = await proxy(request());
    assert.equal(new URL(response.headers.get('location')).pathname, '/login');
    assert.equal(response.cookies.get('vista_token')?.value, '');
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test('Backend 403 is returned as forbidden without a login redirect', async () => {
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async () => json({ detail: 'forbidden' }, 403);
  try {
    const response = await proxy(request());
    assert.equal(response.status, 403);
    assert.equal(response.headers.get('location'), null);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test('Backend timeout and network failures fail closed without token disclosure', async (context) => {
  const originalFetch = globalThis.fetch;
  for (const error of [new DOMException('timed out', 'TimeoutError'), new TypeError('offline')]) {
    await context.test(error.name, async () => {
      globalThis.fetch = async () => { throw error; };
      const response = await proxy(request('sensitive-token-value'));
      assert.equal(response.status, 503);
      assert.equal(await response.text(), 'Authentication service unavailable');
      assert.equal(response.headers.get('location'), null);
    });
  }
  globalThis.fetch = originalFetch;
});

test('Backend errors and malformed user responses fail closed', async (context) => {
  const originalFetch = globalThis.fetch;
  const cases = [
    ['server error', () => json({ detail: 'server error' }, 500)],
    ['missing roles', () => json({ id: user([]).id, email: user([]).email })],
    ['invalid role type', () => json({ ...user([]), roles: ['ROLE_ADMIN', null] })],
    ['malformed JSON', () => new Response('{invalid', { status: 200 })],
  ];
  for (const [label, responseFactory] of cases) {
    await context.test(label, async () => {
      globalThis.fetch = async () => responseFactory();
      const response = await proxy(request());
      assert.equal(response.status, 503);
    });
  }
  globalThis.fetch = originalFetch;
});

test('unprotected paths bypass Backend validation and login is not matched', async () => {
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async () => assert.fail('Backend must not be called for unprotected routes');
  try {
    assert.equal((await proxy(request('token', 'https://vista.test/login'))).status, 200);
    assert.equal((await proxy(request('token', 'https://vista.test/trips'))).status, 200);
    assert.equal(config.matcher.includes('/login'), false);
  } finally {
    globalThis.fetch = originalFetch;
  }
});
