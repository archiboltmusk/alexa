const test = require('node:test');
const assert = require('node:assert/strict');
const { skill } = require('../src/alexaSkill');

function makeEnvelope(request) {
  return {
    version: '1.0',
    session: {
      new: true,
      sessionId: 'test-session',
      application: { applicationId: 'amzn1.ask.skill.test' }
    },
    context: {
      System: { application: { applicationId: 'amzn1.ask.skill.test' } }
    },
    request
  };
}

test('LaunchRequest greets user with pending task count', async () => {
  const res = await skill.invoke(
    makeEnvelope({
      type: 'LaunchRequest',
      requestId: 'req-1',
      timestamp: new Date().toISOString(),
      locale: 'en-US'
    })
  );
  assert.match(res.response.outputSpeech.ssml, /Welcome to Productivity Hub/);
});

test('AddTaskIntent adds a task and confirms', async () => {
  const res = await skill.invoke(
    makeEnvelope({
      type: 'IntentRequest',
      requestId: 'req-2',
      timestamp: new Date().toISOString(),
      locale: 'en-US',
      intent: {
        name: 'AddTaskIntent',
        slots: { taskName: { name: 'taskName', value: 'buy coffee' } }
      }
    })
  );
  assert.match(res.response.outputSpeech.ssml, /Added "buy coffee" to your tasks/);
});

test('CompleteTaskIntent marks task as completed', async () => {
  const res = await skill.invoke(
    makeEnvelope({
      type: 'IntentRequest',
      requestId: 'req-3',
      timestamp: new Date().toISOString(),
      locale: 'en-US',
      intent: {
        name: 'CompleteTaskIntent',
        slots: { taskName: { name: 'taskName', value: 'buy coffee' } }
      }
    })
  );
  assert.match(res.response.outputSpeech.ssml, /Marked "buy coffee" as completed/);
});
