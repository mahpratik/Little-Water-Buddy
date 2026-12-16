// Hidden page that plays the reminder sound.
// The background service worker cannot play audio itself, so it asks this page.
// The sound recipes live in sounds.js (loaded first by offscreen.html).

let audioContext = null;

async function playSound(sound) {
  if (sound === "none") return;

  if (!audioContext || audioContext.state === "closed") {
    audioContext = new AudioContext();
  }

  if (audioContext.state === "suspended") {
    await audioContext.resume();
  }

  playWaterBuddySound(audioContext, sound);
}

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.target !== "water-buddy-audio" || message.type !== "PLAY_SOUND") {
    return;
  }

  playSound(message.sound)
    .then(() => sendResponse({ ok: true }))
    .catch((error) => {
      console.error("Audio playback error:", error);
      sendResponse({ ok: false, error: error.message });
    });

  return true;
});
