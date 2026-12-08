/*
 * The API currently returns only totalClicks, lastClicked and createdAt per link.
 * Everything below is a stand-in for click-level data (timeline, referrers, devices,
 * countries, hours). It is deterministic per short code and always sums to the real
 * total, so swapping in real endpoints later only means replacing buildBreakdown().
 */

export function hashStr(s) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function rng(seed) {
  let a = seed;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function distribute(total, weights) {
  const sum = weights.reduce((a, b) => a + b, 0) || 1;
  const raw = weights.map((w) => (w / sum) * total);
  const base = raw.map(Math.floor);
  let remainder = total - base.reduce((a, b) => a + b, 0);
  raw
    .map((v, i) => [v - base[i], i])
    .sort((a, b) => b[0] - a[0])
    .forEach(([, i]) => {
      if (remainder > 0) {
        base[i] += 1;
        remainder -= 1;
      }
    });
  return base;
}

const startOfDay = (d) => {
  const x = new Date(d);
  x.setHours(0, 0, 0, 0);
  return x;
};
const dayLabel = (d) => d.toLocaleDateString(undefined, { month: "short", day: "numeric" });
const hourLabel = (h) => `${h % 12 === 0 ? 12 : h % 12}${h < 12 ? "am" : "pm"}`;

export function buildBreakdown({ shortCode, clicks, createdAt }) {
  if (!clicks) return null;
  const r = rng(hashStr(shortCode));
  const today = startOfDay(new Date());
  const created = startOfDay(createdAt || today);

  const days = [];
  for (let i = 29; i >= 0; i--) {
    const d = new Date(today);
    d.setDate(d.getDate() - i);
    days.push(d);
  }
  const weights = days.map((d) => {
    if (d < created) return 0;
    const age = (d - created) / 864e5;
    const launchBoost = 1 + 2.2 * Math.exp(-age / 5);
    const weekend = d.getDay() === 0 || d.getDay() === 6 ? 0.65 : 1;
    return launchBoost * weekend * (0.6 + r() * 0.8);
  });
  if (!weights.some((w) => w > 0)) weights[weights.length - 1] = 1;
  const timeline = distribute(clicks, weights).map((value, i) => ({ label: dayLabel(days[i]), value }));

  const hourWeights = Array.from(
    { length: 24 },
    (_, h) => 0.15 + Math.exp(-((h - 10) ** 2) / 18) + 0.9 * Math.exp(-((h - 20) ** 2) / 14) + r() * 0.15
  );
  const hours = distribute(clicks, hourWeights).map((value, h) => ({ label: hourLabel(h), value }));

  const split = (names, base) =>
    distribute(clicks, names.map((_, i) => base[i] * (0.75 + r() * 0.5)))
      .map((value, i) => ({ label: names[i], value }))
      .sort((a, b) => b.value - a.value);

  return {
    timeline,
    hours,
    referrers: split(["Direct or unknown", "google.com", "linkedin.com", "x.com", "github.com", "reddit.com"], [10, 7, 4, 3, 2.5, 1.5]),
    devices: split(["Mobile", "Desktop", "Tablet"], [6, 4, 0.6]),
    countries: split(["India", "United States", "Germany", "United Kingdom", "Singapore", "Other"], [8, 5, 2.2, 2, 1.4, 2.5]),
  };
}

/* Sample workspace so the dashboard can be previewed without a running backend */
const SAMPLE_ROWS = [
  ["launch-notes", "https://docs.example.com/releases/2026-launch-notes", 18, null, 4210],
  ["docs-start", "https://docs.example.com/guides/getting-started", 9, null, 3187],
  ["gh-repo", "https://github.com/example-org/shortly", 11, null, 1942],
  ["winter-sale", "https://store.example.com/campaigns/winter-sale?utm_source=sms", 6, 30, 1275],
  ["press-kit", "https://example.com/press/press-kit.zip", 12, 60, 688],
  ["q4-report", "https://reports.example.com/2026/q4/summary.pdf", 3, 7, 402],
  ["k6-results", "https://example.com/engineering/load-test-results", 13, null, 233],
  ["beta-signup", "https://forms.example.com/beta/signup", 20, 14, 96],
  ["team-offsite", "https://calendar.example.com/events/team-offsite", 0, 2, 0],
];

export function buildSampleLinks() {
  const now = Date.now();
  return SAMPLE_ROWS.map(([shortCode, longUrl, daysAgo, expiresIn, clicks]) => {
    const created = now - daysAgo * 864e5 - 3 * 36e5;
    const expires = expiresIn ? created + expiresIn * 864e5 : null;
    const lastBound = expires && expires < now ? expires : now;
    return {
      shortCode,
      shortUrl: `https://shortly.sample/${shortCode}`,
      longUrl,
      createdAt: new Date(created).toISOString(),
      expiresAt: expires ? new Date(expires).toISOString() : null,
      clicks,
      lastClicked: clicks ? new Date(lastBound - (hashStr(shortCode) % 20) * 36e5 - 6e5).toISOString() : null,
      syncedAt: new Date(now).toISOString(),
      sample: true,
    };
  });
}
