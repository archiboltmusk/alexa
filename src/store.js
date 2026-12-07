const fs = require('fs');
const path = require('path');

const DATA_DIR = path.join(__dirname, '..', 'data');
const STORE_PATH = path.join(DATA_DIR, 'store.json');

const DEFAULT_DATA = {
  tasks: [
    { id: '1', title: 'Review Alexa skill intents', completed: false, createdAt: new Date().toISOString() },
    { id: '2', title: 'Test voice commands', completed: false, createdAt: new Date().toISOString() }
  ],
  notes: [
    { id: '1', text: 'Alexa Productivity Hub is ready to use.', createdAt: new Date().toISOString() }
  ]
};

function ensureStore() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(STORE_PATH)) {
    fs.writeFileSync(STORE_PATH, JSON.stringify(DEFAULT_DATA, null, 2));
  }
}

function readStore() {
  ensureStore();
  return JSON.parse(fs.readFileSync(STORE_PATH, 'utf8'));
}

function writeStore(data) {
  ensureStore();
  fs.writeFileSync(STORE_PATH, JSON.stringify(data, null, 2));
}

function addTask(title) {
  const store = readStore();
  const task = {
    id: Date.now().toString(),
    title: title.trim(),
    completed: false,
    createdAt: new Date().toISOString()
  };
  store.tasks.push(task);
  writeStore(store);
  return task;
}

function listTasks(includeCompleted = false) {
  const store = readStore();
  return includeCompleted ? store.tasks : store.tasks.filter(t => !t.completed);
}

function completeTask(query) {
  const store = readStore();
  const normalized = query.trim().toLowerCase();
  const task = store.tasks.find(
    t => !t.completed && (t.id === query || t.title.toLowerCase().includes(normalized))
  );
  if (!task) return null;
  task.completed = true;
  task.completedAt = new Date().toISOString();
  writeStore(store);
  return task;
}

function deleteTask(id) {
  const store = readStore();
  const idx = store.tasks.findIndex(t => t.id === id);
  if (idx === -1) return false;
  store.tasks.splice(idx, 1);
  writeStore(store);
  return true;
}

function addNote(text) {
  const store = readStore();
  const note = {
    id: Date.now().toString(),
    text: text.trim(),
    createdAt: new Date().toISOString()
  };
  store.notes.push(note);
  writeStore(store);
  return note;
}

function listNotes() {
  return readStore().notes;
}

function deleteNote(id) {
  const store = readStore();
  const idx = store.notes.findIndex(n => n.id === id);
  if (idx === -1) return false;
  store.notes.splice(idx, 1);
  writeStore(store);
  return true;
}

module.exports = {
  readStore,
  addTask,
  listTasks,
  completeTask,
  deleteTask,
  addNote,
  listNotes,
  deleteNote
};
