// =========================================
// Little Water Buddy – shared theme helper
// =========================================
// Used by BOTH popup.js and reminder.js, so the popup and the
// reminder window always show the same theme.
// The colours and shapes of each theme live in themes.css.
//
// Each theme also has:
//   emoji – its own little emoji set
//           clock = interval, sun = active hours, bell = sound,
//           drop = next reminder, heart = buttons and messages
//   buddy – the droplet mascot colours:
//           [light colour, dark colour, outline, eyes and smile]

const WB_THEMES = [
  {
    id: "mintlight",
    name: "Mint Light",
    colors: ["#c9f3e3", "#1fb59a", "#ffffff"],
    emoji: { clock: "⏰", sun: "🌞", bell: "🔔", drop: "💧", heart: "💚" },
    buddy: ["#a9dcfb", "#5aaee6", "#4a9fd8", "#2f4f6b"],
  },
  {
    id: "mintdark",
    name: "Mint Dark",
    colors: ["#173a33", "#2ed1ae", "#0f201d"],
    emoji: { clock: "⏰", sun: "🌙", bell: "🔔", drop: "💧", heart: "💚" },
    buddy: ["#b4fff0", "#2ed1ae", "#1fa88a", "#0f3a33"],
  },
  {
    id: "clay",
    name: "Clay 3D",
    colors: ["#dcd3ff", "#7b68ff", "#f8f6ff"],
    emoji: { clock: "⏳", sun: "🌈", bell: "🎈", drop: "🫧", heart: "💜" },
    buddy: ["#e6dfff", "#9c8aff", "#7b68ff", "#3b3170"],
  },
  {
    id: "aurora",
    name: "Aurora Glass",
    colors: ["#0b1026", "#3ee6a8", "#38bdf8"],
    emoji: { clock: "⏰", sun: "✨", bell: "🎧", drop: "💫", heart: "🩵" },
    buddy: ["#d4fff1", "#4fd8c4", "#38bdf8", "#0b1026"],
  },
  {
    id: "doodle",
    name: "Doodle",
    colors: ["#fffdf6", "#7cc6ff", "#2b3a67"],
    emoji: { clock: "✏️", sun: "📅", bell: "🎵", drop: "📝", heart: "💙" },
    buddy: ["#dff2ff", "#7cc6ff", "#2b3a67", "#2b3a67"],
  },
  {
    id: "neu",
    name: "Soft Neumorphic",
    colors: ["#e6ecf5", "#4a90e2", "#c3cad6"],
    emoji: { clock: "🕰️", sun: "☁️", bell: "🔉", drop: "💧", heart: "🤍" },
    buddy: ["#dcebfd", "#7fb0ec", "#4a90e2", "#3d5170"],
  },
  {
    id: "sunset",
    name: "Peach Sunset",
    colors: ["#ffe2cf", "#ff7a8a", "#d9c6f5"],
    emoji: { clock: "🕰️", sun: "🌅", bell: "🎶", drop: "🍑", heart: "🧡" },
    buddy: ["#ffe0c8", "#ff9a8a", "#ef6f7f", "#5a3a52"],
  },
  {
    id: "matcha",
    name: "Matcha Café",
    colors: ["#f6efe4", "#7ea350", "#e6d9c4"],
    emoji: { clock: "🕰️", sun: "🌿", bell: "🍵", drop: "🍃", heart: "💚" },
    buddy: ["#e3f0c8", "#9cc36a", "#6f9445", "#3e3324"],
  },
  {
    id: "sakura",
    name: "Sakura",
    colors: ["#ffe3ec", "#f0729a", "#ffffff"],
    emoji: { clock: "⏰", sun: "🌸", bell: "🎐", drop: "🌷", heart: "🩷" },
    buddy: ["#ffe3ec", "#ff9ab8", "#f0729a", "#6b3a4b"],
  },
  {
    id: "mono",
    name: "Minimal Mono",
    colors: ["#ffffff", "#111111", "#2f6bff"],
    emoji: { clock: "⏱️", sun: "☀️", bell: "🔔", drop: "💧", heart: "🖤" },
    buddy: ["#f2f2f2", "#bdbdbd", "#111111", "#111111"],
  },
];

