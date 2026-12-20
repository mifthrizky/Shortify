import { mkdir } from 'node:fs/promises';
import { spawn, spawnSync } from 'node:child_process';
import { createServer } from 'node:net';
import { get } from 'node:http';
import { setTimeout as delay } from 'node:timers/promises';
import { createRequire } from 'node:module';
import { fileURLToPath, URL } from 'node:url';
import process from 'node:process';
import path from 'node:path';
import { chromium } from 'playwright';

async function findAvailablePort() {
  const probe = createServer();
  await new Promise((resolve, reject) => {
    probe.once('error', reject);
    probe.listen(0, '127.0.0.1', resolve);
  });
  const { port } = probe.address();
  await new Promise((resolve, reject) => {
    probe.close((error) => (error ? reject(error) : resolve()));
  });
  return port;
}

const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const clientRequire = createRequire(path.join(rootDir, 'client', 'package.json'));
const viteEntry = clientRequire.resolve('vite');
const vitePackageDir = path.dirname(path.dirname(path.dirname(viteEntry)));
const screenshotDir = path.join(rootDir, 'docs', 'screenshots');
let appUrl;
const dayMs = 24 * 60 * 60 * 1000;
const clicksPerDay = [5, 7, 8, 6, 12, 17, 17];
const referrers = [
  { referrer: 'https://github.com/shortify', referrerHost: 'github.com' },
  { referrer: 'https://www.linkedin.com/', referrerHost: 'linkedin.com' },
  { referrer: 'https://x.com/shortify', referrerHost: 'x.com' },
  { referrer: 'https://mail.example.com/', referrerHost: 'mail.example.com' },
  { referrer: null, referrerHost: null },
];
const referrerOrder = [0, 1, 2, 0, 1, 3, 0, 2, 4];
const userAgents = ['Chrome · Windows', 'Safari · iPhone', 'Firefox · macOS'];
const now = new Date();
const dateOffset = (days) => new Date(now.getTime() - days * dayMs).toISOString();
const demoLinks = [
  {
    id: 1,
    shortCode: 'product-launch',
    title: 'Product Launch Campaign',
    originalUrl: 'https://example.com/product-launch',
    clicksCount: 72,
    isActive: true,
    createdAt: dateOffset(12),
  },
  {
    id: 2,
    shortCode: 'creator-kit',
    title: 'Creator Starter Kit',
    originalUrl: 'https://example.com/creator-kit',
    clicksCount: 28,
    isActive: true,
    createdAt: dateOffset(9),
  },
  {
    id: 3,
    shortCode: 'product-tour',
    title: 'Product Walkthrough',
    originalUrl: 'https://example.com/product-tour',
    clicksCount: 19,
    isActive: true,
    createdAt: dateOffset(6),
  },
  {
    id: 4,
    shortCode: 'release-notes',
    title: 'April Release Notes',
    originalUrl: 'https://example.com/release-notes',
    clicksCount: 11,
    isActive: false,
    createdAt: dateOffset(3),
  },
  {
    id: 5,
    shortCode: 'demo-docs',
    title: 'MDN HTTP 302 Documentation',
    originalUrl: 'https://developer.mozilla.org/en-US/docs/Web/HTTP/Status/302',
    clicksCount: 3,
    isActive: true,
    createdAt: dateOffset(1),
  },
].map((link) => ({
  ...link,
  userId: 1,
  shortUrl: `http://localhost:3000/${link.shortCode}`,
  updatedAt: link.createdAt,
}));

function makeRecentClicks() {
  return Array.from({ length: 20 }, (_, index) => {
    const sourceIndex = referrerOrder[index % referrerOrder.length];
    const source = referrers[sourceIndex];
    return {
      id: index + 1,
      clickedAt: new Date(now.getTime() - index * 48 * 60 * 1000).toISOString(),
      referrer: source.referrer,
      referrerHost: source.referrerHost,
      userAgent: userAgents[index % userAgents.length],
    };
  });
}

function makeAnalytics() {
  const today = new Date();
  today.setUTCHours(12, 0, 0, 0);
  let sequence = 0;
  const dailyClicks = clicksPerDay.map((clicks, dayIndex) => {
    const date = new Date(today.getTime() - (clicksPerDay.length - dayIndex - 1) * dayMs);
    return { date: date.toISOString().slice(0, 10), clicks };
  });
  const referrerCounts = new Map();

  clicksPerDay.forEach((count) => {
    for (let clickIndex = 0; clickIndex < count; clickIndex += 1) {
      const source = referrers[referrerOrder[sequence % referrerOrder.length]];
      const name = source.referrerHost ?? 'Direct / Unknown';
      referrerCounts.set(name, (referrerCounts.get(name) ?? 0) + 1);
      sequence += 1;
    }
  });

  return {
    link: demoLinks[0],
    days: 7,
    totalClicks: 72,
    periodClicks: 72,
    uniqueVisitors: 32,
    dailyClicks,
    topReferrers: [...referrerCounts.entries()]
      .map(([referrer, clicks]) => ({ referrer, clicks }))
      .sort((a, b) => b.clicks - a.clicks),
    recentClicks: makeRecentClicks(),
  };
}

const analytics = makeAnalytics();
const profile = {
  id: 1,
  name: 'Demo User',
  email: 'demo@shortify.local',
  createdAt: dateOffset(30),
};

