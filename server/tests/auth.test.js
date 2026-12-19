const request = require('supertest');
const app = require('../src/app');
const User = require('../src/models/User');
const { setupTestDB, clearTestDB, teardownTestDB } = require('./setup');

beforeAll(async () => {
  await setupTestDB();
});

afterEach(async () => {
  await clearTestDB();
});

afterAll(async () => {
  await teardownTestDB();
});

describe('Auth & Profile API', () => {
  test('registers a user, normalizes email, sets httpOnly cookie, and hides passwordHash', async () => {
    const res = await request(app).post('/api/auth/register').send({
      name: '  Alice Example  ',
      email: '  Alice@Example.COM ',
      password: 'Password123!',
    });

    expect(res.status).toBe(201);
    expect(res.body.user.name).toBe('Alice Example');
    expect(res.body.user.email).toBe('alice@example.com');
    expect(res.body.user.passwordHash).toBeUndefined();

    const setCookie = res.headers['set-cookie'];
    expect(setCookie).toBeDefined();
    expect(setCookie[0]).toMatch(/HttpOnly/i);
    expect(setCookie[0]).toMatch(/SameSite=Lax/i);

    const dbUser = await User.findOne({ email: 'alice@example.com' }).select('+passwordHash');
    expect(dbUser).not.toBeNull();
    expect(dbUser.passwordHash).not.toBe('Password123!');
  });

  test('returns 409 on duplicate email (case-insensitive)', async () => {
    await request(app).post('/api/auth/register').send({
      name: 'Alice',
      email: 'alice@example.com',
      password: 'Password123!',
    });

    const dup = await request(app).post('/api/auth/register').send({
      name: 'Alice Two',
      email: 'ALICE@example.com',
      password: 'Password456!',
    });

    expect(dup.status).toBe(409);
    expect(dup.body.error.message).toMatch(/already exists/i);
  });

  test('rejects invalid login with generic error message', async () => {
    await request(app).post('/api/auth/register').send({
      name: 'Alice',
      email: 'alice@example.com',
      password: 'Password123!',
    });

    const wrongPass = await request(app).post('/api/auth/login').send({
      email: 'alice@example.com',
      password: 'WrongPassword!',
    });
    const wrongEmail = await request(app).post('/api/auth/login').send({
      email: 'nobody@example.com',
      password: 'WrongPassword!',
    });

    expect(wrongPass.status).toBe(401);
    expect(wrongEmail.status).toBe(401);
    expect(wrongPass.body.error.message).toBe(wrongEmail.body.error.message);
  });

  test('logs out by clearing auth cookie and blocks protected routes', async () => {
    const agent = request.agent(app);
    await agent.post('/api/auth/register').send({
      name: 'Alice',
      email: 'alice@example.com',
      password: 'Password123!',
    });

    const meRes = await agent.get('/api/auth/me');
    expect(meRes.status).toBe(200);

    const logoutRes = await agent.post('/api/auth/logout');
    expect(logoutRes.status).toBe(200);

    const afterLogout = await agent.get('/api/auth/me');
    expect(afterLogout.status).toBe(401);
  });

  test('updates profile details and prevents duplicate email conflict', async () => {
    const agentA = request.agent(app);
    const agentB = request.agent(app);

    await agentA.post('/api/auth/register').send({
      name: 'Alice',
      email: 'alice@example.com',
      password: 'Password123!',
    });
    await agentB.post('/api/auth/register').send({
      name: 'Bob',
      email: 'bob@example.com',
      password: 'Password123!',
    });

    const conflict = await agentA.patch('/api/profile').send({ email: 'BOB@example.com' });
    expect(conflict.status).toBe(409);

    const updated = await agentA
      .patch('/api/profile')
      .send({ name: 'Alice Updated', email: '  ALICE.NEW@example.com  ' });
    expect(updated.status).toBe(200);
    expect(updated.body.user.name).toBe('Alice Updated');
    expect(updated.body.user.email).toBe('alice.new@example.com');
  });

  test('changes password only when current password matches', async () => {
    const agent = request.agent(app);
    await agent.post('/api/auth/register').send({
      name: 'Alice',
      email: 'alice@example.com',
      password: 'OldPassword123!',
    });

    const bad = await agent.patch('/api/profile/password').send({
      currentPassword: 'WrongPassword!',
      newPassword: 'NewPassword456!',
    });
    expect(bad.status).toBe(400);

    const good = await agent.patch('/api/profile/password').send({
      currentPassword: 'OldPassword123!',
      newPassword: 'NewPassword456!',
    });
    expect(good.status).toBe(200);

    const oldLogin = await request(app).post('/api/auth/login').send({
      email: 'alice@example.com',
      password: 'OldPassword123!',
    });
    expect(oldLogin.status).toBe(401);

    const newLogin = await request(app).post('/api/auth/login').send({
      email: 'alice@example.com',
      password: 'NewPassword456!',
    });
    expect(newLogin.status).toBe(200);
  });
});
