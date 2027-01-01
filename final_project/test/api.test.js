const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { spawn } = require('node:child_process');
const net = require('node:net');
const base = 'http://127.0.0.1:5000';
let app;

before(async () => {
  const busy = await new Promise(resolve => {
    const socket = net.connect(5000, '127.0.0.1');
    socket.on('connect', () => { socket.destroy(); resolve(true); });
    socket.on('error', () => resolve(false));
  });
  assert.equal(busy, false, 'Refusing to test an existing service on port 5000');
  app = spawn(process.execPath, ['index.js'], { cwd: __dirname + '/..', env: { PATH: process.env.PATH, NODE_ENV: 'test' }, stdio: ['ignore', 'pipe', 'pipe'] });
  await new Promise((resolve, reject) => {
    const timeout = setTimeout(() => reject(new Error('server startup timeout')), 8000);
    app.stdout.on('data', (chunk) => {
      if (chunk.toString().includes('Server is running')) { clearTimeout(timeout); resolve(); }
    });
    app.once('exit', (code) => { clearTimeout(timeout); reject(new Error('server exited ' + code)); });
    app.once('error', (error) => { clearTimeout(timeout); reject(error); });
  });
});
after(() => { if (app) app.kill(); });

async function request(path, status, method='GET', payload, cookie) {
  const resp = await fetch(base + path, {
    method, redirect: 'manual',
    headers: { ...(payload === undefined ? {} : { 'content-type': 'application/json' }), ...(cookie ? { cookie } : {}) },
    body: payload === undefined ? undefined : JSON.stringify(payload),
    signal: AbortSignal.timeout(3000),
  });
  assert.equal(resp.status, status, method + ' ' + path);
  const text = await resp.text();
  return { body: text ? JSON.parse(text) : null, cookie: resp.headers.get('set-cookie')?.split(';')[0] };
}
async function account(username) {
  const payload = { username, password: 'synthetic-password' };
  await request('/register', 200, 'POST', payload);
  const login = await request('/customer/login', 200, 'POST', payload);
  assert.ok(login.cookie);
  return login.cookie;
}
test('public catalog exposes ten books', async () => {
  assert.equal(Object.keys((await request('/', 200)).body).length, 10);
});
test('ISBN, title and author searches match the documented catalog', async () => {
  assert.equal((await request('/isbn/1', 200)).body.title, 'Things Fall Apart');
  assert.equal((await request('/title/Things%20Fall', 200)).body['1'].author, 'Chinua Achebe');
  assert.equal((await request('/author/Jane%20Austen', 200)).body['8'].title, 'Pride and Prejudice');
  await request('/isbn/999', 404);
  await request('/author/absent', 404);
  await request('/title/absent', 404);
});
test('unauthenticated write and deletion are rejected', async () => {
  await request('/customer/auth/review/1', 403, 'PUT', { review: 'synthetic' });
  await request('/customer/auth/review/1', 403, 'DELETE');
});
test('separate authenticated users can only change or delete their own review', async () => {
  const alice = await account('synthetic-alice');
  const bob = await account('synthetic-bob');
  await request('/register', 409, 'POST', { username: 'synthetic-alice', password: 'synthetic-password' });
  await request('/customer/login', 401, 'POST', { username: 'synthetic-alice', password: 'wrong' });
  await request('/customer/auth/review/1', 200, 'PUT', { review: 'first' }, alice);
  await request('/customer/auth/review/1', 200, 'PUT', { review: 'edited' }, alice);
  await request('/customer/auth/review/1', 404, 'DELETE', undefined, bob);
  await request('/customer/auth/review/1', 200, 'PUT', { review: 'second' }, bob);
  assert.deepEqual((await request('/review/1', 200)).body, { 'synthetic-alice': 'edited', 'synthetic-bob': 'second' });
  await request('/customer/auth/review/1', 200, 'DELETE', undefined, alice);
  assert.deepEqual((await request('/review/1', 200)).body, { 'synthetic-bob': 'second' });
  await request('/customer/auth/review/1', 200, 'DELETE', undefined, bob);
});
test('malformed registration credentials are rejected', async () => {
  await request('/register', 400, 'POST', { username: {}, password: 'x' });
  await request('/register', 400, 'POST', { username: 'synthetic-invalid', password: [] });
  await request('/register', 400, 'POST', { username: ' ', password: 'x' });
});
test('malformed login credentials are rejected', async () => {
  await request('/customer/login', 400, 'POST', { username: {}, password: [] });
});
test('reviews require nonempty string text', async () => {
  const cookie = await account('synthetic-review-shape');
  await request('/customer/auth/review/2', 400, 'PUT', { review: {} }, cookie);
  await request('/customer/auth/review/2', 400, 'PUT', { review: ' ' }, cookie);
});
test('inherited property is not a book for public lookup', async () => {
  await request('/isbn/constructor', 404);
  await request('/review/constructor', 404);
});
test('inherited property is not a book for authenticated mutation', async () => {
  const cookie = await account('synthetic-isbn');
  await request('/customer/auth/review/constructor', 404, 'PUT', { review: 'synthetic' }, cookie);
  await request('/customer/auth/review/constructor', 404, 'DELETE', undefined, cookie);
});
test('prototype-named usernames are not phantom reviews', async () => {
  const cookie = await account('constructor');
  await request('/customer/auth/review/3', 404, 'DELETE', undefined, cookie);
});
test('prototype-named usernames can safely store and remove their own review', async () => {
  const cookie = await account('__proto__');
  await request('/customer/auth/review/4', 200, 'PUT', { review: 'literal review' }, cookie);
  const reviews = (await request('/review/4', 200)).body;
  assert.equal(Object.hasOwn(reviews, '__proto__'), true);
  assert.equal(reviews['__proto__'], 'literal review');
  await request('/customer/auth/review/4', 200, 'DELETE', undefined, cookie);
  assert.deepEqual((await request('/review/4', 200)).body, {});
});
