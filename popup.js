const $ = (id) => document.getElementById(id);

const DEFAULTS = {
  interval: 30,
  startTime: "08:00",
  endTime: "22:00",
  sound: "chime",
  theme: "light",
  enabled: true,
};

let settings = { ...DEFAULTS };

// Alarm names. These must match the names in background.js.
const ALARM = "waterBuddyReminder";
const SNOOZE_ALARM = "waterBuddySnooze";

// Load saved settings
async function loadSettings() {
  const saved = await chrome.storage.local.get(DEFAULTS);

  settings = {
    ...DEFAULTS,
    ...saved,
  };

  // Older versions saved "light"/"dark"; turn that into a theme id
  settings.theme = wbNormalizeTheme(settings.theme);

  const presets = ["15", "30", "45", "60", "90", "120"];

  if (presets.includes(String(settings.interval))) {
    $("interval").value = String(settings.interval);
  } else {
    $("interval").value = "custom";
    $("customInterval").value = settings.interval;
  }

  $("customInterval").hidden = $("interval").value !== "custom";

  $("startTime").value = settings.startTime;
  $("endTime").value = settings.endTime;
  $("sound").value = settings.sound;

  applyTheme();
  updateHome();
  updateThemeButtons();
  await updateNextReminder();
}

// Apply the chosen theme (see themes.js)
function applyTheme() {
  wbApplyTheme(settings.theme);
}

// Create one button per theme in Settings, with three colour dots
function renderThemeChoices() {
  $("themeOptions").innerHTML = "";

  WB_THEMES.forEach((theme) => {
    const button = document.createElement("button");
    button.className = "theme-choice";
    button.dataset.theme = theme.id;

    const dots = document.createElement("span");
    dots.className = "theme-dots";

    theme.colors.forEach((color) => {
      const dot = document.createElement("i");
      dot.style.background = color;
      dots.append(dot);
    });

    const name = document.createElement("span");
    name.textContent = theme.name;

    button.append(dots, name);
    $("themeOptions").append(button);
  });
}

// Update theme selection
function updateThemeButtons() {
  document.querySelectorAll(".theme-choice").forEach((button) => {
    button.classList.toggle("active", button.dataset.theme === settings.theme);
  });
}

// Format time for display, e.g. "22:00" becomes "10 PM"
function formatTime(time) {
  const [hours, minutes] = time.split(":").map(Number);

  const suffix = hours >= 12 ? "PM" : "AM";
  const hour = hours % 12 || 12;

  // Leave out ":00" so it fits in the small tile (8 AM, 10:30 PM)
  if (minutes === 0) {
    return `${hour} ${suffix}`;
  }

  return `${hour}:${String(minutes).padStart(2, "0")} ${suffix}`;
}

// Update main popup information
function updateHome() {
  $("homeInterval").textContent = `${settings.interval} min`;

  $("homeHours").textContent =
    `${formatTime(settings.startTime)} – ${formatTime(settings.endTime)}`;

  const soundNames = {
    chime: "Cute chime",
    bell: "Gentle bell",
    bubble: "Water bubble",
    kalimba: "Kalimba",
    marimba: "Marimba",
    musicbox: "Music box",
    crystal: "Crystal chime",
    none: "Silent",
  };

  $("homeSound").textContent = soundNames[settings.sound] || "Cute chime";

  $("status").classList.toggle("paused", !settings.enabled);

  $("status").innerHTML = settings.enabled
    ? '<span class="status-dot"></span> Reminders are ON'
    : '<span class="status-dot"></span> Reminders are paused';

  $("toggleBtn").textContent = settings.enabled
    ? "Pause reminders"
    : "Resume reminders";
}

// Play sound preview (uses the shared recipe in sounds.js,
// so it sounds exactly like the real reminder)
async function playPreview(sound) {
  if (sound === "none") return;

  let audio;

  try {
    audio = new AudioContext();

    const duration = playWaterBuddySound(audio, sound);

    setTimeout(() => {
      audio.close();
    }, duration + 500);
  } catch (error) {
    console.error("Sound preview failed:", error);

    if (audio && audio.state !== "closed") {
      await audio.close();
    }
  }
}

// Is this moment inside the active hours? (same rule as background.js)
function isWithinActiveHours(date) {
  const [startHours, startMinutes] = settings.startTime.split(":").map(Number);
  const [endHours, endMinutes] = settings.endTime.split(":").map(Number);

  const start = new Date(date);
  start.setHours(startHours, startMinutes, 0, 0);

  const end = new Date(date);
  end.setHours(endHours, endMinutes, 0, 0);

  return date >= start && date < end;
}

// Describe a reminder time in friendly words,
// e.g. "at 10:45 AM (in 3 min)" or "tomorrow at 8 AM"
function describeTime(date) {
  const now = new Date();
  const minutesLeft = Math.round((date.getTime() - now.getTime()) / 60000);

  const hhmm = `${date.getHours()}:${String(date.getMinutes()).padStart(2, "0")}`;
  const time = formatTime(hhmm);

  const tomorrow = new Date(now);
  tomorrow.setDate(now.getDate() + 1);

  if (date.toDateString() === now.toDateString()) {
    if (minutesLeft <= 0) {
      return "any moment now";
    }

    if (minutesLeft < 60) {
      return `at ${time} (in ${minutesLeft} min)`;
    }

    return `at ${time}`;
  }

  if (date.toDateString() === tomorrow.toDateString()) {
    return `tomorrow at ${time}`;
  }

  return `on ${date.toLocaleDateString(undefined, { weekday: "long" })} at ${time}`;
}

