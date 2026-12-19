const request = require('supertest');
const app = require('../src/app');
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

async function registerUser(name, email) {
  const agent = request.agent(app);
  const res = await agent.post('/api/auth/register').send({
    name,
    email,
    password: 'Password123!',
  });
  return { agent, user: res.body.user };
}

describe('Focus Sessions API — Privacy & Isolation', () => {
  test('requires authentication', async () => {
    const res = await request(app).post('/api/focus-sessions').send({ durationMinutes: 25 });
    expect(res.status).toBe(401);

    const summary = await request(app).get('/api/focus-sessions/summary');
    expect(summary.status).toBe(401);
  });

  test('ignores spoofed owner in body and assigns session owner from req.user.id', async () => {
    const alice = await registerUser('Alice', 'alice@example.com');
    const bob = await registerUser('Bob', 'bob@example.com');

    const res = await alice.agent.post('/api/focus-sessions').send({
      owner: bob.user.id,
      taskTitle: 'Deep work sprint',
      durationMinutes: 25,
    });

    expect(res.status).toBe(201);
    expect(res.body.session.owner).toBe(alice.user.id);
    expect(res.body.session.owner).not.toBe(bob.user.id);

    const bobSummary = await bob.agent.get('/api/focus-sessions/summary?tz=UTC&days=7');
    expect(bobSummary.status).toBe(200);
    expect(bobSummary.body.summary.totalMinutesThisWeek).toBe(0);
    expect(bobSummary.body.summary.totalSessionsThisWeek).toBe(0);

    const aliceSummary = await alice.agent.get('/api/focus-sessions/summary?tz=UTC&days=7');
    expect(aliceSummary.status).toBe(200);
    expect(aliceSummary.body.summary.totalMinutesThisWeek).toBe(25);
    expect(aliceSummary.body.summary.todayMinutes).toBe(25);
  });

  test('rejects taskId belonging to another user with 404', async () => {
    const alice = await registerUser('Alice', 'alice@example.com');
    const bob = await registerUser('Bob', 'bob@example.com');

    const taskRes = await alice.agent.post('/api/tasks').send({
      title: 'Alice private task',
      priority: 'high',
    });
    const aliceTaskId = taskRes.body.task.id;

    // Bob attempts to attach a focus session to Alice's task -> 404
    const bobAttempt = await bob.agent.post('/api/focus-sessions').send({
      taskId: aliceTaskId,
      durationMinutes: 25,
    });
    expect(bobAttempt.status).toBe(404);

    // Alice can attach to her own task -> 201
    const aliceOk = await alice.agent.post('/api/focus-sessions').send({
      taskId: aliceTaskId,
      durationMinutes: 25,
    });
    expect(aliceOk.status).toBe(201);
    expect(aliceOk.body.session.task).toBe(aliceTaskId);
    expect(aliceOk.body.session.taskTitle).toBe('Alice private task');
  });

  test('User B cannot delete User A focus session (returns 404)', async () => {
    const alice = await registerUser('Alice', 'alice@example.com');
    const bob = await registerUser('Bob', 'bob@example.com');

    const created = await alice.agent.post('/api/focus-sessions').send({
      taskTitle: 'Morning focus',
      durationMinutes: 25,
    });
    const sessionId = created.body.session.id;

    const bobDelete = await bob.agent.delete(`/api/focus-sessions/${sessionId}`);
    expect(bobDelete.status).toBe(404);

    const aliceDelete = await alice.agent.delete(`/api/focus-sessions/${sessionId}`);
    expect(aliceDelete.status).toBe(200);
  });
});
