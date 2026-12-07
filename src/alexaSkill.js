const Alexa = require('ask-sdk-core');
const store = require('./store');

const LaunchRequestHandler = {
  canHandle(handlerInput) {
    return Alexa.getRequestType(handlerInput.requestEnvelope) === 'LaunchRequest';
  },
  handle(handlerInput) {
    const pendingCount = store.listTasks(false).length;
    const speakOutput =
      `Welcome to Productivity Hub. You have ${pendingCount} pending ${pendingCount === 1 ? 'task' : 'tasks'}. ` +
      `You can say "add task buy milk", "list my tasks", "complete task buy milk", or "take a note".`;

    return handlerInput.responseBuilder
      .speak(speakOutput)
      .reprompt('What would you like to do?')
      .getResponse();
  }
};

const AddTaskIntentHandler = {
  canHandle(handlerInput) {
    return (
      Alexa.getRequestType(handlerInput.requestEnvelope) === 'IntentRequest' &&
      Alexa.getIntentName(handlerInput.requestEnvelope) === 'AddTaskIntent'
    );
  },
  handle(handlerInput) {
    const taskName = Alexa.getSlotValue(handlerInput.requestEnvelope, 'taskName');
    if (!taskName) {
      return handlerInput.responseBuilder
        .speak('What task would you like me to add?')
        .reprompt('Please tell me the task name.')
        .getResponse();
    }

    const task = store.addTask(taskName);
    return handlerInput.responseBuilder
      .speak(`Added "${task.title}" to your tasks.`)
      .reprompt('Anything else?')
      .getResponse();
  }
};

const ListTasksIntentHandler = {
  canHandle(handlerInput) {
    return (
      Alexa.getRequestType(handlerInput.requestEnvelope) === 'IntentRequest' &&
      Alexa.getIntentName(handlerInput.requestEnvelope) === 'ListTasksIntent'
    );
  },
  handle(handlerInput) {
    const tasks = store.listTasks(false);
    if (tasks.length === 0) {
      return handlerInput.responseBuilder
        .speak('You have no pending tasks. Great job!')
        .reprompt('Would you like to add a new task?')
        .getResponse();
    }

    const listText = tasks.map((t, i) => `${i + 1}: ${t.title}`).join('. ');
    return handlerInput.responseBuilder
      .speak(`You have ${tasks.length} pending ${tasks.length === 1 ? 'task' : 'tasks'}: ${listText}.`)
      .reprompt('What would you like to do next?')
      .getResponse();
  }
};

const CompleteTaskIntentHandler = {
  canHandle(handlerInput) {
    return (
      Alexa.getRequestType(handlerInput.requestEnvelope) === 'IntentRequest' &&
      Alexa.getIntentName(handlerInput.requestEnvelope) === 'CompleteTaskIntent'
    );
  },
  handle(handlerInput) {
    const taskName = Alexa.getSlotValue(handlerInput.requestEnvelope, 'taskName');
    if (!taskName) {
      return handlerInput.responseBuilder
        .speak('Which task did you complete?')
        .reprompt('Please say the name of the task.')
        .getResponse();
    }

    const completed = store.completeTask(taskName);
    if (!completed) {
      return handlerInput.responseBuilder
        .speak(`I couldn't find a pending task matching "${taskName}".`)
        .reprompt('Try saying "list my tasks" to hear your current tasks.')
        .getResponse();
    }

    return handlerInput.responseBuilder
      .speak(`Marked "${completed.title}" as completed.`)
      .reprompt('Anything else?')
      .getResponse();
  }
};

const AddNoteIntentHandler = {
  canHandle(handlerInput) {
    return (
      Alexa.getRequestType(handlerInput.requestEnvelope) === 'IntentRequest' &&
      Alexa.getIntentName(handlerInput.requestEnvelope) === 'AddNoteIntent'
    );
  },
  handle(handlerInput) {
    const noteText = Alexa.getSlotValue(handlerInput.requestEnvelope, 'noteText');
    if (!noteText) {
      return handlerInput.responseBuilder
        .speak('What would you like your note to say?')
        .reprompt('Please dictate your note.')
        .getResponse();
    }

    const note = store.addNote(noteText);
    return handlerInput.responseBuilder
      .speak(`Saved your note: "${note.text}".`)
      .reprompt('Anything else?')
      .getResponse();
  }
};

