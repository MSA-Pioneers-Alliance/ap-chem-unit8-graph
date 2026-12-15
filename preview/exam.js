import { btn, esc, next, options, shell } from './ui.js'
export const exam = () => ({
  part: 0,
  fields: { work: '', mass: '', one: '', four: '', why: '' },
  hints: [0, 0, 0],
  changes: [],
  ratings: {},
  screen: 'write',
})
const tabs = ['(a)　1 分', '(b)　2 分', '(c)　1 分']
const compare = ['更高', '更低', '相同']
const tools = [
  'electronic balance',
  'weighing paper',
  'small spatula',
  '50 mL beaker',
  '50.00 mL buret',
  '10.0 mL graduated cylinder',
  'pipets',
  'pH meter',
  'distilled water',
]
const token = (v) => btn('insert', v, 'token')
const source = (url, title) =>
  `<a href="https://apcentral.collegeboard.org/media/pdf/${url}" target="_blank" rel="noreferrer">${title} ↗</a>`
function paper(p) {
  const salt = token('CH₃NH₃Cl'),
    base = token('CH₃NH₂')
  const text = [
    `How many grams of solid ${salt} are needed to obtain ${token('0.00250 mol')} of this salt?`,
    `Describe the missing actions in steps 1 and 4.
     <ol><li>________</li><li>Transfer the solid into a 50 mL beaker.</li><li>Rinse a clean buret with distilled water.</li><li>________</li><li>Deliver 25.00 mL of methylamine solution from the buret into the beaker.</li><li>Stir to dissolve.</li><li>Read the pH with a meter.</li></ol>
     <details open><summary>Available equipment and water</summary>${tools.map(token).join(' · ')}</details>`,
    `The pH measured is ${token('10.64')} (Kᵦ of methylamine is ${token('4.4 × 10⁻⁴')}). A second buffer uses ${token('25.00 mL')} of ${token('0.050 M')} ${base} and half the original mass of ${salt}. Predict whether its pH is higher, lower, or the same. Explain.`,
  ]
  return `<article class="paper"><div class="row"><b>2023　/　AP CHEMISTRY</b>${source('ap23-frq-chemistry.pdf#page=15', '官方原题')}</div>
    <h1>Question 4 <small>4 points</small></h1>
    <p lang="en">Prepare a buffer with equal numbers of moles of ${base} (aq) and ${salt} (s). There are ${token('0.00250 mol')} of methylamine in ${token('25.00 mL')} of the ${token('0.100 M')} solution.</p>
    <div lang="en"><b>(${'abc'[p]})</b>　${text[p]}</div>
    <small>英文题意转述　/　College Board · 2023 FRQ 4</small></article>`
}
const symbols = ['×', '÷', '( )/( )', 'x²', 'x₂', '→', '⇌', '⁻', '⁺', '−', '撤销']
const toolbar = `<div class="toolbar">${symbols.map((x, i) => btn('symbol:' + i, x)).join('')}</div>`
const field = (f, key, label) =>
  `<label>${label}<textarea rows="${key === 'work' ? 5 : 3}" data-field="${key}" maxlength="2500" placeholder="可输入文字和算式，或点选题干中带下划线的内容">${esc(f[key])}</textarea></label>`
