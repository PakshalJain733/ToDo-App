const bcrypt = require('bcryptjs');
const User = require('../models/User');
const Task = require('../models/Task');
const FocusSession = require('../models/FocusSession');

const DEMO_USERS = [
  {
    name: 'Aarav Mehta',
    email: 'demo@tempo.app',
    password: 'DemoPassword123!',
  },
  {
    name: 'Maya Patel',
    email: 'maya@tempo.app',
    password: 'DemoPassword123!',
  },
];

function hoursFromNow(hours) {
  return new Date(Date.now() + hours * 60 * 60 * 1000);
}

function todayAtLocalHour(hour, minute = 0) {
  const d = new Date();
  d.setHours(hour, minute, 0, 0);
  return d;
}

function daysAgoAtHour(daysAgo, hour = 14, minute = 0) {
  const d = new Date();
  d.setDate(d.getDate() - daysAgo);
  d.setHours(hour, minute, 0, 0);
  return d;
}

async function seedDemoData({ quiet = false } = {}) {
  const passwordHash = await bcrypt.hash(DEMO_USERS[0].password, 10);

  const createdUsers = [];
  for (const u of DEMO_USERS) {
    let user = await User.findOne({ email: u.email });
    if (!user) {
      user = await User.create({
        name: u.name,
        email: u.email,
        passwordHash,
      });
    }
    createdUsers.push(user);
  }

  const [aarav, maya] = createdUsers;

  // Idempotent reset of demo users' tasks
  await Task.deleteMany({ owner: { $in: [aarav._id, maya._id] } });
  await FocusSession.deleteMany({ owner: { $in: [aarav._id, maya._id] } });

  const aaravTasks = [
    // Today - Morning
    {
      owner: aarav._id,
      title: 'Review Q4 sprint priorities',
      description: 'Check roadmap blockers and finalize top 3 deliverables for the week.',
      priority: 'high',
      status: 'completed',
      dueDate: todayAtLocalHour(9, 30),
      completedAt: todayAtLocalHour(9, 12),
    },
    {
      owner: aarav._id,
      title: 'Reply to design feedback thread',
      description: 'Confirm spacing adjustments on the mobile navigation bar.',
      priority: 'medium',
      status: 'pending',
      dueDate: todayAtLocalHour(11, 0),
    },
    // Today - Afternoon
    {
      owner: aarav._id,
      title: 'Finalize API documentation draft',
      description: 'Document query parameters, pagination shape, and auth cookie behavior.',
      priority: 'high',
      status: 'pending',
      dueDate: todayAtLocalHour(15, 0),
    },
    {
      owner: aarav._id,
      title: 'Order standing desk cable tray',
      description: 'Check dimensions for the under-desk mount before ordering.',
      priority: 'low',
      status: 'completed',
      dueDate: todayAtLocalHour(13, 30),
      completedAt: todayAtLocalHour(13, 20),
    },
    // Today - Evening
    {
      owner: aarav._id,
      title: 'Evening run — 5 km loop',
      description: 'Easy recovery pace around the park before sunset.',
      priority: 'low',
      status: 'pending',
      dueDate: todayAtLocalHour(19, 0),
    },
    {
      owner: aarav._id,
      title: 'Read 20 pages of Designing Data-Intensive Applications',
      description: 'Chapter 5: Replication & leader election notes.',
      priority: 'medium',
      status: 'pending',
      dueDate: todayAtLocalHour(21, 15),
    },
    // Overdue tasks
    {
      owner: aarav._id,
      title: 'Submit monthly expense report',
      description: 'Attach travel receipts and software subscription invoices.',
      priority: 'high',
      status: 'pending',
      dueDate: hoursFromNow(-50),
    },
    {
      owner: aarav._id,
      title: 'Renew domain SSL certificate reminder',
      description: 'Verify auto-renewal is active on staging and production.',
      priority: 'medium',
      status: 'pending',
      dueDate: hoursFromNow(-22),
    },
    // Upcoming tasks
    {
      owner: aarav._id,
      title: 'Prepare demo slides for Friday review',
      description: 'Highlight latency improvements and onboarding flow.',
      priority: 'high',
      status: 'pending',
      dueDate: hoursFromNow(28),
    },
    {
      owner: aarav._id,
      title: 'Schedule dental checkup',
      description: 'Prefer a morning slot next week.',
      priority: 'low',
      status: 'pending',
      dueDate: hoursFromNow(74),
    },
    {
      owner: aarav._id,
      title: 'Update dependencies and run audit',
      description: 'Review minor bumps and re-run test suite.',
      priority: 'medium',
      status: 'pending',
      dueDate: hoursFromNow(110),
    },
    // Past completed tasks for insights chart & streak
    {
      owner: aarav._id,
      title: 'Refactor auth middleware error codes',
      description: 'Return consistent JSON envelope across 401/403 responses.',
      priority: 'high',
      status: 'completed',
      dueDate: daysAgoAtHour(1, 17, 0),
      completedAt: daysAgoAtHour(1, 15, 40),
    },
    {
      owner: aarav._id,
      title: 'Clean up old local git branches',
      description: '',
      priority: 'low',
      status: 'completed',
      dueDate: daysAgoAtHour(1, 19, 0),
      completedAt: daysAgoAtHour(1, 18, 25),
    },
    {
      owner: aarav._id,
      title: 'Write unit tests for date parser',
      description: 'Cover relative days, explicit times, and priority markers.',
      priority: 'high',
      status: 'completed',
      dueDate: daysAgoAtHour(2, 16, 0),
      completedAt: daysAgoAtHour(2, 15, 10),
    },
    {
      owner: aarav._id,
      title: 'Book train tickets for weekend trip',
      description: '',
      priority: 'medium',
      status: 'completed',
      dueDate: daysAgoAtHour(2, 18, 0),
      completedAt: daysAgoAtHour(2, 20, 15), // late completion for realistic on-time %
    },
    {
      owner: aarav._id,
      title: 'Set up staging environment variables',
      description: 'Verify cookie flags and CORS origin.',
      priority: 'medium',
      status: 'completed',
      dueDate: daysAgoAtHour(3, 14, 0),
      completedAt: daysAgoAtHour(3, 13, 30),
    },
    {
      owner: aarav._id,
      title: 'Grocery run for the week',
      description: 'Oats, coffee beans, greens, berries, olive oil.',
      priority: 'low',
      status: 'completed',
      dueDate: daysAgoAtHour(4, 18, 0),
      completedAt: daysAgoAtHour(4, 17, 45),
    },
    {
      owner: aarav._id,
      title: 'Draft personal quarterly goals',
      description: 'Focus on deep work blocks and consistent sleep schedule.',
      priority: 'medium',
      status: 'completed',
      dueDate: daysAgoAtHour(5, 20, 0),
      completedAt: daysAgoAtHour(5, 19, 20),
    },
    {
      owner: aarav._id,
      title: 'Archive completed Q3 design files',
      description: '',
      priority: 'low',
      status: 'completed',
      dueDate: daysAgoAtHour(6, 16, 0),
      completedAt: daysAgoAtHour(6, 15, 5),
    },
  ];

  const mayaTasks = [
    {
      owner: maya._id,
      title: 'Maya private task — contract review',
      description: 'Confidential draft review. Should never be visible to other users.',
      priority: 'high',
      status: 'pending',
      dueDate: todayAtLocalHour(16, 0),
    },
    {
      owner: maya._id,
      title: 'Maya private task — book studio session',
      description: 'Confirm acoustic room availability for next Thursday.',
      priority: 'medium',
      status: 'pending',
      dueDate: hoursFromNow(36),
    },
    {
      owner: maya._id,
      title: 'Maya private task — pay utility bill',
      description: '',
      priority: 'low',
      status: 'completed',
      dueDate: daysAgoAtHour(1, 18, 0),
      completedAt: daysAgoAtHour(1, 12, 0),
    },
  ];

  await Task.insertMany([...aaravTasks, ...mayaTasks]);

  const aaravSessions = [
    { owner: aarav._id, taskTitle: 'Finalize API documentation draft', durationMinutes: 25, completedAt: daysAgoAtHour(0, 11, 30) },
    { owner: aarav._id, taskTitle: 'Review Q4 sprint priorities', durationMinutes: 25, completedAt: daysAgoAtHour(1, 10, 0) },
    { owner: aarav._id, taskTitle: 'Refactor auth middleware error codes', durationMinutes: 50, completedAt: daysAgoAtHour(1, 15, 0) },
    { owner: aarav._id, taskTitle: 'Write unit tests for date parser', durationMinutes: 25, completedAt: daysAgoAtHour(2, 14, 30) },
    { owner: aarav._id, taskTitle: 'Set up staging environment variables', durationMinutes: 25, completedAt: daysAgoAtHour(3, 13, 0) },
    { owner: aarav._id, taskTitle: 'Draft personal quarterly goals', durationMinutes: 30, completedAt: daysAgoAtHour(5, 19, 0) },
  ];
  await FocusSession.insertMany(aaravSessions);

  if (!quiet) {
    console.log('Seeded demo accounts:');
    for (const u of DEMO_USERS) {
      console.log(`  - ${u.email} / ${u.password}`);
    }
    console.log(`Seeded ${aaravTasks.length} tasks for Aarav and ${mayaTasks.length} tasks for Maya.`);
  }
}

module.exports = { seedDemoData, DEMO_USERS };