const ListNotesIntentHandler = {
  canHandle(handlerInput) {
    return (
      Alexa.getRequestType(handlerInput.requestEnvelope) === 'IntentRequest' &&
      Alexa.getIntentName(handlerInput.requestEnvelope) === 'ListNotesIntent'
    );
  },
  handle(handlerInput) {
    const notes = store.listNotes();
    if (notes.length === 0) {
      return handlerInput.responseBuilder
        .speak('You have no saved notes.')
        .reprompt('Would you like to add a note?')
        .getResponse();
    }

    const notesText = notes.map((n, i) => `Note ${i + 1}: ${n.text}`).join('. ');
    return handlerInput.responseBuilder
      .speak(`You have ${notes.length} ${notes.length === 1 ? 'note' : 'notes'}: ${notesText}.`)
      .reprompt('What would you like to do next?')
      .getResponse();
  }
};

const HelpIntentHandler = {
  canHandle(handlerInput) {
    return (
      Alexa.getRequestType(handlerInput.requestEnvelope) === 'IntentRequest' &&
      Alexa.getIntentName(handlerInput.requestEnvelope) === 'AMAZON.HelpIntent'
    );
  },
  handle(handlerInput) {
    const speakOutput =
      'You can say "add task" followed by a task name, "list my tasks", "complete task", "take a note", or "read my notes".';
    return handlerInput.responseBuilder
      .speak(speakOutput)
      .reprompt(speakOutput)
      .getResponse();
  }
};

const CancelAndStopIntentHandler = {
  canHandle(handlerInput) {
    return (
      Alexa.getRequestType(handlerInput.requestEnvelope) === 'IntentRequest' &&
      (Alexa.getIntentName(handlerInput.requestEnvelope) === 'AMAZON.CancelIntent' ||
        Alexa.getIntentName(handlerInput.requestEnvelope) === 'AMAZON.StopIntent')
    );
  },
  handle(handlerInput) {
    return handlerInput.responseBuilder
      .speak('Goodbye!')
      .withShouldEndSession(true)
      .getResponse();
  }
};

const FallbackIntentHandler = {
  canHandle(handlerInput) {
    return (
      Alexa.getRequestType(handlerInput.requestEnvelope) === 'IntentRequest' &&
      Alexa.getIntentName(handlerInput.requestEnvelope) === 'AMAZON.FallbackIntent'
    );
  },
  handle(handlerInput) {
    return handlerInput.responseBuilder
      .speak("Sorry, I didn't catch that. You can ask me to add or list tasks and notes.")
      .reprompt('What would you like to do?')
      .getResponse();
  }
};

const SessionEndedRequestHandler = {
  canHandle(handlerInput) {
    return Alexa.getRequestType(handlerInput.requestEnvelope) === 'SessionEndedRequest';
  },
  handle(handlerInput) {
    return handlerInput.responseBuilder.getResponse();
  }
};

const ErrorHandler = {
  canHandle() {
    return true;
  },
  handle(handlerInput, error) {
    console.error(`Alexa Error: ${error.message}`);
    return handlerInput.responseBuilder
      .speak('Sorry, I had trouble doing what you asked. Please try again.')
      .reprompt('Please try again.')
      .getResponse();
  }
};

const skill = Alexa.SkillBuilders.custom()
  .addRequestHandlers(
    LaunchRequestHandler,
    AddTaskIntentHandler,
    ListTasksIntentHandler,
    CompleteTaskIntentHandler,
    AddNoteIntentHandler,
    ListNotesIntentHandler,
    HelpIntentHandler,
    CancelAndStopIntentHandler,
    FallbackIntentHandler,
    SessionEndedRequestHandler
  )
  .addErrorHandlers(ErrorHandler)
  .create();

module.exports = { skill };
