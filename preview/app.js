import { nodes, questions, examHints } from './content.js'
import { btn, next, mode, esc, confidences } from './ui.js'
import { fresh, mapView, evidence, canSubmit, evaluate, following, exploreView, counts } from './explore.js'
import { exam, examView, insertText, conditions, result } from './exam.js'

const key = 'msa.buffers.preview.v1'
const main = document.querySelector('main'),
  dialog = document.querySelector('dialog')
const empty = () => ({
  page: 'map',
  node: 5,
  mode: 1,
  guide: 1,
  tasks: {},
  log: [],
  exam: exam(),
  papers: [],
})
let s = empty(),
  field = null
const warn = () => (document.querySelector('#notice').textContent = '本机存储不可用，本次进度可能无法保留。')
try {
  const restored = JSON.parse(localStorage.getItem(key))
  if (restored?.log && restored.tasks && restored.exam) s = restored
} catch {
  warn()
}
function save() {
  try {
    localStorage.setItem(key, JSON.stringify(s))
  } catch {
    warn()
  }
}
document.querySelector('kbd').textContent = navigator.platform.includes('Mac') ? '⌘ /' : 'Ctrl /'
function render(keep = false) {
  const focused = document.activeElement.dataset.action,
    y = window.scrollY
  main.innerHTML = s.page === 'map' ? mapView(s) : s.page === 'study' ? exploreView(s) : examView(s.exam)
  document
    .querySelectorAll('nav button')
    .forEach((b) =>
      b.setAttribute(
        'aria-current',
        (s.page === 'exam' ? 'exam' : 'map') === b.dataset.action ? 'page' : 'false',
      ),
    )
  field = main.querySelector('textarea')
  if (keep) {
    const same = Array.from(main.querySelectorAll('button:not(.dot)')).find(
      (b) => b.dataset.action === focused,
    )
    same?.focus({ preventScroll: true })
    window.scrollTo(0, y)
  } else {
    main.focus({ preventScroll: true })
    window.scrollTo(0, 0)
  }
}
function popup(title, content) {
  dialog.innerHTML = `<div class="row rule"><h2 id="dialogTitle">${title}</h2>${btn('close', '收起　×', 'link')}</div>${content}`
  if (!dialog.open) dialog.showModal()
  else dialog.querySelector('button').focus()
}
function history() {
  const rows = s.log
    .slice()
    .reverse()
    .map((t) => {
      const q = questions[t.id]
      const response = t.skip
        ? '已跳过'
        : [
            q.options?.[t.answer],
            q.reasons?.[t.reason],
            confidences[t.confidence],
            t.moves.length
              ? counts(t)
                  .map((pair) => pair.join(' / '))
                  .join('，')
              : '',
            t.correct ? '正确' : '需复习',
            t.hints ? '受助 ' + t.hints + ' 次' : '',
            t.reveal ? '已看解析' : '',
            t.credit ? '独立证据' : '',
          ]
            .filter(Boolean)
            .join(' · ')
      return `<article>${q.q}<p>${response}</p></article>`
    })
  popup(
    '学习记录',
    `<p>缓冲容量　独立验证 ${evidence(s)} / 2<br>加碱建模和实验数据题均需首次独立答对。短挑战只记录练习。</p>
    ${s.papers.map((e, i) => btn('paper:' + i, `FRQ 4 · ${i ? '订正 ' + i : '初答'}　${result(e)}　›`, 'outline')).join('')}
    ${rows.join('') || '<p>还没有知识探索记录。</p>'}
    <small>仅在此浏览器保存体验版进度和草稿。</small>${btn('reset', '清除本机体验记录', 'link wide warn')}`,
  )
}
function tutor() {
  const t = s.tasks[s.node],
    e = s.exam
  const study = s.page === 'study' && !t.done,
    writing = s.page === 'exam' && e.screen === 'write'
  const levels = study ? questions[t.id].hints : writing ? examHints[e.part] : []
  const depth = study ? t.hints : writing ? e.hints[e.part] : 0
  const last = s.log.filter((x) => !x.skip).at(-1)
  const evidenceNote = last
    ? `上次提交「${questions[last.id].q}」${last.correct ? '答对了' : '还需复习'}。${last.confidence === 0 ? '你标了猜的，建议换个方式再试。' : ''}`
    : '还没有提交探索题，可以从任意节点开始。'
  popup(
    '本地规则导师',
    `<div class="row">参与程度 ${mode(s).replace('id="mode"', 'id="coachMode"')}</div><p>使用预设追问，不连接外部 AI。</p>
    <details><summary>怎样操作？</summary><p>${writing ? '点击题干下划线内容，插入当前过程或文字框。切问自动暂存。' : study ? '选择选项或点箭头转换粒子，再提交。返回地图可保留这一步。' : '点击地图节点开始，或直接从页首进入真题。'} 操作说明不影响独立性。</p></details>
    <details><summary>依据我的提交给建议</summary><p>${esc(evidenceNote)}</p></details>
    ${levels
      .slice(0, depth)
      .map((x, i) => `<article>提示 ${i + 1}<p>${x}</p></article>`)
      .join('')}
    ${depth < levels.length ? `<p>查看解题提示会把当前${writing ? '小问' : '任务'}标为辅助练习。关闭导师或切换模式不会清除此记录。</p>${next('hint', depth ? '再给一点提示' : '确认查看提示')}` : ''}
    ${btn('close', '我想自己试试', 'link wide')}`,
  )
}
function go(id) {
  if (!id) {
    delete s.tasks[s.node]
    s.page = 'map'
    return
  }
  const t = fresh(id)
  t.repeat = s.log.some((x) => x.id === id)
  if (id === 'flaw') t.moves = [0, 1].map((cup) => ({ cup, delta: 1 }))
  s.tasks[s.node] = t
}
function capture(t, skip) {
  if (!skip) Object.assign(t, evaluate(t))
  t.skip = skip
  t.done = true
  t.credit = Boolean(['v1', 'v2'].includes(t.id) && t.correct && !t.hints && !t.repeat && t.confidence !== 0)
  s.log.push(structuredClone({ ...t, node: s.node }))
}
function archive() {
  s.exam.screen = 'review'
  s.papers.push(structuredClone(s.exam))
}
dialog.addEventListener('close', () => {
  if (dialog.dataset.refresh) {
    delete dialog.dataset.refresh
    const tag = main.querySelector('.tag') || main.querySelector('.rule strong')
    if (tag) tag.textContent = s.page === 'study' ? '原创　/　辅助练习' : '缓冲溶液　/　辅助练习'
  }
})
document.addEventListener('keydown', (event) => {
  if (event.isComposing) return
  if ((event.metaKey || event.ctrlKey) && event.key === '/') {
    event.preventDefault()
    if (dialog.open) dialog.close()
    else tutor()
  }
})
document.addEventListener('focusin', (event) => {
  if (event.target.matches('textarea')) field = event.target
})
document.addEventListener('change', (event) => {
  if (['mode', 'coachMode'].includes(event.target.id)) {
    s.mode = Number(event.target.value)
    document.querySelectorAll('select').forEach((x) => (x.value = s.mode))
    save()
  }
})
document.addEventListener('input', (event) => {
  const k = event.target.dataset.field
  if (!k) return
  const e = s.exam,
    value = event.target.value
  e.fields[k] = value
  // Keep completed edits, not a log of keystrokes.
  save()
})
document.addEventListener('focusout', (event) => {
  const k = event.target.dataset.field
  if (k) {
    const e = s.exam
    if (e.changes.findLast((c) => c.key === k)?.value !== e.fields[k]) {
      e.changes.push({ key: k, value: e.fields[k] })
      save()
    }
  }
})
document.addEventListener('click', (event) => {
  const b = event.target.closest('[data-action]')
  if (!b) return
  event.preventDefault()
  const [action, arg, val] = b.dataset.action.split(':'),
    i = Number(arg)
  const t = s.tasks[s.node],
    e = s.exam
  let keep = false
  switch (action) {
    case 'map':
      s.page = 'map'
      s.guide = 0
      break
    case 'guide':
      s.guide = s.guide ? 0 : 1
      keep = true
      break
    case 'node':
      s.node = i
      if (s.guide) s.guide = 2
      keep = true
      break
    case 'study':
      s.node = i
    // fall through
    case 'start':
      s.page = 'study'
      s.guide = 0
      if (!s.tasks[s.node]) go(s.node === 5 ? 'predict' : String(s.node))
      break
    case 'retry':
      go(s.node === 5 ? 'predict' : String(s.node))
      break
    case 'go':
      go(arg)
      break

    case 'answer':
    case 'reason':
    case 'confidence':
      t[action] = i
      t.changes.push({ action, value: i })
      keep = true
      break
    case 'move':
      t.moves.push({ cup: i, delta: Number(val) })
      t.changes.push(t.moves.at(-1))
      keep = true
      break
    case 'undo':
      t.moves.pop()
      t.changes.push(action)
      keep = true
      break
    case 'restart':
      t.moves = []
      t.changes.push(action)
      keep = true
      break
    case 'submit':
      if (!canSubmit(t)) return
      capture(t, false)
      break
    case 'skip':
      capture(t, true)
      go(following(t))
      break
    case 'reveal':
      t.reveal = true
      s.log.findLast((x) => x.id === t.id).reveal = true
      keep = true
      break
    case 'exam':
      s.page = 'exam'
      s.guide = 0
      break
    case 'part':
      e.part = i
      e.screen = 'write'
      break
    case 'compare':
      e.choice = i
      e.changes.push({ key: 'choice', value: i })
      keep = true
      break
    case 'insert':
    case 'symbol':
      if (field) insertText(field, b)
      return
    case 'check':
      e.screen = 'check'
      break
    case 'handin':
      if (e.screen !== 'check' || conditions(e)[0].includes('格式')) return
      archive()
      break
    case 'rate':
      e.ratings[i] = val === '2' ? null : Number(val)
      s.papers[s.papers.length - 1] = structuredClone(e)
      keep = true
      break
    case 'correct':
      s.exam = { ...exam(), fields: { ...e.fields }, choice: e.choice, correction: true, hints: [...e.hints] }
      break
    case 'paper': {
      const p = s.papers[i]
      popup(
        'FRQ 4 · ' + result(p),
        ['work', 'mass', 'one', 'four', 'why']
          .map(
            (k, j) =>
              `<article>${['过程', '(a) g', '步骤 1', '步骤 4', '(c) ' + (['更高', '更低', '相同'][p.choice] || '')][j]}<pre>${esc(p.fields[k] || '—')}</pre></article>`,
          )
          .join('') + btn('history', '返回记录', 'link'),
      )
      return
    }
    case 'tutor':
      tutor()
      return
    case 'hint':
      if (s.page === 'study') t.hints++
      else e.hints[e.part]++
      dialog.dataset.refresh = '1'
      save()
      tutor()
      return
    case 'history':
      history()
      return
    case 'close':
      dialog.close()
      return
    case 'reset':
      popup(
        '清除体验记录？',
        '<p>会删除本机体验版的草稿、交卷和探索记录，原站档案不受影响。</p>' +
          btn('clear', '确认清除', 'primary'),
      )
      return
    case 'clear':
      dialog.close()
      s = empty()
      break
    default:
      return
  }
  save()
  render(keep)
})
render()
