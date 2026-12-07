const express = require('express');
const path = require('path');
const { ExpressAdapter } = require('ask-sdk-express-adapter');
const { skill } = require('./src/alexaSkill');
const store = require('./src/store');
const jarvis = require('./src/jarvisBrain');
const { startProactiveLoop } = require('./src/proactive');

const app = express();
const PORT = process.env.PORT || 3000;

// Alexa Skills Kit endpoint (must be mounted before express.json() so ExpressAdapter can verify signatures)
const adapter = new ExpressAdapter(skill, false, false);
app.post('/alexa', adapter.getRequestHandlers());

app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// Companion REST API for the web dashboard
app.get('/api/tasks', (req, res) => {
  res.json(store.listTasks(true));
});

app.post('/api/tasks', (req, res) => {
  const { title } = req.body;
  if (!title || !title.trim()) {
    return res.status(400).json({ error: 'Task title is required' });
  }
  res.status(201).json(store.addTask(title));
});

app.patch('/api/tasks/:id/complete', (req, res) => {
  const task = store.completeTask(req.params.id);
  if (!task) return res.status(404).json({ error: 'Task not found' });
  res.json(task);
});

app.delete('/api/tasks/:id', (req, res) => {
  const ok = store.deleteTask(req.params.id);
  if (!ok) return res.status(404).json({ error: 'Task not found' });
  res.status(204).end();
});

app.get('/api/notes', (req, res) => {
  res.json(store.listNotes());
});

app.post('/api/notes', (req, res) => {
  const { text } = req.body;
  if (!text || !text.trim()) {
    return res.status(400).json({ error: 'Note text is required' });
  }
  res.status(201).json(store.addNote(text));
});

app.delete('/api/notes/:id', (req, res) => {
  const ok = store.deleteNote(req.params.id);
  if (!ok) return res.status(404).json({ error: 'Note not found' });
  res.status(204).end();
});

// JARVIS AI & macOS Control endpoints
app.get('/api/briefing', (req, res) => {
  res.json({ briefing: jarvis.buildBriefing() });
});

app.get('/api/bath-time', async (req, res) => {
  const { lat, lon } = req.query;
  const advice = await jarvis.getBestBathTime(lat, lon);
  res.json({ advice });
});

app.post('/api/jarvis', async (req, res) => {
  const { prompt } = req.body;
  const result = await jarvis.askJarvis(prompt);
  res.json(result);
});

if (require.main === module) {
  startProactiveLoop();
  app.listen(PORT, () => {
    console.log(`Alexa Productivity App running at http://localhost:${PORT}`);
    console.log(`Alexa Skill Webhook: http://localhost:${PORT}/alexa`);
  });
}

module.exports = app;
