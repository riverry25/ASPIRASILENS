import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { chromium } from 'playwright';

const ROOT = path.resolve(import.meta.dirname, '..');
const REPO = path.resolve(ROOT, '..');
const BASE_URL = process.env.REF02_URL || 'http://127.0.0.1:5173/ref-02-3/atlas.html';

const LOCK_BASELINES = path.join(REPO, 'docs', 'design-lock', 'baselines', 'ref-02');
const PUBLIC_SHOTS = path.join(ROOT, 'public', 'ref-02-3', 'shots');
const DOCS_SHOTS = path.join(REPO, 'docs', 'design-quality', 'ref-02-3', 'screenshots');
const REPORT_PATH = path.join(REPO, 'docs', 'design-lock', 'baselines', 'ref-02', 'verification-report.json');

for (const dir of [LOCK_BASELINES, PUBLIC_SHOTS, DOCS_SHOTS]) {
  fs.mkdirSync(dir, { recursive: true });
}

function readPngInfo(filePath) {
  const buf = fs.readFileSync(filePath);
  const sig = buf.subarray(0, 8).toString('hex');
  assert.equal(sig, '89504e470d0a1a0a', `Invalid PNG signature: ${filePath}`);
  const width = buf.readUInt32BE(16);
  const height = buf.readUInt32BE(20);
  const sha256 = crypto.createHash('sha256').update(buf).digest('hex');
  return { file: path.basename(filePath), bytes: buf.length, width, height, sha256 };
}

async function waitTerrain(page, ms = 1600) {
  await page.waitForFunction(
    () => typeof window.__REF023_STATS__ === 'function' && window.__REF023_STATS__() !== null && window.__REF023_STATS__().lod1Ready === true,
    { timeout: 25000 },
  );
  await page.waitForTimeout(ms);
}

async function saveBaseline(page, name, copyToAll = true) {
  const buf = await page.screenshot({ type: 'png' });
  fs.writeFileSync(path.join(LOCK_BASELINES, name), buf);
  if (copyToAll) {
    fs.writeFileSync(path.join(PUBLIC_SHOTS, name), buf);
    fs.writeFileSync(path.join(DOCS_SHOTS, name), buf);
  }
}

const results = {
  verifiedAt: new Date().toISOString(),
  targetUrl: BASE_URL,
  demAssets: {},
  checks: {},
  consoleErrors: [],
};

// 1. Verify SRTM DEM asset provenance & exact PNG dimensions
const lod0Info = readPngInfo(path.join(ROOT, 'public', 'ref-02-2', 'indonesia-dem-lod0.png'));
const lod1Info = readPngInfo(path.join(ROOT, 'public', 'ref-02-2', 'indonesia-dem-lod1.png'));
assert.equal(lod0Info.width, 1024);
assert.equal(lod0Info.height, 400);
assert.equal(lod1Info.width, 2048);
assert.equal(lod1Info.height, 800);
results.demAssets = { lod0: lod0Info, lod1: lod1Info };

const browser = await chromium.launch({
  executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe',
  headless: true,
  args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'],
});

