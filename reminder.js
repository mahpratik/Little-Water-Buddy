const gotItBtn = document.getElementById("gotItBtn");
const snoozeBtn = document.getElementById("snoozeBtn");
const closeBtn = document.getElementById("closeBtn");

// Load saved appearance
async function loadTheme() {
  const settings = await chrome.storage.local.get({
    theme: "light",
  });

  wbApplyTheme(settings.theme);
}

// Update theme if changed while reminder is open
chrome.storage.onChanged.addListener((changes, area) => {
  if (area === "local" && changes.theme) {
    wbApplyTheme(changes.theme.newValue);
  }
});

// =========================================
// Random cute messages
// =========================================
// Each time the reminder opens, it picks one title, one message
// and one little tag from these lists. Add your own if you like!

const TITLES = [
  "Time for a water break!",
  "Sip sip hooray!",
  "Hydration station!",
  "Water o'clock!",
  "Psst… drink some water!",
  "Your buddy is thirsty too!",
  "Glug glug time!",
  "A little sip, please!",
];

const MESSAGES = [
  "Hey friend! Take a little break and enjoy a refreshing sip. 🥰",
  "Your body will say thank you. Just a few sips! 🌊",
  "Little sips add up to big smiles. 😊",
  "Pause for a moment, stretch, and drink some water. 🙆",
  "Water helps you think clearly. Grab your glass! 🧠",
  "You're doing great today. Keep it up with a sip! ✨",
  "Even plants need water to grow, and so do you! 🌱",
  "A happy you is a hydrated you. 💦",
  "Take a deep breath and a cool sip of water. 😌",
  "Feeling tired? A glass of water might help! ⚡",
  "Don't forget me! Your water is waiting for you. 🥤",
  "One sip now, and you're one step healthier! 🎉",
];

const TAGS = [
  "Stay hydrated, stay happy!",
  "You've got this!",
  "Drink up, buttercup!",
  "Sip, smile, repeat!",
  "Be water, my friend!",
  "Proud of you!",
  "Keep shining!",
  "Every drop counts!",
];

// Pick a random item, but never the same one as last time
function pickRandom(list, lastIndex) {
  if (list.length < 2) return 0;

  let index = lastIndex;

  while (index === lastIndex) {
    index = Math.floor(Math.random() * list.length);
  }

  return index;
}

async function showRandomMessage() {
  // Remember what we showed last time, so the next one is different.
  // chrome.storage.session is cleared when Chrome closes, which is fine here.
  const { lastMessage } = await chrome.storage.session.get({
    lastMessage: { title: -1, text: -1, tag: -1 },
  });

  const picked = {
    title: pickRandom(TITLES, lastMessage.title),
    text: pickRandom(MESSAGES, lastMessage.text),
    tag: pickRandom(TAGS, lastMessage.tag),
  };

  document.getElementById("reminderTitle").textContent = TITLES[picked.title];
  document.getElementById("reminderText").textContent = MESSAGES[picked.text];
  document.getElementById("reminderTag").textContent = TAGS[picked.tag];

  await chrome.storage.session.set({ lastMessage: picked });
}

// Dismiss reminder
gotItBtn.addEventListener("click", async () => {
  try {
    await chrome.runtime.sendMessage({
      type: "DISMISS_REMINDER",
    });
  } finally {
    window.close();
  }
});

// Remind again after five minutes
snoozeBtn.addEventListener("click", async () => {
  snoozeBtn.disabled = true;
  snoozeBtn.textContent = `See you in 5 min! ${wbEmoji("heart")}`;

  try {
    await chrome.runtime.sendMessage({
      type: "SNOOZE_REMINDER",
    });

    window.close();
  } catch (error) {
    console.error("Could not schedule snooze:", error);
    snoozeBtn.disabled = false;
    snoozeBtn.replaceChildren("Remind me later ", wbEmojiSpan("clock"));
  }
});

// Close button
closeBtn.addEventListener("click", () => {
  window.close();
});

loadTheme();
showRandomMessage().catch((error) => {
  // If something goes wrong, the default message stays. That is fine.
  console.error("Could not pick a random message:", error);
});
