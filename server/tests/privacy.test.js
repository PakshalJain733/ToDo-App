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

describe('Cross-User Privacy & Isolation', () => {
  test('owner is always set server-side even if request body passes another owner id', async () => {
    const alice = await registerUser('Alice', 'alice@example.com');
    const bob = await registerUser('Bob', 'bob@example.com');

    const res = await alice.agent.post('/api/tasks').send({
      title: 'Alice task with spoofed owner',
      owner: bob.user.id,
    });

    expect(res.status).toBe(201);
    expect(res.body.task.owner).toBe(alice.user.id);
    expect(res.body.task.owner).not.toBe(bob.user.id);

    const bobList = await bob.agent.get('/api/tasks');
    expect(bobList.status).toBe(200);
    expect(bobList.body.tasks).toHaveLength(0);
  });

  test('User B cannot list, read, edit, complete, reopen, or delete User A tasks (returns 404)', async () => {
    const alice = await registerUser('Alice', 'alice@example.com');
    const bob = await registerUser('Bob', 'bob@example.com');

    const created = await alice.agent.post('/api/tasks').send({
      title: 'Alice secret roadmap',
      description: 'Top secret personal notes',
      priority: 'high',
    });
    expect(created.status).toBe(201);
    const taskId = created.body.task.id;

    // 1. List: Bob sees zero tasks and search doesn't leak Alice's task
    const bobList = await bob.agent.get('/api/tasks');
    expect(bobList.status).toBe(200);
    expect(bobList.body.tasks).toHaveLength(0);
    expect(bobList.body.counts.total).toBe(0);

    const bobSearch = await bob.agent.get('/api/tasks?search=secret');
    expect(bobSearch.status).toBe(200);
    expect(bobSearch.body.tasks).toHaveLength(0);

    // 2. Read: 404 (not 403)
    const bobRead = await bob.agent.get(`/api/tasks/${taskId}`);
    expect(bobRead.status).toBe(404);

    // 3. Edit: 404
    const bobEdit = await bob.agent.patch(`/api/tasks/${taskId}`).send({
      title: 'Tampered title',
      priority: 'low',
    });
    expect(bobEdit.status).toBe(404);

    // 4. Complete / toggle: 404
    const bobToggle = await bob.agent.patch(`/api/tasks/${taskId}/toggle`);
    expect(bobToggle.status).toBe(404);

    // 5. Reopen via PATCH status: 404
    const bobStatus = await bob.agent.patch(`/api/tasks/${taskId}`).send({ status: 'completed' });
    expect(bobStatus.status).toBe(404);

    // 6. Delete: 404
    const bobDelete = await bob.agent.delete(`/api/tasks/${taskId}`);
    expect(bobDelete.status).toBe(404);

    // Verify Alice's task is completely untouched
    const aliceRead = await alice.agent.get(`/api/tasks/${taskId}`);
    expect(aliceRead.status).toBe(200);
    expect(aliceRead.body.task.title).toBe('Alice secret roadmap');
    expect(aliceRead.body.task.status).toBe('pending');
    expect(aliceRead.body.task.priority).toBe('high');

    // Alice completes it, verify Bob still cannot reopen it
    const aliceComplete = await alice.agent.patch(`/api/tasks/${taskId}/toggle`);
    expect(aliceComplete.status).toBe(200);
    expect(aliceComplete.body.task.status).toBe('completed');

    const bobReopen = await bob.agent.patch(`/api/tasks/${taskId}/toggle`);
    expect(bobReopen.status).toBe(404);

    const aliceVerify = await alice.agent.get(`/api/tasks/${taskId}`);
    expect(aliceVerify.body.task.status).toBe('completed');

    // Insights are also isolated per user
    const bobInsights = await bob.agent.get('/api/insights');
    expect(bobInsights.status).toBe(200);
    expect(bobInsights.body.summary.totalTasks).toBe(0);
    expect(bobInsights.body.summary.completedTotal).toBe(0);
  });
});
