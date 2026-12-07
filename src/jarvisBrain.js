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

  // Direct macOS control & JARVIS scenes
  if (lower.includes('focus mode')) {
    await macControl.setMute(true);
    await macControl.notify('JARVIS Focus Mode', 'Mac muted. Time to lock in.');
    return { reply: 'Focus mode activated. Mac audio muted and notifications silenced.', action: 'scene_focus' };
  }
  if (lower.includes('goodnight') || lower.includes('sleep mode')) {
    await macControl.setMute(true);
    return { reply: 'Goodnight. Mac muted. Rest well and I will brief you in the morning.', action: 'scene_goodnight' };
  }
  if (lower.includes('calendar') || lower.includes('schedule') || lower.includes('events')) {
    const events = await macControl.getTodayEvents();
    const reply = events.length
      ? `Today's schedule: ${events.join('; ')}.`
      : 'Your macOS Calendar is clear for today.';
    return { reply, action: 'calendar' };
  }
  if (lower.includes('bath') || lower.includes('shower')) {
    const bathAdvice = await getBestBathTime();
    return { reply: bathAdvice, action: 'bath_time' };
  }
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

  // If Ollama is running locally (100% free & offline), use it
  const ollamaModel = process.env.OLLAMA_MODEL || 'llama3.2';
  try {
    const pending = store.listTasks(false).map(t => t.title);
    const notes = store.listNotes().map(n => n.text);
    const systemContext =
      `You are JARVIS, Tony Stark's intelligent AI assistant. ` +
      `When solving any problem, respond clearly with: (1) Diagnosis, (2) Actionable Plan, and (3) Immediate Next Step. ` +
      `Pending tasks: ${JSON.stringify(pending)}. Notes: ${JSON.stringify(notes)}. ` +
      `Keep it concise and spoken-friendly.`;

    const res = await fetch('http://127.0.0.1:11434/api/generate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: ollamaModel,
        prompt: `${systemContext}\n\nUser: ${text}`,
        stream: false
      })
    });
    if (res.ok) {
      const data = await res.json();
      if (data?.response?.trim()) {
        return { reply: data.response.trim(), action: 'ollama' };
      }
    }
  } catch {
    // Ollama not running; fall through to Gemini or local fallback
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

async function getBestBathTime(lat = 28.6139, lon = 77.2090) {
  try {
    const url = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&hourly=temperature_2m&timezone=auto&forecast_days=1`;
    const res = await fetch(url);
    const data = await res.json();
    const times = data?.hourly?.time || [];
    const temps = data?.hourly?.temperature_2m || [];

    if (times.length === 0) {
      return 'I could not fetch local weather right now, but late afternoon is usually warmest for a bath.';
    }

    const nowHour = new Date().getHours();
    let bestIdx = -1;
    let bestTemp = -Infinity;

    for (let i = 0; i < times.length; i++) {
      const hour = new Date(times[i]).getHours();
      if (hour >= nowHour && temps[i] > bestTemp) {
        bestTemp = temps[i];
        bestIdx = i;
      }
    }

    if (bestIdx === -1) {
      bestIdx = temps.indexOf(Math.max(...temps));
      bestTemp = temps[bestIdx];
    }

    const bestTime = new Date(times[bestIdx]).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
    return `Based on local weather, the best time to take a bath today is around ${bestTime} when it's warmest at ${bestTemp}°C.`;
  } catch (err) {
    return 'Unable to reach weather service right now. Aim for the warmest part of the afternoon.';
  }
}

module.exports = { askJarvis, buildBriefing, getBestBathTime };
