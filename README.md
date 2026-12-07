# Alexa Productivity Hub

A custom **Alexa Skill** (Node.js + Express + Alexa Skills Kit SDK) paired with a **Companion Web Dashboard** for managing personal tasks, notes, and everyday life workflows.

---

## Everyday Life Problems & Alexa Solutions

| # | Life Problem | How Alexa + This App Solves It |
|---|---|---|
| 1 | **Forgetting tasks & errands** while hands are busy (cooking, driving, getting ready) | Say *"Alexa, tell productivity hub to add task buy groceries"* — captured instantly without picking up your phone. |
| 2 | **Scattered notes & ideas** that get lost across sticky notes and apps | Say *"Alexa, tell productivity hub to take a note..."* — all notes are saved in one place and visible on the web dashboard. |
| 3 | **Morning overwhelm** ("What do I need to do today?") | Say *"Alexa, open productivity hub"* or *"list my tasks"* to hear your pending tasks hands-free while making coffee. |
| 4 | **Lack of closure / tracking progress** | Say *"Alexa, tell productivity hub to complete task..."* to mark items done by voice, or check them off in the web UI. |
| 5 | **Procrastination & focus** | Pair voice task capture with Alexa's built-in timers (*"Alexa, set a 25-minute Pomodoro timer"*) to work through your list. |
| 6 | **Forgotten bills, meds, or routines** | Combine this skill's task list with Alexa Routines (e.g., every morning at 8 AM, Alexa reads your pending tasks). |

---

## Quick Start

```bash
npm install
npm start
```

Open `http://localhost:3000` in your browser to use the dashboard and the built-in **Alexa Voice Simulator**.

## Run Tests

```bash
npm test
```

## Connect to Amazon Alexa

1. Expose your local server with HTTPS (e.g., `ngrok http 3000`).
2. In the [Alexa Developer Console](https://developer.amazon.com/alexa/console/ask), create a new **Custom Skill**.
3. Import `skill-package/interactionModels/custom/en-US.json` into **Interaction Model** -> **JSON Editor**.
4. Under **Endpoint**, select **HTTPS** and enter `https://<your-ngrok-domain>/alexa`.
5. Build the model and test in the **Test** tab by saying: *"open productivity hub"*.
