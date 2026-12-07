const assert = require('node:assert/strict');
const { chromium } = require('playwright');
const base = process.env.BASE_URL || 'http://localhost:8082';

(async () => {
  const browser = await chromium.launch({ headless: true, executablePath: process.env.CHROME_PATH });
  try {
    const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
    const errors = []; page.on('pageerror', error => errors.push(error.message));
    await page.goto(`${base}/games/fruitstore?ending=1`);
    await page.getByTestId('aquarium-ending-roll').waitFor();
    const position = () => page.getByTestId('aquarium-ending-roll').evaluate(el => new DOMMatrix(getComputedStyle(el).transform).m42);
    const before = await position();
    await page.waitForTimeout(20000);
    assert(await position() < before - 100, 'credits scroll upward');
    await page.getByRole('button', { name: '엔딩 잠시 멈추기', exact: true }).click();
    const paused = await position(); await page.waitForTimeout(700);
    assert(Math.abs(await position() - paused) < 2, 'pause keeps the same position');
    await page.screenshot({ path: '/private/tmp/nua-ending-web.png' });
    await page.setViewportSize({ width: 390, height: 844 });
    await page.screenshot({ path: '/private/tmp/nua-ending-mobile.png' });
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.getByRole('button', { name: '엔딩 이어 보기', exact: true }).click();
    await page.getByTestId('aquarium-ending-complete').waitFor({ timeout: 55000 });
    await page.screenshot({ path: '/private/tmp/nua-ending-complete.png' });
    await page.getByRole('button', { name: '엔딩에서 수족관 홈으로 돌아가기', exact: true }).click();
    await page.getByTestId('aquarium-home').waitFor();
    assert.deepEqual(errors, []);
    console.log('PASS web: real-time credits, pause, responsive resize, automatic completion and home');
    await page.close();

    const mobile = await browser.newPage({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, reducedMotion: 'reduce' });
    mobile.on('pageerror', error => errors.push(error.message));
    await mobile.goto(`${base}/games/fruitstore?ending=1`);
    await mobile.getByTestId('aquarium-ending-static').waitFor();
    assert.equal(await mobile.getByTestId('aquarium-ending-roll').count(), 0);
    await mobile.getByRole('button', { name: '엔딩 건너뛰고 완료 화면 보기', exact: true }).tap();
    await mobile.getByTestId('aquarium-ending-complete').waitFor();
    await mobile.locator('img').evaluateAll(images => Promise.all(images.map(image => image.decode())));
    await mobile.screenshot({ path: '/private/tmp/nua-ending-mobile-complete.png' });
    await mobile.getByRole('button', { name: '꼬마 수족관 첫 단계부터 다시 시작', exact: true }).tap();
    await mobile.waitForURL(url => url.pathname === '/games/fruitstore' && !url.searchParams.has('ending'));
    await mobile.getByTestId('aquarium-stage-1').tap();
    await mobile.getByTestId('shell-item-selection').waitFor({ timeout: 15000 });
    assert.deepEqual(errors, []);
    console.log('PASS touch: reduced-motion static story, finish, replay and first-stage selection');
    await mobile.close();
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
