import './style.css'
import { supabase } from './supabase.js'

/* ------------------------------------------------------------------
 * App bootstrap + state
 * ------------------------------------------------------------------ */

const app = document.querySelector('#app')

let todos = []
let isDarkTheme = false
let currentHue = 220

const APP_TEMPLATE = `
  <main class="todo-app">
    <header class="todo-header">
      <h1 class="todo-title">To-Do List</h1>
    </header>

    <form id="todo-form" class="todo-form">
      <label for="todo-input" class="sr-only">New todo</label>
      <input
        class="todo-input"
        id="todo-input"
        name="todo"
        type="text"
        placeholder="What needs to be done?"
        autocomplete="off"
      />
      <button class="btn btn-primary" type="submit">Add</button>
    </form>

    <section class="todo-items-container" aria-live="polite">
      <p id="empty-state" class="empty-state">No todos yet. Add your first one.</p>
      <ul id="todo-list" class="todo-list"></ul>
    </section>
  </main>
`

app.innerHTML = APP_TEMPLATE

/* ------------------------------------------------------------------
 * DOM refs
 * ------------------------------------------------------------------ */

const todoForm = document.querySelector('#todo-form')
const todoInput = document.querySelector('#todo-input')
const todoList = document.querySelector('#todo-list')
const emptyState = document.querySelector('#empty-state')

// Optional refs kept for future theme controls in the UI.
const themeToggleBtn = document.querySelector('#theme-toggle-btn')
const themeHueInput = document.querySelector('#theme-hue')

/* ------------------------------------------------------------------
 * Theme helpers
 * ------------------------------------------------------------------ */

function hsl(h, s, l) {
  return `hsl(${h} ${s}% ${l}%)`
}

function hsla(h, s, l, a) {
  return `hsl(${h} ${s}% ${l}% / ${a})`
}

function applyColors(dark) {
  const h = currentHue
  const root = document.documentElement.style
  const accentS = 72
  const successH = 145
  const warningH = 36
  const errorH = 0

  if (dark) {
    root.setProperty('--todo-clr-surface-page', hsl(h, 22, 7))
    root.setProperty('--todo-clr-surface-card', hsl(h, 24, 12))
    root.setProperty('--todo-clr-surface-raised', hsl(h, 20, 18))

    root.setProperty('--todo-clr-on-surface-text', hsl(h, 14, 92))
    root.setProperty('--todo-clr-on-surface-text-secondary', hsl(h, 11, 68))
    root.setProperty('--todo-clr-on-surface-text-muted', hsl(h, 9, 52))

    root.setProperty('--todo-clr-accent', hsl(h, accentS, 68))
    root.setProperty('--todo-clr-accent-dim', hsl(h, 42, 18))
    root.setProperty('--todo-clr-accent-glow', hsla(h, accentS, 68, 0.25))

    root.setProperty('--todo-clr-success', hsl(successH, 55, 62))
    root.setProperty('--todo-clr-success-dim', hsl(successH, 36, 18))
    root.setProperty('--todo-clr-warning', hsl(warningH, 82, 62))
    root.setProperty('--todo-clr-warning-dim', hsl(warningH, 46, 20))
    root.setProperty('--todo-clr-error', hsl(errorH, 75, 64))
    root.setProperty('--todo-clr-error-dim', hsl(errorH, 42, 18))

    root.setProperty('--todo-clr-action-primary', '#f0f0f0')
    root.setProperty('--todo-clr-action-primary-text', '#111111')
    root.setProperty('--todo-clr-on-surface-interactive-focus-ring', hsla(h, 60, 70, 0.5))
  } else {
    root.setProperty('--todo-clr-surface-page', hsl(h, 30, 95))
    root.setProperty('--todo-clr-surface-card', hsl(h, 28, 98))
    root.setProperty('--todo-clr-surface-raised', hsl(h, 20, 92))

    root.setProperty('--todo-clr-on-surface-text', hsl(h, 24, 14))
    root.setProperty('--todo-clr-on-surface-text-secondary', hsl(h, 18, 38))
    root.setProperty('--todo-clr-on-surface-text-muted', hsl(h, 12, 56))

    root.setProperty('--todo-clr-accent', hsl(h, accentS, 44))
    root.setProperty('--todo-clr-accent-dim', hsl(h, 48, 94))
    root.setProperty('--todo-clr-accent-glow', hsla(h, accentS, 44, 0.16))

    root.setProperty('--todo-clr-success', hsl(successH, 62, 35))
    root.setProperty('--todo-clr-success-dim', hsl(successH, 62, 93))
    root.setProperty('--todo-clr-warning', hsl(warningH, 92, 40))
    root.setProperty('--todo-clr-warning-dim', hsl(warningH, 92, 94))
    root.setProperty('--todo-clr-error', hsl(errorH, 74, 42))
    root.setProperty('--todo-clr-error-dim', hsl(errorH, 78, 94))

    root.setProperty('--todo-clr-action-primary', '#1a1a1a')
    root.setProperty('--todo-clr-action-primary-text', '#ffffff')
    root.setProperty('--todo-clr-on-surface-interactive-focus-ring', hsla(h, 70, 60, 0.5))
  }
}

