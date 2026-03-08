import './style.css'

const app = document.querySelector('#app')

let todos = []

app.innerHTML = `
  <main class="todo-app">
    <h1>To-Do List</h1>

    <form id="todo-form" class="todo-form">
      <label for="todo-input" class="sr-only">New todo</label>
      <input
        id="todo-input"
        name="todo"
        type="text"
        placeholder="What needs to be done?"
        autocomplete="off"
      />
      <button type="submit">Add</button>
    </form>

    <p id="empty-state" class="empty-state">No todos yet. Add your first one.</p>
    <ul id="todo-list" class="todo-list"></ul>
  </main>
`

const todoForm = document.querySelector('#todo-form')
const todoInput = document.querySelector('#todo-input')
const todoList = document.querySelector('#todo-list')
const emptyState = document.querySelector('#empty-state')

function createTodo(text) {
  return {
    id: crypto.randomUUID(),
    text,
    completed: false,
  }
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
        <li class="todo-item${todo.completed ? ' is-complete' : ''}">
          <label class="todo-label">
            <input
              class="todo-toggle"
              type="checkbox"
              data-action="toggle"
              data-id="${todo.id}"
              ${todo.completed ? 'checked' : ''}
            />
            <span>${todo.text}</span>
          </label>
          <button
            class="delete-btn"
            type="button"
            data-action="delete"
            data-id="${todo.id}"
            aria-label="Delete todo"
          >
            Delete
          </button>
        </li>
      `
    )
    .join('')
}

todoForm.addEventListener('submit', (event) => {
  event.preventDefault()

  const text = todoInput.value.trim()
  if (!text) {
    return
  }

  todos = [createTodo(text), ...todos]
  todoInput.value = ''
  todoInput.focus()
  renderTodos()
})

todoList.addEventListener('click', (event) => {
  const target = event.target
  if (!(target instanceof HTMLElement)) {
    return
  }

  const actionElement = target.closest('[data-action]')
  if (!(actionElement instanceof HTMLElement)) {
    return
  }

  const { action, id } = actionElement.dataset
  if (!action || !id) {
    return
  }

  if (action === 'delete') {
    todos = todos.filter((todo) => todo.id !== id)
  } else if (action === 'toggle') {
    todos = todos.map((todo) =>
      todo.id === id ? { ...todo, completed: !todo.completed } : todo
    )
  }

  renderTodos()
})

renderTodos()
