export const esc = (value) =>
  String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
export const btn = (action, label, cls = '', attrs = '') =>
  `<button data-action="${esc(action)}" class="${cls}" ${attrs}>${label}</button>`
export const next = (action, label, disabled = false) =>
  btn(action, label + '　→', 'primary', disabled ? 'disabled' : '')
export const options = (group, values, selected, compact = false) =>
  `<div class="${compact ? 'compact' : 'choices'}">${values.map((v, i) => btn(group + ':' + i, (compact ? '' : `<b>${String.fromCharCode(65 + i)}</b>`) + esc(v), '', `aria-pressed="${i === selected}"`)).join('')}</div>`
export const confidences = ['猜的', '不太确定', '很确定']
export const mode = (s) =>
  `<select aria-label="导师参与程度" id="mode">${['独自闯关', '适时提醒', '全程陪练'].map((m, i) => `<option ${s.mode === i ? 'selected' : ''} value="${i}">${m}</option>`).join('')}</select>`
export const lab = '<img class="lab" src="./lab.webp" alt="两杯等体积缓冲液的实验示意">'
export const shell = (left, right) =>
  `<div class="split"><section>${left}</section><section class="task">${right}</section></div>`
