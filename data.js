// Mock data for WorkRadar. Persona: Engineering Manager of a 7-person team.
export const TEAM = [
  { id: 'me', name: 'You (Priya)', role: 'Engineering Manager' },
  { id: 'arjun', name: 'Arjun Mehta', role: 'Senior Engineer' },
  { id: 'sara', name: 'Sara Lindqvist', role: 'Backend Engineer' },
  { id: 'dev', name: 'Dev Patel', role: 'Frontend Engineer' },
  { id: 'mei', name: 'Mei Chen', role: 'QA Engineer' },
  { id: 'tom', name: 'Tom Okafor', role: 'DevOps Engineer' },
  { id: 'lena', name: 'Lena Novak', role: 'Mobile Engineer' },
];

// dueInHours: negative = overdue, null = no deadline. ageHours = time since last movement.
export const ITEMS = [
  {
    id: 'WR-101', source: 'jira', type: 'blocker', impact: 3,
    title: 'Checkout API returns 500 for EU customers',
    desc: 'Payment confirmation fails for EU-region users after yesterday\'s deploy. ~4% of checkouts affected. Release 4.2 is gated on this.',
    assignee: 'sara', blockedPerson: 'dev', dueInHours: -2, ageHours: 20,
    thread: [
      { who: 'dev', minsAgo: 190, text: 'Cannot finish the checkout UI QA until this is fixed. Blocked.' },
      { who: 'sara', minsAgo: 95, text: 'Reproduced. Looks like a currency-rounding config missing for EU region.' },
      { who: 'mei', minsAgo: 40, text: 'Attached HAR files and 12 failing sessions to the ticket.' },
    ],
  },
  {
    id: 'WR-102', source: 'github', type: 'review', impact: 2,
    title: 'PR #482 awaiting review for 3 days: auth token refresh',
    desc: 'Arjun\'s PR fixes silent logouts on mobile. No reviewer has responded. Two other PRs depend on it.',
    assignee: 'me', blockedPerson: 'arjun', dueInHours: 6, ageHours: 72,
    thread: [
      { who: 'arjun', minsAgo: 4300, text: 'Ready for review. Small diff, mostly tests.' },
      { who: 'arjun', minsAgo: 120, text: 'Gentle bump. Lena\'s PR is stacked on this one.' },
    ],
  },
  {
    id: 'WR-103', source: 'slack', type: 'incident', impact: 3,
    title: 'Elevated latency on search service (p95 2.4s)',
    desc: 'Alert fired in #ops-alerts 35 minutes ago. Tom is investigating; suspected index rebuild contention.',
    assignee: 'tom', blockedPerson: null, dueInHours: 1, ageHours: 0.6,
    thread: [
      { who: 'tom', minsAgo: 30, text: 'Looking into it. Rebuild job started at 09:10, likely related.' },
      { who: 'tom', minsAgo: 12, text: 'Paused the rebuild. Latency recovering, monitoring.' },
    ],
  },
  {
    id: 'WR-104', source: 'email', type: 'decision', impact: 2,
    title: 'Design needs sign-off on onboarding v2 scope',
    desc: 'Design lead emailed asking for a go/no-go on the 3-step onboarding by end of day so the sprint can be planned.',
    assignee: 'me', blockedPerson: null, dueInHours: 5, ageHours: 9,
    thread: [
      { who: 'me', minsAgo: 540, text: 'Received. Will review with the team.' },
    ],
  },
  {
    id: 'WR-105', source: 'jira', type: 'blocker', impact: 2,
    title: 'Staging environment down: blocks mobile regression run',
    desc: 'Staging DB migration failed overnight. Lena and Mei cannot run the regression suite for the mobile release.',
    assignee: 'tom', blockedPerson: 'lena', dueInHours: 8, ageHours: 11,
    thread: [
      { who: 'lena', minsAgo: 300, text: 'Still no staging. Regression run is blocked.' },
      { who: 'tom', minsAgo: 150, text: 'Migration rollback is in progress, ETA 1 hour.' },
    ],
  },
  {
    id: 'WR-106', source: 'github', type: 'update', impact: 1,
    title: 'PR #479 merged: dashboard export to CSV',
    desc: 'Dev merged the CSV export feature. CI green, deployed to staging.',
    assignee: 'dev', blockedPerson: null, dueInHours: null, ageHours: 3,
    thread: [{ who: 'dev', minsAgo: 180, text: 'Merged and deployed to staging.' }],
  },
  {
    id: 'WR-107', source: 'jira', type: 'task', impact: 2,
    title: 'Sprint 24 retro action items overdue',
    desc: 'Three retro action items from two sprints ago still have no owner.',
    assignee: null, blockedPerson: null, dueInHours: -24, ageHours: 96,
    thread: [],
  },
  {
    id: 'WR-108', source: 'slack', type: 'question', impact: 1,
    title: 'Sara asks about on-call rotation swap for next week',
    desc: 'Sara posted in #eng-team asking to swap on-call with Arjun for the week of the 22nd.',
    assignee: 'me', blockedPerson: null, dueInHours: 48, ageHours: 5,
    thread: [{ who: 'sara', minsAgo: 300, text: 'Can I swap on-call with Arjun next week? Travelling Tue-Thu.' }],
  },
  {
    id: 'WR-109', source: 'jira', type: 'task', impact: 1,
    title: 'Update API docs for v3 pagination',
    desc: 'Docs lag behind the shipped pagination change. Support has raised two tickets.',
    assignee: 'mei', blockedPerson: null, dueInHours: 72, ageHours: 30,
    thread: [],
  },
  {
    id: 'WR-110', source: 'email', type: 'update', impact: 1,
    title: 'Vendor: SSL certificate renewal notice',
    desc: 'Certificate for api.example.com expires in 21 days. Auto-renew is enabled; verify it succeeds.',
    assignee: 'tom', blockedPerson: null, dueInHours: 24 * 21, ageHours: 14,
    thread: [],
  },
  {
    id: 'WR-111', source: 'github', type: 'review', impact: 1,
    title: 'PR #485 ready for review: tooltip accessibility fixes',
    desc: 'Dev opened a small a11y PR. Low risk, needs one approval.',
    assignee: 'arjun', blockedPerson: null, dueInHours: 30, ageHours: 4,
    thread: [{ who: 'dev', minsAgo: 240, text: 'Small one, ARIA labels and focus order.' }],
  },
  {
    id: 'WR-112', source: 'slack', type: 'update', impact: 1,
    title: 'Lena shipped push-notification opt-in to 10% rollout',
    desc: 'Rollout started at 8:30. No crash spike so far.',
    assignee: 'lena', blockedPerson: null, dueInHours: null, ageHours: 2,
    thread: [{ who: 'lena', minsAgo: 110, text: 'Rolled out to 10%. Watching crash-free rate.' }],
  },
];
