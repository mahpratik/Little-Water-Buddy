const ALARM = "waterBuddyReminder";
const SNOOZE_ALARM = "waterBuddySnooze";

function getTimeToday(value, date = new Date()) {
  const [hours, minutes] = value.split(":").map(Number);

  const result = new Date(date);
  result.setHours(hours, minutes, 0, 0);

  return result;
}

async function getSettings() {
  return await chrome.storage.local.get({
    enabled: true,
    interval: 30,
    startTime: "08:00",
    endTime: "22:00",
    sound: "chime",
  });
}

function isWithinActiveHours(settings) {
  const now = new Date();
  const start = getTimeToday(settings.startTime);
  const end = getTimeToday(settings.endTime);

  return now >= start && now < end;
}

// Schedule regular reminders
async function scheduleReminder() {
  await chrome.alarms.clear(ALARM);

  const settings = await getSettings();

  if (!settings.enabled) return;

  const now = new Date();
  const start = getTimeToday(settings.startTime);
  const end = getTimeToday(settings.endTime);

  let nextReminder;

  if (now < start) {
    nextReminder = start;
  } else if (now >= end) {
    nextReminder = new Date(start);
    nextReminder.setDate(nextReminder.getDate() + 1);
  } else {
    nextReminder = new Date(now.getTime() + Number(settings.interval) * 60000);

    if (nextReminder >= end) {
      nextReminder = new Date(start);
      nextReminder.setDate(nextReminder.getDate() + 1);
    }
  }

  const delayMinutes = Math.max(
    0.5,
    (nextReminder.getTime() - now.getTime()) / 60000,
  );

  await chrome.alarms.create(ALARM, {
    delayInMinutes: delayMinutes,
  });

  console.log("Next water reminder:", nextReminder.toLocaleTimeString());
}

// ----- Reminder window -----

const REMINDER_URL = chrome.runtime.getURL("reminder.html");

// Remembers a "window is being opened right now" job, so two alarms
// firing at the same moment can never open two windows.
let reminderWindowJob = null;

// Find an existing Little Water Buddy reminder window.
// 1) Check the window id we saved when we opened it.
// 2) Otherwise ask Chrome which tabs are showing reminder.html.
async function findReminderWindowId() {
  const { reminderWindowId } = await chrome.storage.session.get(
    "reminderWindowId",
  );

  if (reminderWindowId) {
    try {
      await chrome.windows.get(reminderWindowId);
      return reminderWindowId;
    } catch {
      // That window no longer exists
      await chrome.storage.session.remove("reminderWindowId");
    }
  }

  // Firefox does not have runtime.getContexts, so there we only use
  // the saved window id above.
  if (!chrome.runtime.getContexts) return null;

  const contexts = await chrome.runtime.getContexts({
    contextTypes: ["TAB"],
    documentUrls: [REMINDER_URL],
  });

  return contexts.length > 0 ? contexts[0].windowId : null;
}

async function openOrFocusReminderWindow() {
  const existingId = await findReminderWindowId();

  if (existingId) {
    await chrome.windows.update(existingId, { focused: true });
    return;
  }

  const win = await chrome.windows.create({
    url: "reminder.html",
    type: "popup",
    width: 400,
    height: 560,
    focused: true,
  });

  await chrome.storage.session.set({ reminderWindowId: win.id });
}

// Open or focus the reminder window (only one at a time)
function showReminderWindow() {
  if (!reminderWindowJob) {
    reminderWindowJob = openOrFocusReminderWindow().finally(() => {
      reminderWindowJob = null;
    });
  }

  return reminderWindowJob;
}

// Forget the saved window id when the reminder window is closed
chrome.windows.onRemoved.addListener(async (windowId) => {
  const { reminderWindowId } = await chrome.storage.session.get(
    "reminderWindowId",
  );

  if (windowId === reminderWindowId) {
    await chrome.storage.session.remove("reminderWindowId");
  }
});

// ----- Sound -----

const OFFSCREEN_URL = chrome.runtime.getURL("offscreen.html");

// Same idea as above: never try to create two offscreen pages at once
let offscreenJob = null;

async function ensureOffscreenDocument() {
  const contexts = await chrome.runtime.getContexts({
    contextTypes: ["OFFSCREEN_DOCUMENT"],
    documentUrls: [OFFSCREEN_URL],
  });

  if (contexts.length > 0) return;

  if (!offscreenJob) {
    offscreenJob = chrome.offscreen
      .createDocument({
        url: "offscreen.html",
        reasons: ["AUDIO_PLAYBACK"],
        justification: "Play the selected Little Water Buddy reminder sound.",
      })
      .finally(() => {
        offscreenJob = null;
      });
  }

  await offscreenJob;
}