// The theme that is showing right now
let wbCurrentTheme = WB_THEMES[0];

// Turn any saved value into a valid theme id.
// Older versions saved "light" or "dark", so those still work.
function wbNormalizeTheme(value) {
  if (value === "dark") return "mintdark";
  if (value === "light") return "mintlight";

  const known = WB_THEMES.some((theme) => theme.id === value);
  return known ? value : "mintlight";
}

// Get one emoji of the current theme, e.g. wbEmoji("heart") -> "💜"
function wbEmoji(name) {
  return wbCurrentTheme.emoji[name];
}

// Make a <span> with a theme emoji inside.
// It has data-emoji, so it updates by itself when the theme changes.
function wbEmojiSpan(name) {
  const span = document.createElement("span");
  span.dataset.emoji = name;
  span.textContent = wbEmoji(name);
  return span;
}

// Build the droplet mascot picture in the theme's colours.
// It is the same drawing as buddy.svg, only the colours change.
function wbBuddyPicture(buddy) {
  const [light, dark, outline, face] = buddy;

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128">
<defs><linearGradient id="body" x1="0.2" y1="0" x2="0.8" y2="1">
<stop offset="0" stop-color="${light}"/><stop offset="1" stop-color="${dark}"/>
</linearGradient></defs>
<path d="M64 8 C50 32 26 54 26 80 C26 103 43 120 64 120 C85 120 102 103 102 80 C102 54 78 32 64 8Z" fill="url(#body)" stroke="${outline}" stroke-width="2"/>
<ellipse cx="45" cy="62" rx="6" ry="12" fill="#ffffff" opacity="0.7" transform="rotate(25 45 62)"/>
<circle cx="52" cy="46" r="3" fill="#ffffff" opacity="0.7"/>
<ellipse cx="50" cy="82" rx="5" ry="6.5" fill="${face}"/>
<ellipse cx="78" cy="82" rx="5" ry="6.5" fill="${face}"/>
<circle cx="51.8" cy="79.5" r="2" fill="#ffffff"/>
<circle cx="79.8" cy="79.5" r="2" fill="#ffffff"/>
<ellipse cx="40" cy="93" rx="6" ry="3.5" fill="#ff9fb8" opacity="0.6"/>
<ellipse cx="88" cy="93" rx="6" ry="3.5" fill="#ff9fb8" opacity="0.6"/>
<path d="M57 94 Q64 101 71 94" fill="none" stroke="${face}" stroke-width="3" stroke-linecap="round"/>
</svg>`;

  return "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg);
}

// Put the theme's class on <body>, e.g. class="theme-clay",
// and swap the emojis and the mascot colours.
function wbApplyTheme(value) {
  const id = wbNormalizeTheme(value);

  WB_THEMES.forEach((theme) => {
    document.body.classList.remove(`theme-${theme.id}`);
  });

  document.body.classList.add(`theme-${id}`);

  // Mint Dark uses the original dark colours in style.css / reminder.css
  document.body.classList.toggle("dark", id === "mintdark");

  wbCurrentTheme = WB_THEMES.find((theme) => theme.id === id);

  // Every <span data-emoji="..."> gets this theme's emoji
  document.querySelectorAll("[data-emoji]").forEach((element) => {
    element.textContent = wbEmoji(element.dataset.emoji);
  });

  // Mint Light keeps the original buddy.svg file
  const picture = id === "mintlight" ? "buddy.svg" : wbBuddyPicture(wbCurrentTheme.buddy);

  document.querySelectorAll("img.mascot").forEach((image) => {
    image.src = picture;
  });

  return id;
}