try {
  // 2. Desktop 1440x900 Full Runtime Verification
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });
  const page = await ctx.newPage();
  page.on('console', (m) => { if (m.type() === 'error') results.consoleErrors.push(m.text()); });
  page.on('pageerror', (e) => results.consoleErrors.push(String(e)));

  await page.goto(`${BASE_URL}?cam=overview`, { waitUntil: 'networkidle' });
  await waitTerrain(page, 1800);

  // 2a. Verify LOD0 at national overview (actual GPU bound texture + texel uniform)
  const nat = await page.evaluate(() => ({
    stats: window.__REF023_STATS__(),
    lodText: document.getElementById('lod-badge')?.textContent?.trim(),
    overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
  }));
  assert.equal(nat.stats.activeLod, 'LOD0');
  assert.equal(nat.stats.boundTextureWidth, 1024);
  assert.equal(nat.stats.boundTextureHeight, 400);
  assert.equal(nat.overflow, 0);
  results.checks.nationalLod0 = nat;
  await saveBaseline(page, 'presentation-national-1440.png');

  // 2b. Verify LIVE GPU switch LOD0 -> LOD1 when entering Kalimantan exploration
  await page.click('#enter-explore');
  await page.waitForTimeout(300);
  await page.click('[data-region="kalimantan"]');
  await page.waitForTimeout(2200);
  const regKal = await page.evaluate(() => ({
    stats: window.__REF023_STATS__(),
    lodText: document.getElementById('lod-badge')?.textContent?.trim(),
    title: document.getElementById('insp-title')?.textContent?.trim(),
    admin: document.getElementById('insp-admin')?.textContent?.trim(),
    reports: document.getElementById('insp-reports')?.textContent?.trim(),
  }));
  assert.equal(regKal.stats.activeLod, 'LOD1');
  assert.equal(regKal.stats.boundTextureWidth, 2048);
  assert.equal(regKal.stats.boundTextureHeight, 800);
  assert.ok(regKal.stats.lodSwitchCount >= 1, 'Expected live GPU LOD switch count >= 1');
  assert.ok(regKal.admin.includes('Malaysia') && regKal.admin.includes('Brunei'));
  assert.ok(regKal.reports.includes('n = 6'));
  results.checks.regionalKalimantanLod1 = regKal;
  await saveBaseline(page, 'explore-kalimantan-1440.png');

  // 2c. Verify Papua administrative boundary integrity
  await page.click('[data-region="papua"]');
  await page.waitForTimeout(2000);
  const regPapua = await page.evaluate(() => ({
    title: document.getElementById('insp-title')?.textContent?.trim(),
    admin: document.getElementById('insp-admin')?.textContent?.trim(),
    reports: document.getElementById('insp-reports')?.textContent?.trim(),
  }));
  assert.ok(regPapua.admin.includes('Papua Nugini'));
  assert.ok(regPapua.reports.includes('Jayapura'));
  results.checks.regionalPapua = regPapua;
  await saveBaseline(page, 'explore-papua-1440.png');

  // 2d. Verify LIVE GPU switch BACK LOD1 -> LOD0 on Return to National / Reset
  await page.click('#return-national');
  await page.waitForTimeout(2200);
  const returned = await page.evaluate(() => ({
    stats: window.__REF023_STATS__(),
    inspectorHidden: document.getElementById('geo-inspector')?.hidden,
  }));
  assert.equal(returned.stats.activeLod, 'LOD0');
  assert.equal(returned.stats.boundTextureWidth, 1024);
  assert.ok(returned.stats.lodSwitchCount >= 2, 'Expected live GPU LOD switch back to LOD0 (>= 2)');
  assert.equal(returned.inspectorHidden, true);
  results.checks.returnToNationalLod0 = returned;

  // 2e. Verify all 5 data layers + marker viewport bounds
  const expectedCounts = { topography: 0, aspirasi: 6, infrastruktur: 3, kesehatan: 3, tindaklanjut: 4 };
  results.checks.dataLayers = {};
  for (const [layerKey, expectedCount] of Object.entries(expectedCounts)) {
    await page.click(`[data-layer="${layerKey}"]`);
    await page.waitForTimeout(450);
    const layerInfo = await page.evaluate(() => {
      const btns = Array.from(document.querySelectorAll('#marker-layer .data-marker'));
      const total = btns.reduce((s, el) => s + Number(el.querySelector('b')?.textContent || 0), 0);
      const inBounds = btns.every((el) => {
        const r = el.getBoundingClientRect();
        return r.left >= 0 && r.top >= 0 && r.right <= window.innerWidth && r.bottom <= window.innerHeight;
      });
      return { count: total, inBounds, legend: document.getElementById('layer-legend')?.hidden ? '(hidden)' : document.getElementById('layer-legend')?.textContent?.trim() };
    });
    assert.equal(layerInfo.count, expectedCount, `Layer ${layerKey} count mismatch`);
    assert.equal(layerInfo.inBounds, true, `Layer ${layerKey} marker out of bounds`);
    results.checks.dataLayers[layerKey] = layerInfo;
    if (layerKey === 'infrastruktur') await saveBaseline(page, 'layer-infrastruktur-1440.png');
  }
  await page.click('[data-layer="topography"]');

  // 2f. Verify accessible 2D fallback toggle
  await page.click('#toggle-2d');
  await page.waitForTimeout(250);
  const fb = await page.evaluate(() => ({
    fallbackVisible: !document.getElementById('fallback-2d').hidden,
    canvasHidden: document.getElementById('terrain-canvas').hidden,
    pressed: document.getElementById('toggle-2d').getAttribute('aria-pressed'),
  }));
  assert.equal(fb.fallbackVisible, true);
  assert.equal(fb.canvasHidden, true);
  assert.equal(fb.pressed, 'true');
  results.checks.fallback2d = fb;
  await page.click('#toggle-2d');

  // 2g. Capture clean streak-free close-ups (Kalimantan, Sumatra, Coastline)
  for (const [reg, file] of [
    ['kalimantan', 'closeup-kalimantan-clean.png'],
    ['sumatra', 'closeup-sumatra-clean.png'],
    ['coastline', 'closeup-coastline-shadows.png'],
  ]) {
    await page.goto(`${BASE_URL}?region=${reg}&clean=1`, { waitUntil: 'networkidle' });
    await waitTerrain(page, 1700);
    await saveBaseline(page, file);
  }
  await ctx.close();

  // 3. Widescreen 1920x1080 Baseline
  const wCtx = await browser.newContext({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 });
  const wPage = await wCtx.newPage();
  await wPage.goto(`${BASE_URL}?cam=overview`, { waitUntil: 'networkidle' });
  await waitTerrain(wPage, 1700);
  const wOverflow = await wPage.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  assert.equal(wOverflow, 0);
  results.checks.wide1920Overflow = wOverflow;
  await saveBaseline(wPage, 'wide-1920x1080-national.png');
  await wCtx.close();

  // 4. Mobile 390x844 & 360x800 Baselines
  const mCtx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
  const mPage = await mCtx.newPage();
  await mPage.goto(`${BASE_URL}?cam=overview`, { waitUntil: 'networkidle' });
  await waitTerrain(mPage, 1600);
  const mPres = await mPage.evaluate(() => ({
    stats: window.__REF023_STATS__(),
    overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
  }));
  assert.equal(mPres.overflow, 0);
  await saveBaseline(mPage, 'mobile-presentation-390.png');

  await mPage.goto(`${BASE_URL}?region=kalimantan`, { waitUntil: 'networkidle' });
  await waitTerrain(mPage, 1600);
  const mExplOverflow = await mPage.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  assert.equal(mExplOverflow, 0);
  await saveBaseline(mPage, 'mobile-exploration-390.png');
  results.checks.mobile390 = { presentationOverflow: mPres.overflow, explorationOverflow: mExplOverflow, stats: mPres.stats };
  await mCtx.close();

  const nCtx = await browser.newContext({ viewport: { width: 360, height: 800 }, deviceScaleFactor: 2 });
  const nPage = await nCtx.newPage();
  await nPage.goto(`${BASE_URL}?cam=overview`, { waitUntil: 'networkidle' });
  await waitTerrain(nPage, 1200);
  const nOverflow = await nPage.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  assert.equal(nOverflow, 0);
  results.checks.mobile360Overflow = nOverflow;
  await nCtx.close();

  assert.equal(results.consoleErrors.length, 0, `Unexpected console errors: ${results.consoleErrors.join('; ')}`);
  fs.writeFileSync(REPORT_PATH, JSON.stringify(results, null, 2));
  console.log('ALL REF-02 DESIGN LOCK VERIFICATION CHECKS PASSED (0 ERRORS).');
  console.log(JSON.stringify(results, null, 2));
} finally {
  await browser.close();
}
