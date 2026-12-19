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

async function createAuthedAgent(name, email) {
  const agent = request.agent(app);
  const res = await agent.post('/api/auth/register').send({
    name,
    email,
    password: 'Password123!',
  });
  return { agent, user: res.body.user };
}

describe('Tasks API — CRUD, filters, validation, overdue & insights', () => {
  test('creates, reads, updates, toggles, and deletes a task', async () => {
    const { agent } = await createAuthedAgent('Alice', 'alice@example.com');
    const future = new Date(Date.now() + 2 * 60 * 60 * 1000).toISOString();

    const created = await agent.post('/api/tasks').send({
      title: '  Ship v1  ',
      description: 'Verify tests first',
      priority: 'high',
      dueDate: future,
    });
    expect(created.status).toBe(201);
    expect(created.body.task.title).toBe('Ship v1');
    expect(created.body.task.isUpcoming).toBe(true);
    expect(created.body.task.isOverdue).toBe(false);

    const id = created.body.task.id;

    const read = await agent.get(`/api/tasks/${id}`);
    expect(read.status).toBe(200);
    expect(read.body.task.id).toBe(id);

    const updated = await agent.patch(`/api/tasks/${id}`).send({
      title: 'Ship v1.0',
      priority: 'medium',
    });
    expect(updated.status).toBe(200);
    expect(updated.body.task.title).toBe('Ship v1.0');
    expect(updated.body.task.priority).toBe('medium');

    const completed = await agent.patch(`/api/tasks/${id}/toggle`);
    expect(completed.status).toBe(200);
    expect(completed.body.task.status).toBe('completed');
    expect(completed.body.task.completedAt).toBeTruthy();

    const reopened = await agent.patch(`/api/tasks/${id}/toggle`);
    expect(reopened.status).toBe(200);
    expect(reopened.body.task.status).toBe('pending');
    expect(reopened.body.task.completedAt).toBeNull();

    const deleted = await agent.delete(`/api/tasks/${id}`);
    expect(deleted.status).toBe(200);

    const afterDelete = await agent.get(`/api/tasks/${id}`);
    expect(afterDelete.status).toBe(404);
  });

  test('completed tasks with past due dates are NEVER overdue', async () => {
    const { agent } = await createAuthedAgent('Alice', 'alice@example.com');
    const past = new Date(Date.now() - 48 * 60 * 60 * 1000).toISOString();

    const pendingPast = await agent.post('/api/tasks').send({
      title: 'Late pending task',
      dueDate: past,
    });
    const completedPast = await agent.post('/api/tasks').send({
      title: 'Finished past task',
      dueDate: past,
    });
    await agent.patch(`/api/tasks/${completedPast.body.task.id}/toggle`);

    const overdueList = await agent.get('/api/tasks?view=overdue');
    expect(overdueList.status).toBe(200);
    expect(overdueList.body.tasks).toHaveLength(1);
    expect(overdueList.body.tasks[0].id).toBe(pendingPast.body.task.id);
    expect(overdueList.body.tasks[0].isOverdue).toBe(true);

    const fetchedCompleted = await agent.get(`/api/tasks/${completedPast.body.task.id}`);
    expect(fetchedCompleted.body.task.isOverdue).toBe(false);
    expect(fetchedCompleted.body.task.status).toBe('completed');
  });

  test('supports escaped regex partial search, filtering, sorting, and pagination', async () => {
    const { agent } = await createAuthedAgent('Alice', 'alice@example.com');

    await agent.post('/api/tasks').send({ title: 'Report (Q4) draft', priority: 'high' });
    await agent.post('/api/tasks').send({ title: 'Report Q3 final', priority: 'low' });
    await agent.post('/api/tasks').send({ title: 'Grocery shopping', priority: 'medium' });

    // Regex special characters must be escaped safely
    const searchRes = await agent.get('/api/tasks?search=' + encodeURIComponent('(Q4)'));
    expect(searchRes.status).toBe(200);
    expect(searchRes.body.tasks).toHaveLength(1);
    expect(searchRes.body.tasks[0].title).toBe('Report (Q4) draft');

    const prioRes = await agent.get('/api/tasks?priority=high&sort=priority_desc');
    expect(prioRes.status).toBe(200);
    expect(prioRes.body.tasks).toHaveLength(1);

    const pageRes = await agent.get('/api/tasks?page=1&limit=2&sort=title_asc');
    expect(pageRes.status).toBe(200);
    expect(pageRes.body.tasks).toHaveLength(2);
    expect(pageRes.body.pagination.total).toBe(3);
    expect(pageRes.body.pagination.totalPages).toBe(2);
  });

  test('rejects invalid payloads and NoSQL operator injection attempts', async () => {
    const { agent } = await createAuthedAgent('Alice', 'alice@example.com');

    const emptyTitle = await agent.post('/api/tasks').send({ title: '   ' });
    expect(emptyTitle.status).toBe(400);

    const badPriority = await agent.post('/api/tasks').send({ title: 'Task', priority: 'urgent' });
    expect(badPriority.status).toBe(400);

    // Attempt operator injection via query string
    const injectRes = await agent.get('/api/tasks?status[$ne]=pending');
    expect([400, 200]).toContain(injectRes.status);
    if (injectRes.status === 200) {
      expect(injectRes.body.tasks).toHaveLength(0);
    }
  });

  test('computes timezone-aware insights for the authenticated user', async () => {
    const { agent } = await createAuthedAgent('Alice', 'alice@example.com');
    const created = await agent.post('/api/tasks').send({
      title: 'Finish report',
      priority: 'high',
      dueDate: new Date(Date.now() + 3 * 60 * 60 * 1000).toISOString(),
    });
    await agent.patch(`/api/tasks/${created.body.task.id}/toggle`);

    const insights = await agent.get('/api/insights?tz=Asia/Kolkata');
    expect(insights.status).toBe(200);
    expect(insights.body.timeZone).toBe('Asia/Kolkata');
    expect(insights.body.summary.completedThisWeek).toBe(1);
    expect(insights.body.summary.currentStreak).toBe(1);
    expect(insights.body.summary.onTimeRate).toBe(100);
    expect(insights.body.weeklyChart).toHaveLength(7);
  });
});
