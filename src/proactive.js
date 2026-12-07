const macControl = require('./macControl');
const jarvis = require('./jarvisBrain');

let intervalId = null;

function startProactiveLoop() {
  if (intervalId) return;
  // Check every 30 minutes for proactive notifications
  intervalId = setInterval(async () => {
    try {
      const briefing = jarvis.buildBriefing();
      await macControl.notify('JARVIS Proactive Update', briefing);
    } catch (err) {
      console.error('Proactive loop error:', err.message);
    }
  }, 30 * 60 * 1000);
}

module.exports = { startProactiveLoop };
