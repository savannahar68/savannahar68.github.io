// Writes assets/contrib.json from GitHub's contribution calendar.
// Run by .github/workflows/contrib.yml once a day; needs GITHUB_TOKEN.
import { writeFileSync } from 'node:fs';

const USER = 'savannahar68';
const token = process.env.GITHUB_TOKEN;
if (!token) throw new Error('GITHUB_TOKEN is not set');

async function gql(query) {
  const res = await fetch('https://api.github.com/graphql', {
    method: 'POST',
    headers: { Authorization: `bearer ${token}`, 'Content-Type': 'application/json', 'User-Agent': 'contrib-json' },
    body: JSON.stringify({ query }),
  });
  const body = await res.json();
  if (!res.ok || body.errors) throw new Error(JSON.stringify(body.errors ?? body));
  return body.data;
}

const { user } = await gql(`{ user(login: "${USER}") { contributionsCollection { contributionYears } } }`);
const years = user.contributionsCollection.contributionYears;

// One aliased sub-query per year: the API caps a collection at one year.
const parts = years.map((y) => `y${y}: contributionsCollection(from: "${y}-01-01T00:00:00Z", to: "${y}-12-31T23:59:59Z") {
  contributionCalendar { weeks { contributionDays { date contributionCount } } } }`);
const data = await gql(`{ user(login: "${USER}") { ${parts.join('\n')} } }`);

const today = new Date().toISOString().slice(0, 10);
const byDate = new Map();
for (const y of years) {
  for (const w of data.user[`y${y}`].contributionCalendar.weeks) {
    for (const d of w.contributionDays) if (d.date <= today) byDate.set(d.date, d.contributionCount);
  }
}
const days = [...byDate.entries()].sort((a, b) => (a[0] < b[0] ? -1 : 1));
if (days.length < 365) throw new Error(`only ${days.length} days returned, refusing to write`);

const total = days.reduce((s, [, c]) => s + c, 0);
const first = days.find(([, c]) => c > 0)?.[0] ?? days[0][0];

let longest = { n: 0, start: null, end: null };
let run = { n: 0, start: null, end: null };
for (const [date, c] of days) {
  if (c > 0) {
    run = run.n ? { n: run.n + 1, start: run.start, end: date } : { n: 1, start: date, end: date };
    if (run.n > longest.n) longest = run;
  } else {
    run = { n: 0, start: null, end: null };
  }
}
// A day with nothing yet does not break the streak until it is over.
let i = days.length - 1;
if (days[i][1] === 0) i -= 1;
let current = { n: 0, start: null, end: null };
for (; i >= 0 && days[i][1] > 0; i -= 1) {
  current = { n: current.n + 1, start: days[i][0], end: current.end ?? days[i][0] };
}

const out = { user: USER, updated: today, total, first, current, longest, days: days.slice(-371) };
writeFileSync(new URL('../assets/contrib.json', import.meta.url), JSON.stringify(out) + '\n');
console.log(`total ${total}, current ${current.n}, longest ${longest.n}, ${out.days.length} days`);
