import { nodes, questions, topics } from './content.js'
import { btn, next, options, confidences, mode, lab, shell } from './ui.js'

const edges = [
  [1, 2],
  [1, 3],
  [2, 6],
  [2, 5],
  [3, 5],
  [3, 4],
]
const coords = [
  [0, 0],
  [16, 50],
  [48, 26],
  [48, 74],
  [83, 84],
  [83, 50],
  [83, 16],
]
const mobile = [
  [0, 0],
  [50, 15],
  [30, 47],
  [70, 47],
  [84, 81],
  [50, 81],
  [16, 81],
]
function lines(selected, points) {
  return edges
    .map(([from, to]) => {
      const [x, y] = points[from],
        [u, v] = points[to]
      return `<path class="${[from, to].includes(selected) ? 'active' : ''}" d="M${x} ${y} C ${(u + x) / 2} ${y} ${(u + x) / 2} ${v} ${u} ${v}" vector-effect="non-scaling-stroke"/>`
    })
    .join('')
}
export const fresh = (id) => ({ id, changes: [], moves: [], hints: 0 })
export const evidence = (s) => ['v1', 'v2'].filter((id) => s.log.some((e) => e.id === id && e.credit)).length
export function mapView(s) {
  const n = s.node,
    task = s.tasks[n],
    count = evidence(s)
  const labels = nodes
    .map((node, i) => {
      if (!node) return ''
      const status =
        i === 5 && count === 2 ? '独立通过' : s.log.some((e) => e.node === i && !e.skip) ? '已练习' : '待验证'
      return btn(
        'node:' + i,
        `<span class="orb"><i></i><i></i><i></i></span><strong>${node[0]}</strong><small>${status}</small>`,
        'node n' + i,
        `aria-pressed="${n === i}" style="--x:${coords[i][0]}%;--y:${coords[i][1]}%;--mx:${mobile[i][0]}%;--my:${mobile[i][1]}%"`,
      )
    })
    .join('')
  return `<div class="mapTitle"><div><div class="eyebrow">08　 /　ACIDS &amp; BASES</div><h1>缓冲溶液 <span>Buffers</span></h1></div>
    ${btn('guide', s.guide ? '跳过引导　×' : '↻　重播引导', 'link')}</div>
    <div class="atlas">
      <div class="universe ${s.guide ? 'guide' : ''}">
      <div class="note">${s.guide === 1 ? '选一个感兴趣的节点，从哪里开始都可以。' : s.guide === 2 ? '亮线连接相关知识，随时可以回来换一个。' : '六个节点均可挑战　·　连线表示先修关系'}</div>
      <div class="graph"><svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><g>${lines(n, coords)}</g><g>${lines(n, mobile)}</g></svg>${labels}</div>
      </div>
      <section class="detail">${lab}<div class="inner">
      <div class="eyebrow">${topics[n]}　/　${nodes[n][0]}　·　${n === 5 ? '完整实验　8–12 分钟' : '短挑战　约 1 分钟'}</div>
      <h2>${nodes[n][1]}</h2><p>${nodes[n][2]}</p>
      ${next('start', task ? '继续挑战' : '开始挑战')}
      ${btn('exam', '真题挑战　·　2023 FRQ 4', 'link wide')}</div></section>
    </div>`
}
const isTest = (id) => id === 'v1' || id === 'v2'
const names = (reverse) => (reverse ? ['丙', '丁'] : ['甲', '乙'])
const initial = (reverse) => (reverse ? [24, 6] : [5, 20])
export function counts(t) {
  return initial(t.id === 'v1').map((n, i) => {
    const d = t.moves.reduce((sum, m) => sum + (m.cup === i ? m.delta : 0), 0)
    return [n + d, n - d]
  })
}
function particles(t) {
  const reverse = t.id === 'v1',
    fixed = t.done || t.id === 'flaw'
  const cups = counts(t)
    .map(([a, b], i) => {
      const name = names(reverse)[i]
      let dots = ''
      for (let j = 0; j < a + b; j++) {
        const r = 43 * Math.sqrt((j + 0.5) / (a + b)),
          theta = j * 2.39996
        const acid = (j % 2 === 0 ? j / 2 : (a + b) / 2 + Math.floor(j / 2)) < a
        dots += `<button type="button" ${fixed ? 'disabled tabindex="-1"' : `data-action="move:${i}:${acid ? -1 : 1}" tabindex="-1"`} aria-label="${name}杯 ${acid ? 'HA' : 'A⁻'} 粒子" style="left:${50 + r * Math.cos(theta)}%;top:${50 + r * Math.sin(theta)}%" class="dot ${acid ? 'acid' : ''}">${acid ? '' : '−'}</button>`
      }
      const change = (label, delta, disabled) =>
        btn(
          'move:' + i + ':' + delta,
          label,
          'outline',
          `aria-label="${name}杯 ${label}" ${disabled ? 'disabled' : ''}`,
        )
      return `<div><h3>${name}杯</h3><small>初始各 ${initial(reverse)[i]} ${reverse ? '格' : 'mmol'}</small>
      <div class="dish ${a + b < 15 ? 'sparse' : ''}">${dots}</div>
      <div class="quant"><span>HA　${a}</span><span>A⁻　${b}</span></div>
      ${fixed ? '' : change('HA → A⁻', -1, !a) + change('A⁻ → HA', 1, !b)}</div>`
    })
    .join('')
  return `<div class="model"><div class="row"><strong>每杯加入 ${reverse ? '0.5 mmol NaOH' : '1 mmol HCl'}</strong><small>每份 ${reverse ? '0.5' : '1'} mmol</small></div>
    <div class="cups">${cups}</div>${fixed ? '' : `<div class="row">${btn('undo', '↶　撤销', 'link', t.moves.length ? '' : 'disabled')}${btn('restart', '恢复初始数量', 'link')}</div>`}
    <p>两杯各 100 mL，25 °C，同一 HA / A⁻ 体系，初始 pH ≈ pKₐ = 4.80。${reverse ? '丙、丁两种组分各为 12 和 3 mmol。' : ''}</p></div>`
}
function scene(n, t) {
  if (['model', 'flaw', 'v1'].includes(t.id)) return particles(t)
  if (t.id === 'v2')
    return `<div class="data"><div class="eyebrow">测量记录　 /　pH</div>${['4.65', '4.76'].map((x, i) => `<p>${i ? 'Y' : 'X'}　 4.80　→　${x}</p>`).join('')}</div>`
  if (n !== 5) return lab + `<p class="caption">${nodes[n][2]}　·　配图为实验室示意</p>`
  return (
    lab +
    `<div class="labels">${[5, 20].map((v, i) => `<div><strong>${i ? '乙' : '甲'}杯</strong>HA ${v} mmol　/　A⁻ ${v} mmol</div>`).join('')}</div>
    <p class="caption">两杯各 100 mL，初始 pH ≈ 4.80。每杯加入 1 mmol HCl。<br>25 °C　·　同一对 HA 和 A⁻　·　pKₐ = 4.80</p>`
  )
}
export function canSubmit(t) {
  const q = questions[t.id]
  return (
    (!q.options || t.answer != null) &&
    (!q.reasons || t.reason != null) &&
    (!['model', 'v1'].includes(t.id) || [0, 1].every((i) => t.moves.some((m) => m.cup === i)))
  )
}
export function evaluate(t) {
  const q = questions[t.id]
  const direction = t.id === 'v1' ? -1 : 1
  const modelOK = !['model', 'v1'].includes(t.id) || counts(t).every(([a, b]) => a - b === 2 * direction)
  return { modelOK, correct: modelOK && q.key === t.answer && q.reason === t.reason }
}
function activity(t) {
  const q = questions[t.id],
    model = ['v1', 'model'].includes(t.id)
  const ready = !model || [0, 1].every((i) => t.moves.some((m) => m.cup === i))
  return `<h2>${q.q}</h2>${q.info ? `<p>${q.info}</p>` : ''}
    ${model ? `<p>每杯加入 ${t.id === 'model' ? '1 mmol HCl' : '0.5 mmol NaOH'}，忽略体积变化。点击粒子或下方箭头，每次转换一份。${ready ? '' : '请先调整两杯。'}</p>` : ''}
    ${q.options && ready ? options('answer', q.options, t.answer) : ''}
    ${q.reasons && ready ? '<h3>你的依据</h3>' + options('reason', q.reasons, t.reason) : ''}
    ${t.id === 'predict' || isTest(t.id) || Number(t.id) ? '<p>把握程度　<small>选填</small></p>' + options('confidence', confidences, t.confidence, true) : ''}
    ${next('submit', t.id === 'predict' ? '提交预测' : '提交', !canSubmit(t))}
    ${btn('skip', '跳过这一步', 'link wide')}`
}
export function following(t) {
  switch (t.id) {
    case 'predict':
      return t.confidence === 0 ? 'probe' : 'reason'
    case 'reason':
      return t.correct ? 'model' : 'probe'
    case 'probe':
      return 'model'
    case 'model':
      return 'flaw'
    case 'flaw':
      return 'v1'
    case 'v1':
      return 'v2'
    default:
      return null
  }
}
function feedback(s, t) {
  const q = questions[t.id],
    target = t.id === 'predict' && s.mode === 2 ? 'probe' : following(t),
    guess = t.confidence === 0
  const action = {
    probe: '检查反应方向',
    reason: '说说理由',
    model: '自己试验',
    flaw: '找出推理漏洞',
    v1: '换成加碱，独立试试',
    v2: '再试实验数据题',
  }
  const note =
    t.id === 'model'
      ? t.correct
        ? '两杯都把一份 A⁻ 转成了 HA。'
        : '检查方向与反应量。加酸消耗 A⁻，每杯应转化一份。甲为 6 / 4，乙为 21 / 19。'
      : q.why
  return `<div class="eyebrow">${t.confidence == null ? '作答反馈' : confidences[t.confidence]}</div>
    <h2 class="${t.correct ? '' : 'warn'}">${t.correct ? (guess ? '猜对了，再验证一下' : '回答正确') : t.confidence === 2 ? '很确定，却答错了' : '再检查一下'}</h2>
    ${q.options ? `<p>你的选择　${q.options[t.answer]}${q.reasons ? ' · ' + q.reasons[t.reason] : ''}</p>` : ''}
    ${t.id === 'predict' && !t.reveal ? `<p>${s.mode === 2 ? '先追踪一个质子。你会把它交给 HA 还是 A⁻？' : s.mode === 1 && (!t.correct || guess) ? '想用粒子图检查一下吗？' : '接下来可以用实验验证预测。'}</p>` : `<p>${note}</p>`}
    ${isTest(t.id) ? `<p>${t.credit ? '已获得独立证据。' : t.hints ? '本题用过提示，计入辅助练习。' : t.repeat ? '这道题已经见过，本次为复练。' : '本题未获得独立证据。'} 缓冲容量独立验证 ${evidence(s)} / 2。</p>` : ''}
    ${target ? next('go:' + target, action[target]) : next('map', '返回知识地图')}
    ${t.id === 'predict' ? `<div class="row">${btn('go:model', '直接做实验', 'link')}${!t.reveal ? btn('reveal', '查看解析', 'link') : ''}</div>` : ''}
    ${!target ? btn('retry', '重新练习', 'link wide') : btn('go:v2', '换到数据题', 'link wide', target === 'v2' ? 'hidden' : '')}`
}
export function exploreView(s) {
  const t = s.tasks[s.node]
  return shell(
    scene(s.node, t),
    `<div class="row rule"><strong>${topics[s.node]}　${nodes[s.node][0]}</strong>${mode(s)}</div>
    <div class="tag">原创　/　${t.hints ? '辅助练习' : t.repeat ? '复练' : isTest(t.id) ? '独立验证' : s.node === 5 ? '探索实验' : '短挑战'}</div>
    ${t.done ? feedback(s, t) : activity(t)}
    <div class="row">${btn('map', '←　保存并返回地图', 'link')}${btn('exam', '去做真题', 'link')}</div>`,
  )
}
