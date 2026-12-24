const text = JSON.parse(document.getElementById('text').textContent)
const root = document.documentElement
const find = (query) => document.querySelector(query)
const form = find('form')
const field = find('#code')
const message = find('#message')
const button = find('.button.main')
const show = find('.show')
const light = matchMedia('(prefers-color-scheme: light)')

// The guide uses the same two names, so a choice made here stays.
const load = (name) => {
  try {
    return localStorage.getItem(`erp-guide:${name}`)
  } catch {
    return null
  }
}
const save = (name, value) => {
  try {
    localStorage.setItem(`erp-guide:${name}`, value)
  } catch {
    // Private windows can refuse storage. The choice then lasts for this page.
  }
}

const state = { language: load('locale') === 'km' ? 'km' : 'en', message: '', n: 0, until: 0, busy: false }
const say = (key) => text[state.language][key]

const paint = () => {
  root.lang = state.language
  for (const node of document.querySelectorAll('[data-text]')) node.textContent = say(node.dataset.text)
  for (const node of document.querySelectorAll('[data-label]')) {
    node.setAttribute('aria-label', say(node.dataset.label))
    if (node.matches('button')) node.title = say(node.dataset.label)
  }
  for (const node of document.querySelectorAll('[data-language]'))
    node.setAttribute('aria-pressed', String(node.dataset.language === state.language))
  message.textContent = state.message ? say(state.message).replace('{n}', state.n) : ''
  field.toggleAttribute('aria-invalid', false)
  if (['wrong', 'empty'].includes(state.message)) field.setAttribute('aria-invalid', 'true')
  paintButton()
}
// The time runs in the button: inside the message a screen reader would read every second.
const paintButton = () => {
  const left = Math.max(0, Math.ceil((state.until - Date.now()) / 1000))
  button.disabled = state.busy || left > 0
  const time = `${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}`
  button.textContent = left ? say('waitTime').replace('{time}', time) : say(state.busy ? 'opening' : 'open')
  if (left) return setTimeout(paintButton, 500)
  if (state.message === 'wait') tell('')
}
const tell = (key, n = 0) => {
  Object.assign(state, { message: key, n, busy: false, until: key === 'wait' ? Date.now() + n * 1000 : 0 })
  paint()
}

const open = async () => {
  const reply = await fetch('/gate/open', {
    method: 'POST',
    headers: { Accept: 'application/json' },
    body: new URLSearchParams({ code: field.value }),
  })
  if (reply.status !== 204) {
    const { message: key, n } = await reply.json()
    tell(key, n)
    if (key !== 'wait') field.select()
    return
  }
  if (!(await fetch('/gate/session')).ok) return tell('cookie')
  root.classList.add('opened')
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches
  setTimeout(() => location.reload(), calm ? 0 : 520)
}

form.addEventListener('submit', async (event) => {
  event.preventDefault()
  if (button.disabled) return
  if (!field.value.trim()) {
    tell('empty')
    return field.focus()
  }
  Object.assign(state, { message: '', busy: true })
  paint()
  try {
    await open()
  } catch {
    tell('offline')
  }
})
field.addEventListener('input', () => {
  if (state.message && state.message !== 'wait') tell('')
})
show.addEventListener('click', () => {
  const hidden = field.type === 'password'
  field.type = hidden ? 'text' : 'password'
  show.dataset.text = hidden ? 'hide' : 'show'
  show.textContent = say(show.dataset.text)
  field.focus()
})
find('.languages').addEventListener('click', ({ target }) => {
  const picked = target.closest('[data-language]')
  if (!picked) return
  state.language = picked.dataset.language
  save('locale', state.language)
  paint()
})
find('.theme').addEventListener('click', () => {
  root.dataset.theme = root.dataset.theme === 'light' ? 'dark' : 'light'
  save('theme', root.dataset.theme)
})

const theme = load('theme') ?? 'dark'
root.dataset.theme = theme === 'auto' ? (light.matches ? 'light' : 'dark') : theme
find('.tools').hidden = false
show.hidden = false
paint()
