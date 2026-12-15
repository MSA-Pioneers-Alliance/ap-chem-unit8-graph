import assert from 'node:assert/strict'
import { chromium } from 'playwright'
import { createServer } from 'node:http'
import { readFile } from 'node:fs/promises'
import { once } from 'node:events'

const files = new Set([
  'index.html',
  'style.css',
  'lab.webp',
  'app.js',
  'content.js',
  'ui.js',
  'explore.js',
  'exam.js',
])
const server = createServer(async (req, res) => {
  const name = req.url.split('/').pop() || 'index.html'
  if (!files.has(name)) {
    res.writeHead(404).end()
    return
  }
  const ext = name.split('.').pop()
  res.setHeader(
    'Content-Type',
    { js: 'text/javascript', html: 'text/html', css: 'text/css', webp: 'image/webp' }[ext],
  )
  res.end(await readFile(new URL('../preview/' + name, import.meta.url)))
})
server.listen(0, '127.0.0.1')
await once(server, 'listening')
const url = process.env.PREVIEW_URL || `http://127.0.0.1:${server.address().port}/preview/`
const errors = []
const browser = await chromium.launch({ channel: 'chrome', headless: true })
try {
  for (const width of [1366, 390]) {
    const page = await browser.newPage({
      viewport: { width, height: 844 },
      hasTouch: width === 390,
      reducedMotion: 'reduce',
    })
    page.setDefaultTimeout(5500)
    page.on('pageerror', (e) => errors.push(e.message))
    page.on('console', (m) => {
      if (m.type() === 'error') errors.push(m.text())
    })
    page.on('request', (req) => {
      if (new URL(req.url()).origin !== new URL(url).origin || req.method() !== 'GET') errors.push(req.url())
    })
    const el = (a) => page.locator(`[data-action="${a}"]:visible`).first()
    const click = async (...actions) => {
      for (const a of actions) await el(a).click()
    }
    const check = async (text) => assert.ok((await page.locator('main').innerText()).includes(text), text)
    const input = (k) => page.locator(`[data-field="${k}"]`)
    const fit = async () =>
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
    const reset = () => click('history', 'reset', 'clear')
    const data = () => page.evaluate(() => JSON.parse(localStorage.getItem('msa.buffers.preview.v1')))
    await page.goto(url)
    await page.locator('.graph').waitFor()
    await page.evaluate(() => localStorage.setItem('unrelated', 'kept'))
    assert.equal(await page.locator('.node').count(), 6)
    await fit()
    await click('guide', 'guide', 'node:5', 'start')
    await page.keyboard.press('Control+/')
    await page.locator('dialog[open]').waitFor()
    await page.keyboard.press('Escape')
    await click('answer:0', 'confidence:0', 'submit')
    await check('甲杯')
    assert.equal((await data()).log[0].hints, 0)
    await click('go:probe', 'answer:0', 'submit')
    await check('A⁻ 能接收质子')
    await click('go:model')
    const particle = page.locator('.dish .dot:not(.acid)').first()
    if (width === 390) await particle.tap()
    else await particle.click()
    assert.equal(await page.locator('.dish').first().locator('.acid').count(), 6)
    await click('undo')
    assert.equal(await page.locator('.dish').first().locator('.acid').count(), 5)
    const change = async (cup, dir) => page.locator(`.outline[data-action="move:${cup}:${dir}"]`).click()
    await change(0, 1)
    await page.reload()
    await change(1, 1)
    await fit()
    await click('submit')
    await check('回答正确')
    await click('go:flaw', 'answer:0', 'submit', 'go:v1')
    await change(0, -1)
    await change(1, -1)
    await click('answer:0', 'reason:0', 'submit')
    await check('1 / 2')
    await click('go:v2', 'answer:1', 'reason:2', 'submit')
    await check('2 / 2')
    await click('map')
    await check('独立通过')
    for (const n of [1, 2, 3, 4, 6]) {
      await click('node:' + n, 'start', 'answer:0', 'submit', 'map')
    }
    console.log(width, 'map, six nodes, tutor shortcut, particles, undo, reload, independent evidence OK')
    await reset()
    assert.equal(await page.evaluate(() => localStorage.getItem('unrelated')), 'kept')
    await click('start', 'answer:0', 'submit', 'go:v2', 'tutor', 'hint', 'close')
    await page.selectOption('#mode', '0')
    await page.reload()
    await click('answer:1', 'reason:2', 'submit')
    await check('0 / 2')
    assert.equal((await data()).log.at(-1).hints, 1)
    await reset()
    await click('exam', 'part:1', 'part:2', 'check', 'handin')
    await check('0 / 4 分')
    await check('掌握度保持不变')
    assert.equal((await data()).log.length, 0)
    await click('correct')
    await input('mass').fill('invalid')
    await click('check')
    assert.ok(await el('handin').isDisabled())
    await click('part:0')
    await input('mass').fill('1.69E-1')
    await click('check', 'handin')
    await check('1 / 4 分')
    assert.equal((await data()).papers[0].fields.mass, '')
    for (const [mass, score] of [
      ['0.1688', 1],
      ['0.1685', 1],
      ['0.16849', 0],
      ['0.1695', 0],
    ]) {
      await click('correct')
      await input('mass').fill(mass)
      await click('check', 'handin')
      await check(score + ' / 4 分')
      assert.equal((await data()).papers.at(-1).fields.mass, mass)
    }
    await reset()
    await click('exam')
    await fit()
    await input('work').fill('H2O')
    await input('work').evaluate((x) => x.setSelectionRange(1, 2))
    await click('symbol:4')
    assert.equal(await input('work').inputValue(), 'H₂O')
    await click('insert')
    assert.ok((await input('work').inputValue()).includes('CH₃NH₂'))
    await input('mass').fill('0.169')
    await click('part:1')
    await fit()
    await input('one').fill('weigh the mass from a')
    await input('four').fill('rinse and fill with base')
    await click('tutor', 'hint', 'close', 'part:2', 'compare:2')
    const literal = '<img src=x onerror=alert(1)> ratio unchanged'
    await input('why').fill(literal)
    await page.reload()
    assert.equal(await input('why').inputValue(), literal)
    await click('part:0')
    assert.equal(await input('mass').inputValue(), '0.169')
    await click('check')
    assert.ok(!(await page.locator('main').innerText()).includes('67.52'))
    await click('handin')
    await check('3 项待复核')
    await check(literal)
    await click('rate:1:1', 'rate:2:1', 'rate:3:1')
    await check('4 / 4 分')
    assert.deepEqual((await data()).papers[0].hints, [0, 1, 0])
    await fit()
    await click('correct', 'check', 'handin')
    assert.equal((await data()).papers.length, 2)
    await click('history', 'paper:0')
    assert.ok((await page.locator('dialog').innerText()).includes('4 / 4 分'))
    console.log(
      width,
      'hint persistence, reset isolation, blank/partial/full FRQ, formula, self-assessment, original script retained OK',
    )
    await page.close()
  }
  assert.deepEqual(errors, [])
  console.log('No browser errors or external requests')
} finally {
  await browser.close()
  server.close()
}