function applyTheme() {
  document.documentElement.dataset.theme = isDarkTheme ? 'dark' : 'light'
  applyColors(isDarkTheme)
}

/* ------------------------------------------------------------------
 * Todo model + rendering helpers
 * ------------------------------------------------------------------ */

function createTodo(text) {
  return {
    id: crypto.randomUUID(),
    text,
    is_complete: false,
    created_at: new Date().toISOString(),
  }
}

const HTML_ENTITIES = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;',
}

function escapeHtml(value) {
  return value.replace(/[&<>"']/g, (char) => HTML_ENTITIES[char])
}

function renderTodos() {
  if (todos.length === 0) {
    emptyState.hidden = false
    todoList.innerHTML = ''
    return
  }

  emptyState.hidden = true

  todoList.innerHTML = todos
    .map(
      (todo) => `
        <li class="todo-item${todo.is_complete ? ' is-complete' : ''}">
          <label class="todo-label">
            <input
              class="todo-toggle"
              type="checkbox"
              data-action="toggle"
              data-id="${todo.id}"
              ${todo.is_complete ? 'checked' : ''}
            />
            <span>${escapeHtml(todo.text)}</span>
          </label>
          <button
            class="btn btn-delete"
            type="button"
            data-action="delete"
            data-id="${todo.id}"
            aria-label="Delete todo"
          >
            <svg class="trash-icon" viewBox="0 0 24 24" aria-hidden="true">
              <path
                d="M9 3h6l1 2h4v2H4V5h4l1-2Zm-2 6h2v9H7V9Zm4 0h2v9h-2V9Zm4 0h2v9h-2V9ZM6 9h12v11a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2V9Z"
                fill="currentColor"
              />
            </svg>
            <span class="sr-only">Delete</span>
          </button>
        </li>
      `
    )
    .join('')
}

/* ------------------------------------------------------------------
 * Event handlers
 * ------------------------------------------------------------------ */

todoForm.addEventListener('submit', async (event) => {
  event.preventDefault()

  const text = todoInput.value.trim()
  if (!text) return

  const { error } = await supabase.from('todos').insert({
    text,
    is_complete: false,
  })

  if (error) {
    console.error('Failed to add todo to Supabase:', error)
    return
  }

  todoInput.value = ''
  todoInput.focus()
  await loadTodos()
})

todoList.addEventListener('click', async (event) => {
  const target = event.target
  if (!(target instanceof HTMLElement)) return

  const actionElement = target.closest('[data-action]')
  if (!(actionElement instanceof HTMLElement)) return

  const { action, id } = actionElement.dataset
  if (!action || !id) return

  if (action === 'delete') {
    const todoId = Number(id)
    if (Number.isNaN(todoId)) return

    const { error } = await supabase.from('todos').delete().eq('id', todoId)

    if (error) {
      console.error('Failed to delete todo from Supabase:', error)
      return
    }

    await loadTodos()
    return
  }
})

todoList.addEventListener('change', async (event) => {
  const target = event.target
  if (!(target instanceof HTMLInputElement)) return
  if (target.dataset.action !== 'toggle' || target.type !== 'checkbox') return

  const todoId = Number(target.dataset.id)
  if (Number.isNaN(todoId)) return

  const newValue = target.checked

  const { error } = await supabase
    .from('todos')
    .update({ is_complete: newValue })
    .eq('id', todoId)

  if (error) {
    console.error('Failed to toggle todo in Supabase:', error)
    // Revert checkbox UI if DB update fails.
    target.checked = !newValue
    return
  }

  await loadTodos()
})

async function loadTodos() {
  const { data, error } = await supabase
    .from('todos')
    .select('id, text, is_complete, created_at')
    .order('created_at', { ascending: true })

  if (error) {
    console.error('Failed to load todos from Supabase:', error)
    return
  }

  todos = data ?? []
  renderTodos()
}

function registerOptionalThemeControls() {
  if (themeHueInput) {
    themeHueInput.addEventListener('input', () => {
      currentHue = Number(themeHueInput.value)
      applyTheme()
    })
  }

  if (themeToggleBtn) {
    themeToggleBtn.addEventListener('click', () => {
      isDarkTheme = !isDarkTheme
      applyTheme()
    })
  }
}

/* ------------------------------------------------------------------
 * Init
 * ------------------------------------------------------------------ */

registerOptionalThemeControls()
applyTheme()
loadTodos()