function sheet(e) {
  const f = e.fields
  if (!e.part)
    return `<details><summary>相对原子质量</summary>H 1.008　C 12.01　N 14.01　Cl 35.45</details>${toolbar}${field(f, 'work', '计算过程 · 选填')}
    <label>最终答案<div class="mass"><input type="text" data-field="mass" maxlength="40" placeholder="数字或科学计数法" value="${esc(f.mass)}">g</div></label>`
  if (e.part === 1) return toolbar + field(f, 'one', 'Step 1') + field(f, 'four', 'Step 4')
  return (
    '<h3>第二杯的 pH</h3>' +
    options('compare', compare, e.choice, true) +
    toolbar +
    field(f, 'why', '解释你的判断')
  )
}
export function insertText(area, button) {
  const pos = area.selectionStart,
    end = area.selectionEnd
  const selected = area.value.slice(pos, end),
    i = Number(button.dataset.action.split(':')[1])
  let text = button.textContent
  if (i === 10) {
    area.focus()
    document.execCommand('undo')
    return
  }
  if (i === 3 || i === 4) {
    const glyphs = i === 3 ? '⁰¹²³⁴⁵⁶⁷⁸⁹' : '₀₁₂₃₄₅₆₇₈₉'
    text = selected ? selected.replace(/\d/g, (d) => glyphs[d]) : glyphs[2]
  }
  if (area.value.length + text.length - (end - pos) > area.maxLength) return
  area.focus()
  if (!document.execCommand('insertText', false, text)) {
    area.setRangeText(text, pos, end, 'end')
    area.dispatchEvent(new Event('input', { bubbles: true }))
  }
  if (i === 2) area.setSelectionRange(pos + 1, pos + 2)
}
const valid = (value) =>
  /^[+-]?(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?$/.test(value) && Number.isFinite(Number(value))
export function conditions(e) {
  const { mass, work, one, four, why } = e.fields
  return [
    mass.trim() ? (valid(mass.trim()) ? '已填写' : '请检查数字格式') : work.trim() ? '只有过程' : '未作答',
    one.trim() && four.trim() ? '已填写' : one.trim() || four.trim() ? '只填了一步' : '未作答',
    e.choice != null && why.trim() ? '已填写' : e.choice != null || why.trim() ? '缺少判断或理由' : '未作答',
  ]
}
// Decimal half-up boundaries for 0.169 g at three significant figures.
function matchingMass(raw) {
  const grams = Number(raw)
  return grams >= 0.1685 && grams < 0.1695
}
export function marks(e) {
  const { mass, one, four, why, work } = e.fields
  const rated = (i) => e.ratings[i] ?? null
  return [
    mass.trim() ? Number(matchingMass(mass.trim())) : work.trim() ? rated(0) : 0,
    one.trim() ? rated(1) : 0,
    four.trim() ? rated(2) : 0,
    e.choice === 2 && why.trim() ? rated(3) : 0,
  ]
}
const rubric = [
  '等物质的量需要 0.00250 mol 盐。摩尔质量约 67.52 g/mol，质量约 0.169 g。数值按三位有效数字四舍五入后核对，例如 0.1688 g 也可得分。只有过程或其他写法时请依据官方量规复核。',
  '用天平、称量纸和药匙称取 (a) 中求得的 CH₃NH₃Cl 质量。核对是否说明称量和所需质量。',
  '用少量 0.100 M 甲胺溶液润洗滴定管，排出润洗液，再装入同种溶液。只用蒸馏水会使溶液稀释。',
  'pH 约相同。共轭酸和弱碱的物质的量都减半，比值保持不变。判断和合理解释同时成立才得 1 分。',
]
export function result(e) {
  const points = marks(e)
  const sum = points.reduce((a, b) => a + b, 0),
    pending = points.filter((p) => p === null).length
  return pending ? `已确认 ${sum} 分 · ${pending} 项待复核` : `${sum} / 4 分`
}
function review(e) {
  const f = e.fields
  const answers = [
    f.work + (f.mass.trim() ? '\n' + f.mass + ' g' : ''),
    f.one,
    f.four,
    [compare[e.choice], f.why].filter(Boolean).join('　'),
  ]
  return `<section class="review"><div class="eyebrow">2023 FRQ 4　/　${e.correction ? '订正记录' : '交卷复盘'}　·　模拟评分</div>
    <h1>${result(e)}</h1>
    <p>${conditions(e).every((x) => x === '未作答') ? '三问均未作答，掌握度保持不变。' : '文字题按评分点自评，可保留待复核。结果不计入独立通过。'}</p>
    ${marks(e)
      .map((p, i) => {
        const assess =
          i === 0
            ? !f.mass.trim() && f.work.trim()
            : i === 3
              ? e.choice === 2 && f.why.trim()
              : answers[i].trim()
        return `<article><div class="row"><strong>${['(a)　质量', '(b)　Step 1', '(b)　Step 4', '(c)　判断与依据'][i]}${e.hints[[0, 1, 1, 2][i]] ? ' · 受助' : ''}</strong><b>${p === null ? '待复核' : p + ' / 1'}</b></div>
        <pre>${esc(answers[i].trim() || '未作答')}</pre>
        <details ${assess ? 'open' : ''}><summary>评分依据与参考解法</summary><p>${rubric[i]}</p></details>
        ${assess ? options('rate:' + i, ['不符合', '符合', '待复核'], p ?? 2, true) : ''}</article>`
      })
      .join('')}
    ${source('ap23-sg-chemistry.pdf#page=8', '核对官方评分指南')}
    <p>第 (c) 问检验组分比与初始 pH 的关系。要验证缓冲容量，还需比较外加酸碱后的变化。</p>
    ${next('correct', '保留本次记录，开始订正')}
    <div class="row">${btn('study:3', '练组分比值', 'link')}${btn('study:5', '练缓冲容量', 'link')}${btn('map', '返回地图', 'link')}</div></section>`
}
export function examView(e) {
  if (e.screen === 'review') return review(e)
  if (e.screen === 'check') {
    const state = conditions(e)
    return `<section class="review"><div class="eyebrow">2023　/　FRQ 4</div><h1>交卷前检查</h1>
      ${state.map((x, i) => btn('part:' + i, `${tabs[i]} <span>${x}${e.hints[i] ? ' · 受助' : ''}　›</span>`, 'outline row')).join('')}
      <p>点击小问返回修改。空白项记 0 分，保留未验证状态。交卷后原答将保留。</p>
      ${next('handin', '确认交卷', state[0].includes('格式'))}</section>`
  }
  return shell(
    paper(e.part),
    `<div class="row rule"><strong>缓冲溶液　/　${e.correction ? '订正' : e.hints[e.part] ? '辅助练习' : '整题挑战'}</strong>${btn('check', '检查并交卷', 'link')}</div>
    <div class="compact">${tabs.map((x, i) => btn('part:' + i, x, '', `aria-pressed="${e.part === i}"`)).join('')}</div>
    ${sheet(e)}
    <small>本机自动暂存。选中数字后点 x² 或 x₂ 调整上下标。</small>
    ${next(e.part === 2 ? 'check' : 'part:' + (e.part + 1), e.part === 2 ? '检查并交卷' : '保存并继续')}
    ${btn('map', '保存并返回地图', 'link wide')}`,
  )
}
