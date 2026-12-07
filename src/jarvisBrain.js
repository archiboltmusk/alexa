const store = require('./store');
const macControl = require('./macControl');

function buildBriefing() {
  const hour = new Date().getHours();
  const greeting = hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening';
  const pending = store.listTasks(false);
  const notes = store.listNotes();

  const taskSummary =
    pending.length === 0
      ? 'You have no pending tasks.'
      : `You have ${pending.length} pending ${pending.length === 1 ? 'task' : 'tasks'}, starting with "${pending[0].title}".`;

  const noteSummary =
    notes.length > 0 ? ` Your latest note says: "${notes[notes.length - 1].text}".` : '';

  return `${greeting}. ${taskSummary}${noteSummary}`;
}

async function askJarvis(prompt) {
  const text = (prompt || '').trim();
  if (!text) return { reply: 'How can I help you?', action: null };

  const lower = text.toLowerCase();

  // Direct macOS control commands
  if (lower.startsWith('open ')) {
    const appName = text.slice(5).trim();
    try {
      const result = await macControl.openApp(appName);
      return { reply: result, action: 'mac_open' };
    } catch (err) {
      return { reply: err.message, action: 'error' };
    }
  }
  if (lower.includes('mute my mac') || lower === 'mute') {
    const result = await macControl.setMute(true);
    return { reply: result, action: 'mac_mute' };
  }
  if (lower.includes('unmute my mac') || lower === 'unmute') {
    const result = await macControl.setMute(false);
    return { reply: result, action: 'mac_unmute' };
  }

  // If GEMINI_API_KEY is configured, use Gemini for natural reasoning
  const apiKey = process.env.GEMINI_API_KEY;
  if (apiKey) {
    try {
      const pending = store.listTasks(false).map(t => t.title);
      const notes = store.listNotes().map(n => n.text);
      const systemContext =
        `You are JARVIS, a concise, helpful personal AI assistant. ` +
        `Pending tasks: ${JSON.stringify(pending)}. Notes: ${JSON.stringify(notes)}. ` +
        `Reply in 1-3 short, spoken-friendly sentences.`;

      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${apiKey}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents: [{ role: 'user', parts: [{ text: `${systemContext}\n\nUser: ${text}` }] }]
          })
        }
      );
      const data = await res.json();
      const reply = data?.candidates?.[0]?.content?.parts?.[0]?.text?.trim();
      if (reply) return { reply, action: 'gemini' };
    } catch (err) {
      console.error('Gemini API error:', err.message);
    }
  }

  // Smart local fallback
  if (lower.includes('briefing') || lower.includes('focus') || lower.includes('today')) {
    return { reply: buildBriefing(), action: 'briefing' };
  }
  if (lower.startsWith('add task ')) {
    const task = store.addTask(text.slice(9));
    return { reply: `Added "${task.title}" to your tasks.`, action: 'add_task' };
  }
  if (lower.startsWith('remember ')) {
    const note = store.addNote(text.slice(9));
    return { reply: `I'll remember that: "${note.text}".`, action: 'add_note' };
  }

  return {
    reply: `${buildBriefing()} (Tip: set GEMINI_API_KEY for full conversational AI.)`,
    action: 'local_fallback'
  };
}

module.exports = { askJarvis, buildBriefing };