async function fulfillJson(route, status, payload) {
  await route.fulfill({
    status,
    contentType: 'application/json',
    body: JSON.stringify(payload),
  });
}

async function installApiMocks(context) {
  await context.route('**/api/**', async (route) => {
    const requestUrl = new URL(route.request().url());
    const { pathname } = requestUrl;

    if (pathname === '/api/auth/me') {
      await fulfillJson(route, 200, { data: { user: profile } });
      return;
    }

    if (pathname === '/api/links') {
      const orderedLinks = [...demoLinks].sort((a, b) =>
        requestUrl.searchParams.get('sort') === 'clicks'
          ? b.clicksCount - a.clicksCount
          : b.createdAt.localeCompare(a.createdAt),
      );
      await fulfillJson(route, 200, {
        data: orderedLinks,
        pagination: { page: 1, limit: 10, total: orderedLinks.length, totalPages: 1 },
      });
      return;
    }

    if (pathname === '/api/links/1/analytics') {
      await fulfillJson(route, 200, { data: analytics });
      return;
    }

    await fulfillJson(route, 404, {
      error: { code: 'NOT_FOUND', message: 'Screenshot mock endpoint not found.' },
    });
  });
}

async function waitForServer(server) {
  const deadline = Date.now() + 30_000;
  while (Date.now() < deadline) {
    if (server.exitCode !== null) throw new Error('Vite exited before becoming ready.');
    const isReady = await new Promise((resolve) => {
      const request = get(appUrl, (response) => {
        response.resume();
        resolve(response.statusCode >= 200 && response.statusCode < 400);
      });
      request.on('error', () => resolve(false));
    });
    if (isReady) return;
    await delay(250);
  }
  throw new Error(`Timed out waiting for Vite at ${appUrl}.`);
}

async function revealLandingSections(page) {
  const pageHeight = await page.evaluate('document.documentElement.scrollHeight');
  for (let y = 0; y < pageHeight; y += 600) {
    await page.evaluate('scrollY => window.scrollTo(0, scrollY)', y);
    await page.waitForTimeout(120);
  }
  await page.evaluate('window.scrollTo(0, 0)');
  await page.waitForTimeout(500);
}

async function stopVite(server) {
  if (server.exitCode !== null || !server.pid) return;
  if (process.platform === 'win32') {
    spawnSync('taskkill.exe', ['/pid', String(server.pid), '/t', '/f'], { stdio: 'ignore' });
  } else {
    server.kill('SIGTERM');
  }
}

async function captureScreenshots() {
  const appPort = await findAvailablePort();
  appUrl = `http://127.0.0.1:${appPort}`;
  await mkdir(screenshotDir, { recursive: true });
  const viteCli = path.join(vitePackageDir, 'bin', 'vite.js');
  const vite = spawn(
    process.execPath,
    [viteCli, '--host', '127.0.0.1', '--port', String(appPort), '--strictPort'],
    { cwd: path.join(rootDir, 'client'), stdio: 'inherit' },
  );
  let browser;

  try {
    await waitForServer(vite);
    browser = await chromium.launch({ headless: true, channel: 'chrome' });

    const landingContext = await browser.newContext({ viewport: { width: 1440, height: 1050 } });
    const landingPage = await landingContext.newPage();
    await landingPage.goto(appUrl, { waitUntil: 'networkidle' });
    await revealLandingSections(landingPage);
    await landingPage.screenshot({
      path: path.join(screenshotDir, 'landing.png'),
      fullPage: true,
      animations: 'disabled',
    });
    await landingContext.close();

    const appContext = await browser.newContext({ viewport: { width: 1440, height: 1050 } });
    await appContext.addInitScript(
      "window.localStorage.setItem('shortify_token', 'readme-demo-token');",
    );
    await installApiMocks(appContext);

    const dashboardPage = await appContext.newPage();
    await dashboardPage.goto(`${appUrl}/dashboard`, { waitUntil: 'networkidle' });
    await dashboardPage.getByRole('heading', { name: 'Your Links' }).waitFor();
    await dashboardPage.locator('tbody tr').first().waitFor();
    await dashboardPage.getByLabel('Sort by').selectOption('clicks');
    await dashboardPage.getByText('Product Launch Campaign').first().waitFor();
    await dashboardPage.screenshot({
      path: path.join(screenshotDir, 'dashboard.png'),
      fullPage: true,
      animations: 'disabled',
    });

    const analyticsPage = await appContext.newPage();
    await analyticsPage.goto(`${appUrl}/dashboard/links/1`, { waitUntil: 'networkidle' });
    await analyticsPage.getByRole('heading', { name: 'Product Launch Campaign' }).waitFor();
    await analyticsPage.getByRole('heading', { name: 'Daily Clicks' }).waitFor();
    await analyticsPage.screenshot({
      path: path.join(screenshotDir, 'analytics.png'),
      fullPage: true,
      animations: 'disabled',
    });
    await appContext.close();

    process.stdout.write(`Screenshots saved in ${path.relative(rootDir, screenshotDir)}\n`);
  } finally {
    if (browser) await browser.close();
    await stopVite(vite);
  }
}

captureScreenshots().catch((error) => {
  const message = error instanceof Error ? (error.stack ?? error.message) : String(error);
  process.stderr.write(`${message}\n`);
  process.exitCode = 1;
});
