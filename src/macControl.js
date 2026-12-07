const { execFile } = require('child_process');

const ALLOWED_APPS = new Set([
  'Safari',
  'Google Chrome',
  'Visual Studio Code',
  'Terminal',
  'Notes',
  'Finder',
  'Spotify',
  'Slack'
]);

function runOsascript(script) {
  return new Promise((resolve, reject) => {
    if (process.platform !== 'darwin') {
      return resolve('macOS control is only available on macOS.');
    }
    execFile('osascript', ['-e', script], (err, stdout) => {
      if (err) return reject(err);
      resolve(stdout.trim());
    });
  });
}

async function openApp(appName) {
  const match = Array.from(ALLOWED_APPS).find(
    a => a.toLowerCase() === appName.trim().toLowerCase()
  );
  if (!match) {
    throw new Error(`App "${appName}" is not in the allowed list: ${Array.from(ALLOWED_APPS).join(', ')}`);
  }
  if (process.platform !== 'darwin') return `Would open ${match} on macOS.`;
  await new Promise((resolve, reject) => {
    execFile('open', ['-a', match], err => (err ? reject(err) : resolve()));
  });
  return `Opened ${match}.`;
}

async function setMute(muted) {
  await runOsascript(`set volume output muted ${muted ? 'true' : 'false'}`);
  return muted ? 'Mac audio muted.' : 'Mac audio unmuted.';
}

async function notify(title, message) {
  const safeTitle = String(title).replace(/"/g, '\\"');
  const safeMsg = String(message).replace(/"/g, '\\"');
  await runOsascript(`display notification "${safeMsg}" with title "${safeTitle}"`);
  return 'Notification sent.';
}

async function getTodayEvents() {
  if (process.platform !== 'darwin') return [];
  try {
    const script = `
      tell application "Calendar"
        set todayStart to (current date)
        set hours of todayStart to 0
        set minutes of todayStart to 0
        set seconds of todayStart to 0
        set todayEnd to todayStart + (1 * days)
        set eventList to {}
        repeat with cal in calendars
          repeat with ev in (events of cal whose start date >= todayStart and start date < todayEnd)
            set end of eventList to (summary of ev & " at " & time string of start date of ev)
          end repeat
        end repeat
        return eventList as string
      end tell
    `;
    const out = await runOsascript(script);
    return out ? out.split(', ').filter(Boolean) : [];
  } catch {
    return [];
  }
}

module.exports = { openApp, setMute, notify, getTodayEvents, ALLOWED_APPS };