// Firefox: the background page can play sound by itself
// (Chrome, Edge, Brave and Opera use the offscreen page instead).
let backgroundAudioContext = null;

async function playSoundInBackground(sound) {
  if (!backgroundAudioContext) {
    backgroundAudioContext = new AudioContext();
  }

  if (backgroundAudioContext.state === "suspended") {
    await backgroundAudioContext.resume();
  }

  playWaterBuddySound(backgroundAudioContext, sound);
}

// Play selected sound
async function playNotificationSound(sound) {
  if (sound === "none") return;

  // No offscreen feature means we are in Firefox
  if (!chrome.offscreen) {
    try {
      await playSoundInBackground(sound);
    } catch (error) {
      console.error("Could not play reminder sound:", error);
    }

    return;
  }

  try {
    await ensureOffscreenDocument();

    const response = await chrome.runtime.sendMessage({
      target: "water-buddy-audio",
      type: "PLAY_SOUND",
      sound,
    });

    if (!response?.ok) {
      console.error("Sound playback failed:", response?.error);
    }
  } catch (error) {
    console.error("Could not play reminder sound:", error);
  }
}

// Show reminder and play sound
async function triggerReminder() {
  const settings = await getSettings();

  if (!settings.enabled) return;

  if (!isWithinActiveHours(settings)) return;

  await showReminderWindow();

  await playNotificationSound(settings.sound);
}

// Regular reminder alarm
chrome.alarms.onAlarm.addListener(async (alarm) => {
  try {
    if (alarm.name === ALARM) {
      await triggerReminder();
      await scheduleReminder();
    }

    if (alarm.name === SNOOZE_ALARM) {
      await triggerReminder();
    }
  } catch (error) {
    console.error("Reminder error:", error);
  }
});

// Installation and updates
chrome.runtime.onInstalled.addListener(async () => {
  const defaults = {
    interval: 30,
    startTime: "08:00",
    endTime: "22:00",
    sound: "chime",
    theme: "light",
    enabled: true,
  };

  const saved = await chrome.storage.local.get(null);

  await chrome.storage.local.set({
    ...defaults,
    ...saved,
  });

  await scheduleReminder();
});

// Browser startup
chrome.runtime.onStartup.addListener(() => {
  scheduleReminder();
});

// Safety check: every time Chrome wakes up this background script,
// make sure the reminder timer still exists. Chrome can lose alarms
// (for example after a restart, or after turning the extension off and on).
async function ensureReminderScheduled() {
  const settings = await getSettings();

  if (!settings.enabled) return;

  const alarm = await chrome.alarms.get(ALARM);

  if (!alarm) {
    console.log("Reminder timer was missing, creating a new one.");
    await scheduleReminder();
  }
}

ensureReminderScheduled().catch((error) => {
  console.error("Could not check reminder timer:", error);
});

// Messages from popup and reminder window
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.type === "SYNC_ALARM") {
    scheduleReminder()
      .then(() => sendResponse({ ok: true }))
      .catch((error) => {
        console.error(error);
        sendResponse({ ok: false });
      });

    return true;
  }

  // "Test reminder" button in Settings: show the window and play the
  // chosen sound right now. This does NOT change the regular schedule.
  if (message.type === "TEST_REMINDER") {
    const allowedSounds = [
      "chime",
      "bell",
      "bubble",
      "kalimba",
      "marimba",
      "musicbox",
      "crystal",
      "none",
    ];
    const sound = allowedSounds.includes(message.sound)
      ? message.sound
      : "chime";

    (async () => {
      await showReminderWindow();
      await playNotificationSound(sound);
    })()
      .then(() => sendResponse({ ok: true }))
      .catch((error) => {
        console.error("Test reminder failed:", error);
        sendResponse({ ok: false });
      });

    return true;
  }

  if (message.type === "SNOOZE_REMINDER") {
    chrome.alarms.create(SNOOZE_ALARM, {
      delayInMinutes: 5,
    });

    sendResponse({ ok: true });
    return;
  }

  if (message.type === "DISMISS_REMINDER") {
    sendResponse({ ok: true });
    return;
  }
});