// Show "Next reminder at ..." on the home screen.
// It reads the real alarms that background.js created.
async function updateNextReminder() {
  const box = $("nextReminder");

  if (!settings.enabled) {
    box.textContent = "😴 Reminders are paused. Press Resume when you're ready.";
    return;
  }

  const regular = await chrome.alarms.get(ALARM);
  const snooze = await chrome.alarms.get(SNOOZE_ALARM);

  const times = [];

  if (regular) {
    times.push(regular.scheduledTime);
  }

  // A snooze outside active hours is skipped by background.js, so ignore it here too
  if (snooze && isWithinActiveHours(new Date(snooze.scheduledTime))) {
    times.push(snooze.scheduledTime);
  }

  if (times.length === 0) {
    box.textContent =
      "⚠️ No reminder is scheduled. Open Settings and press Save to restart it.";
    return;
  }

  const next = new Date(Math.min(...times));

  // Build "💧 Next reminder <strong>at 10:45 AM</strong>" safely.
  // The 💧 is a theme emoji, so it changes with the theme.
  const strong = document.createElement("strong");
  strong.textContent = describeTime(next);
  box.replaceChildren(wbEmojiSpan("drop"), " Next reminder ", strong);
}

// Show a message under the Save button (red for errors, green for success)
function showMessage(text, isError) {
  $("saveMessage").textContent = text;
  $("saveMessage").classList.toggle("error", isError);
}

// Synchronize background reminder
async function syncBackground() {
  try {
    const response = await chrome.runtime.sendMessage({
      type: "SYNC_ALARM",
    });

    if (!response?.ok) {
      throw new Error("Background scheduling failed");
    }

    return true;
  } catch (error) {
    console.error("Reminder synchronization failed:", error);
    return false;
  }
}

// Open settings
$("settingsBtn").addEventListener("click", () => {
  $("homeScreen").hidden = true;
  $("settingsScreen").hidden = false;
});

// Return home
$("backBtn").addEventListener("click", () => {
  $("settingsScreen").hidden = true;
  $("homeScreen").hidden = false;
});

// Show custom interval input
$("interval").addEventListener("change", () => {
  $("customInterval").hidden = $("interval").value !== "custom";
});

// Preview selected sound when changed
$("sound").addEventListener("change", () => {
  playPreview($("sound").value);
});

// Preview sound button
$("previewSound").addEventListener("click", () => {
  playPreview($("sound").value);
});

// Theme selection: try a theme right away (press Save to keep it)
renderThemeChoices();

$("themeOptions").addEventListener("click", (event) => {
  const button = event.target.closest(".theme-choice");
  if (!button) return;

  settings.theme = button.dataset.theme;

  applyTheme();
  updateThemeButtons();
});

// Pause and resume reminders
$("toggleBtn").addEventListener("click", async () => {
  const previousState = settings.enabled;

  settings.enabled = !settings.enabled;

  await chrome.storage.local.set({
    enabled: settings.enabled,
  });

  const synced = await syncBackground();

  if (!synced) {
    settings.enabled = previousState;

    await chrome.storage.local.set({
      enabled: previousState,
    });

    return;
  }

  updateHome();
  await updateNextReminder();
});

// Save settings
$("saveBtn").addEventListener("click", async () => {
  const interval =
    $("interval").value === "custom"
      ? Number($("customInterval").value)
      : Number($("interval").value);

  const start = $("startTime").value;
  const end = $("endTime").value;

  // Validate interval
  if (!Number.isInteger(interval) || interval < 1 || interval > 1440) {
    showMessage("Please enter a valid interval (1–1440 minutes).", true);

    return;
  }

  // Validate active hours
  if (!start || !end || start >= end) {
    showMessage("End time must be later than start time.", true);

    return;
  }

  const previousSettings = { ...settings };

  settings.interval = interval;
  settings.startTime = start;
  settings.endTime = end;
  settings.sound = $("sound").value;

  try {
    await chrome.storage.local.set(settings);

    const synced = await syncBackground();

    if (!synced) {
      settings = previousSettings;

      await chrome.storage.local.set(previousSettings);

      await syncBackground();

      showMessage("Could not update reminders. Please try again.", true);

      return;
    }

    updateHome();
    await updateNextReminder();

    showMessage(`Settings saved successfully! ${wbEmoji("heart")}`, false);

    setTimeout(() => {
      showMessage("", false);
    }, 2500);
  } catch (error) {
    console.error("Settings save failed:", error);

    showMessage("Something went wrong. Please try again.", true);
  }
});

// Test reminder: open the reminder window and play the selected sound now.
// Note: Chrome closes this popup when the reminder window opens. That is normal.
$("testBtn").addEventListener("click", async () => {
  $("testBtn").disabled = true;
  $("testBtn").textContent = `Opening your reminder… ${wbEmoji("drop")}`;

  try {
    const response = await chrome.runtime.sendMessage({
      type: "TEST_REMINDER",
      sound: $("sound").value,
    });

    if (!response?.ok) {
      throw new Error("Background could not show the test reminder");
    }
  } catch (error) {
    console.error("Test reminder failed:", error);
    showMessage("Could not open the test reminder. Please try again.", true);
  } finally {
    $("testBtn").disabled = false;
    $("testBtn").replaceChildren(wbEmojiSpan("bell"), " Test reminder");
  }
});

// Initialize popup
loadSettings().catch((error) => {
  console.error("Could not load settings:", error);
});

// Keep the "Next reminder" line fresh while the popup is open
setInterval(() => {
  updateNextReminder().catch((error) => {
    console.error("Could not update next reminder:", error);
  });
}, 15000);
