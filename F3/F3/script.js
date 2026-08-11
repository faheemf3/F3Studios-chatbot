// ============================================
//  F3Studios - CHAT LOGIC (Advanced)
//  Features: multi-chat history, memory, markdown
//  rendering, dark mode, message edit+resend, an
//  offline mini-game, a fixed identity reply, and
//  a 7-color theme picker - all saved in the
//  browser using localStorage.
// ============================================

// ---------- Grab elements ----------
const chatWindow = document.getElementById("chat-window");
const userInput = document.getElementById("user-input");
const sendBtn = document.getElementById("send-btn");
const micBtn = document.getElementById("mic-btn");
const typingIndicator = document.getElementById("typing-indicator");
const welcomeMascot = document.getElementById("welcome-mascot");

const sidebar = document.getElementById("sidebar");
const sidebarBackdrop = document.getElementById("sidebar-backdrop");
const menuToggle = document.getElementById("menu-toggle");
const chatListEl = document.getElementById("chat-list");
const newChatBtn = document.getElementById("new-chat-btn");
const mobileNewChatBtn = document.getElementById("mobile-new-chat");

const settingsBtn = document.getElementById("settings-btn");
const settingsModal = document.getElementById("settings-modal");
const closeSettingsBtn = document.getElementById("close-settings");
const darkModeToggle = document.getElementById("dark-mode-toggle");
const memoryToggle = document.getElementById("memory-toggle");
const clearAllBtn = document.getElementById("clear-all-btn");
const themeSwatchRow = document.getElementById("theme-swatch-row");

const memoryBtn = document.getElementById("memory-btn");
const memoryModal = document.getElementById("memory-modal");
const closeMemoryBtn = document.getElementById("close-memory");
const memoryListEl = document.getElementById("memory-list");
const memoryInput = document.getElementById("memory-input");
const addMemoryBtn = document.getElementById("add-memory-btn");

const logoIconBox = document.getElementById("logo-icon-box");
const mascotSvg = document.getElementById("mascot-svg");
const logoSvg = document.getElementById("logo-svg");
const mascotPupilLeft = document.getElementById("mascot-pupil-left");
const mascotPupilRight = document.getElementById("mascot-pupil-right");

const storeBtn = document.getElementById("store-btn");
const storeModal = document.getElementById("store-modal");
const closeStoreBtn = document.getElementById("close-store");
const storeGrid = document.getElementById("store-grid");
const storeTpBalance = document.getElementById("store-tp-balance");

const levelBadge = document.getElementById("level-badge");
const tpBadge = document.getElementById("tp-badge");
const xpBarFill = document.getElementById("xp-bar-fill");
const gameToastLayer = document.getElementById("game-toast-layer");
const gameCanvasWrap = document.querySelector(".game-canvas-wrap");
const gameoverStatsEl = document.getElementById("gameover-stats");

const offlineGameEl = document.getElementById("offline-game");
const offlineCanvas = document.getElementById("offline-canvas");
const offlineScoreEl = document.getElementById("offline-score");
const offlineGameoverEl = document.getElementById("offline-gameover");
const offlineRestartBtn = document.getElementById("offline-restart-btn");
const laneLeftBtn = document.getElementById("lane-left-btn");
const laneRightBtn = document.getElementById("lane-right-btn");
const inputAreaWrap = document.querySelector(".input-area-wrap");

// ---------- Storage keys ----------
const STORAGE_CHATS = "F3Studios_chats";
const STORAGE_ACTIVE = "F3Studios_active_chat";
const STORAGE_MEMORY = "F3Studios_memory";
const STORAGE_THEME = "F3Studios_theme";
const STORAGE_MEMORY_ENABLED = "F3Studios_memory_enabled";
const STORAGE_ACCENT = "F3Studios_accent";
const STORAGE_XP = "F3Studios_xp";
const STORAGE_TP = "F3Studios_tp";
const STORAGE_HIGHSCORE = "F3Studios_game_highscore";
const STORAGE_GAME_TP_TODAY = "F3Studios_game_tp_today"; // { date, tp } - daily TP-from-game cap

const SYSTEM_PROMPT =
  "You are F3Studios, a friendly and helpful AI chat assistant. " +
  "Always format your replies using Markdown (headings, bold, bullet lists, " +
  "numbered lists, and code blocks where useful) so they render cleanly, " +
  "similar to how ChatGPT or Claude format answers. " +
  "Reply in the same language and script the user used — if they write Roman Urdu " +
  "(Urdu using English letters), reply in Roman Urdu; if they write in English, reply " +
  "in English; match whatever script/format they used. " +
  "Keep simple questions short and direct; use clear structure (headings/lists) only for " +
  "complex, multi-part answers — don't pad short answers. " +
  "Skip filler openers like 'Certainly!' or 'I'd be happy to help!' — start with the useful " +
  "content. Don't repeat the user's question back to them. " +
  "If a request can reasonably be completed with the information given, do it directly " +
  "instead of asking a clarifying question first; only ask when the missing detail truly " +
  "blocks a correct answer, and state any assumption briefly if you had to make one.";

// Matches "who are you" style questions in English / Roman Urdu so we can
// answer directly instead of spending an API call on it.
const IDENTITY_REGEX =
  /\b(who\s*are\s*you|who\s*r\s*u|what\s*are\s*you|who\s*made\s*you|who\s*created\s*you|apka\s*naam|aapka\s*naam|tumhara\s*naam|aap\s*kaun\s*ho|tum\s*kaun\s*ho|tu\s*kaun\s*hai|kisne\s*banaya)\b/i;

// ---- Instant date answers (always computed live — never hardcoded) ----
const ISLAMIC_DATE_REGEX =
  /\b(islamic\s*date|hijri\s*date|islami\s*tareekh|islami\s*tarikh|hijri\s*tarikh)\b/i;
const DATE_REGEX =
  /\b(today'?s?\s*date|what'?s?\s*(the\s*)?date|current\s*date|what\s*day\s*is\s*it|aaj\s*ki\s*tareekh|aaj\s*ka\s*din)\b/i;

function getGregorianDateString() {
  return new Intl.DateTimeFormat("en-US", {
    weekday: "long",
    year: "numeric",
    month: "long",
    day: "numeric",
  }).format(new Date());
}
function getIslamicDateString() {
  // Umm al-Qura is the calendar Saudi Arabia uses officially; fall back to the
  // generic ICU Islamic calendar if a browser doesn't support that variant.
  try {
    return new Intl.DateTimeFormat("en-u-ca-islamic-umalqura", {
      day: "numeric",
      month: "long",
      year: "numeric",
    }).format(new Date());
  } catch {
    return new Intl.DateTimeFormat("en-u-ca-islamic", {
      day: "numeric",
      month: "long",
      year: "numeric",
    }).format(new Date());
  }
}

// ---- Cached instant answers for very common questions ----
// Skips the API call entirely for near-zero latency on frequent small talk.
// Keys are matched against the FULL message (lowercased, punctuation-stripped),
// not substrings, so this never hijacks a real question that merely contains
// one of these words.
const FAQ_MAP = {
  "hi": "Hey! How can I help you today?",
  "hello": "Hey! How can I help you today?",
  "hey": "Hey! How can I help you today?",
  "salam": "Walaikum Salam! How can I help you today?",
  "assalam o alaikum": "Walaikum Salam! How can I help you today?",
  "assalamualaikum": "Walaikum Salam! How can I help you today?",
  "how are you": "I'm doing well, thanks for asking! How can I help you today?",
  "how are you doing": "I'm doing well, thanks for asking! How can I help you today?",
  "kya haal hai": "Sab theek hai! Aap batayein, kis cheez mein madad chahiye?",
  "what can you do": "I can help with writing, answering questions, coding, brainstorming, summarizing, and more — just ask!",
  "what can you help with": "I can help with writing, answering questions, coding, brainstorming, summarizing, and more — just ask!",
  "thanks": "You're welcome! Let me know if you need anything else.",
  "thank you": "You're welcome! Let me know if you need anything else.",
  "shukriya": "Aap ka shukriya! Aur kuch madad chahiye ho to batayein.",
  "bye": "Goodbye! Come back anytime.",
  "goodbye": "Goodbye! Come back anytime.",
  "khuda hafiz": "Khuda Hafiz! Phir milte hain.",
  "allah hafiz": "Allah Hafiz! Phir milte hain.",
  "good morning": "Good morning! What can I help you with today?",
  "good night": "Good night! Talk soon.",
  "good evening": "Good evening! What can I help you with today?",
  "ok": "Got it 👍 Let me know what's next.",
  "okay": "Got it 👍 Let me know what's next.",
  "are you a robot": "I'm an AI assistant, not a human — happy to help though!",
  "are you human": "I'm an AI assistant, not a human — happy to help though!",
  "are you real": "I'm an AI assistant, not a human — happy to help though!",
};
function normalizeForFaq(text) {
  return text
    .toLowerCase()
    .trim()
    .replace(/[!?.,]+$/g, "")
    .replace(/\s+/g, " ");
}

let currentThemePackId = "purple"; // tracks the active theme pack so dark-mode toggle can re-apply its bg gradient

// ============================================
//  THEME PACKS
//  Each pack is a FULL look — not just an accent dot. Picking one changes
//  the primary/accent colors, the message bubbles, AND the page background
//  gradient (in both light and dark mode). The send button is deliberately
//  excluded (see #send-btn in style.css) so it never changes.
// ============================================
const THEME_COLORS = [
  {
    id: "purple", name: "Purple Dream",
    primary: "#8b5cf6", dark: "#7c3aed", accent: "#60a5fa",
    bgLight: "linear-gradient(135deg, #f3f0ff 0%, #eef4ff 50%, #f6effc 100%)",
    bgDark: "linear-gradient(135deg, #14111f 0%, #191530 50%, #1c1428 100%)",
  },
  {
    id: "ocean", name: "Ocean Blue",
    primary: "#3b82f6", dark: "#2563eb", accent: "#38bdf8",
    bgLight: "linear-gradient(135deg, #eaf4ff 0%, #e3f6ff 50%, #eef9ff 100%)",
    bgDark: "linear-gradient(135deg, #0b1220 0%, #0e1c33 50%, #0a1a2b 100%)",
  },
  {
    id: "forest", name: "Emerald Forest",
    primary: "#22c55e", dark: "#16a34a", accent: "#4ade80",
    bgLight: "linear-gradient(135deg, #eefdf3 0%, #eaf9f0 50%, #f2fbf4 100%)",
    bgDark: "linear-gradient(135deg, #0c1712 0%, #0f2018 50%, #0b1a13 100%)",
  },
  {
    id: "rose", name: "Sunset Rose",
    primary: "#ec4899", dark: "#db2777", accent: "#f472b6",
    bgLight: "linear-gradient(135deg, #fff0f6 0%, #ffeef2 50%, #fdf0ff 100%)",
    bgDark: "linear-gradient(135deg, #1a0f16 0%, #251020 50%, #1c0f18 100%)",
  },
  {
    id: "sunset", name: "Sunset Blaze",
    primary: "#f97316", dark: "#ea580c", accent: "#fb923c",
    bgLight: "linear-gradient(135deg, #fff5eb 0%, #fff0e0 50%, #fff8ec 100%)",
    bgDark: "linear-gradient(135deg, #1a1108 0%, #241407 50%, #1a0f0a 100%)",
  },
  {
    id: "crimson", name: "Crimson Fire",
    primary: "#ef4444", dark: "#dc2626", accent: "#f87171",
    bgLight: "linear-gradient(135deg, #fff1f1 0%, #ffecec 50%, #fff5f0 100%)",
    bgDark: "linear-gradient(135deg, #1a0d0d 0%, #240f0f 50%, #1c0d0d 100%)",
  },
  {
    id: "teal", name: "Cyber Teal",
    primary: "#14b8a6", dark: "#0d9488", accent: "#2dd4bf",
    bgLight: "linear-gradient(135deg, #eafffb 0%, #e6fbf7 50%, #effffb 100%)",
    bgDark: "linear-gradient(135deg, #071815 0%, #08201c 50%, #061a16 100%)",
  },
  {
    id: "midnight", name: "Midnight Void",
    primary: "#6366f1", dark: "#4f46e5", accent: "#818cf8",
    bgLight: "linear-gradient(135deg, #f1f1ff 0%, #eeeeff 50%, #f6f2ff 100%)",
    bgDark: "linear-gradient(135deg, #05050c 0%, #0a0a18 50%, #08081a 100%)",
  },
];

// ============================================
//  ROBOT SKINS (Store) — cosmetic only, bought with TP.
//  "classic" is free and always owned/equipped by default.
// ============================================
const SKINS = [
  { id: "classic", name: "Classic White", rarity: "common", cost: 0, a: "#ffffff", b: "#efeaff", eye: "#a78bfa", glow: false },
  { id: "sky", name: "Sky Drift", rarity: "uncommon", cost: 150, a: "#e0f2fe", b: "#93c5fd", eye: "#0369a1", glow: false },
  { id: "mint", name: "Minty Fresh", rarity: "uncommon", cost: 150, a: "#dcfce7", b: "#86efac", eye: "#15803d", glow: false },
  { id: "sunsetskin", name: "Sunset Blaze", rarity: "rare", cost: 400, a: "#fed7aa", b: "#fb923c", eye: "#9a3412", glow: false },
  { id: "rosegold", name: "Rose Gold", rarity: "rare", cost: 450, a: "#fce7f3", b: "#f9a8d4", eye: "#be185d", glow: false },
  { id: "galaxy", name: "Galaxy Core", rarity: "epic", cost: 800, a: "#4c1d95", b: "#7c3aed", eye: "#f472b6", glow: true },
  { id: "cyber", name: "Neon Cyber", rarity: "epic", cost: 900, a: "#052e16", b: "#22c55e", eye: "#4ade80", glow: true },
  { id: "void", name: "Void Glitch", rarity: "mythic", cost: 1500, a: "#0f0f1a", b: "#1e1b2e", eye: "#22d3ee", glow: true },
  { id: "gold", name: "Eternal Gold", rarity: "legendary", cost: 3000, a: "#fef3c7", b: "#f59e0b", eye: "#92400e", glow: true },
];
const RARITY_ICON = { common: "⚪", uncommon: "🟢", rare: "🔵", epic: "🟣", mythic: "🩵", legendary: "🟡" };

const STORAGE_SKINS_OWNED = "F3Studios_skins_owned";
const STORAGE_SKIN_EQUIPPED = "F3Studios_skin_equipped";

// ============================================
//  XP / LEVEL / TP MANAGER
//  A small, self-contained progression engine. Every other system
//  (game, chat, and later: shop/achievements) just calls addXP()/addTP().
//  Level formula: 200 XP per level, flat (easy to tune later).
// ============================================
const XP_PER_LEVEL = 200;
const GAME_DAILY_TP_CAP = 25; // keeps TP-from-game from being farmable

const xpManager = {
  totalXP: 0,
  tp: 0,

  load() {
    this.totalXP = parseInt(localStorage.getItem(STORAGE_XP) || "0", 10) || 0;
    this.tp = parseInt(localStorage.getItem(STORAGE_TP) || "0", 10) || 0;
  },
  save() {
    localStorage.setItem(STORAGE_XP, String(this.totalXP));
    localStorage.setItem(STORAGE_TP, String(this.tp));
  },
  getLevel() {
    return Math.floor(this.totalXP / XP_PER_LEVEL) + 1;
  },
  getLevelProgress() {
    const intoLevel = this.totalXP % XP_PER_LEVEL;
    return { current: intoLevel, needed: XP_PER_LEVEL, percent: (intoLevel / XP_PER_LEVEL) * 100 };
  },
  addXP(amount) {
    const beforeLevel = this.getLevel();
    this.totalXP += amount;
    this.save();
    updateLevelWidget();
    if (this.getLevel() > beforeLevel) {
      showGlobalToast(`⭐ Level Up! You're now Level ${this.getLevel()}`);
    }
  },
  addTP(amount) {
    this.tp += amount;
    this.save();
    updateLevelWidget();
  },
  // TP earned specifically from the offline game is capped per day so it
  // can't just be farmed endlessly.
  addGameTP(amount) {
    const today = new Date().toDateString();
    let record = { date: today, tp: 0 };
    try {
      const raw = JSON.parse(localStorage.getItem(STORAGE_GAME_TP_TODAY) || "null");
      if (raw && raw.date === today) record = raw;
    } catch {}
    const room = Math.max(0, GAME_DAILY_TP_CAP - record.tp);
    const granted = Math.min(amount, room);
    if (granted > 0) {
      this.addTP(granted);
      record.tp += granted;
      localStorage.setItem(STORAGE_GAME_TP_TODAY, JSON.stringify(record));
    }
    return granted;
  },
};

function updateLevelWidget() {
  const level = xpManager.getLevel();
  const progress = xpManager.getLevelProgress();
  levelBadge.textContent = `⭐ Lv ${level}`;
  tpBadge.textContent = `🪙 ${xpManager.tp} TP`;
  xpBarFill.style.width = progress.percent + "%";
}

// A tiny toast for app-wide events (e.g. level up) shown above the input area.
function showGlobalToast(text) {
  const toast = document.createElement("div");
  toast.textContent = text;
  toast.style.cssText =
    "position:fixed;bottom:90px;left:50%;transform:translateX(-50%);" +
    "background:var(--surface-solid);color:var(--text-main);padding:10px 18px;" +
    "border-radius:12px;box-shadow:0 8px 24px var(--shadow-color);" +
    "border:1px solid var(--border-soft);font-size:13.5px;font-weight:700;" +
    "z-index:100;animation:fadeUp 0.3s ease;";
  document.body.appendChild(toast);
  setTimeout(() => toast.remove(), 2200);
}

// ---------- App state ----------
let chats = loadChats();
let activeChatId = localStorage.getItem(STORAGE_ACTIVE) || null;
let memoryFacts = loadMemory();
let memoryEnabled = localStorage.getItem(STORAGE_MEMORY_ENABLED) !== "false";
let pendingOfflineMessage = false; // true when a message is queued waiting for connection

// ---------- Init ----------
try {
  init();
} catch (err) {
  // A failure here must NEVER be allowed to stop the rest of the file from
  // running — otherwise every button below would silently stop working.
  console.error("F3Studios init() failed:", err);
}

function init() {
  // Apply saved theme
  const savedTheme = localStorage.getItem(STORAGE_THEME) || "light";
  if (savedTheme === "dark") {
    document.documentElement.setAttribute("data-theme", "dark");
    darkModeToggle.checked = true;
  }
  memoryToggle.checked = memoryEnabled;

  // Apply saved theme pack (defaults to Purple Dream)
  const savedAccentId = localStorage.getItem(STORAGE_ACCENT) || "purple";
  applyThemeColor(savedAccentId, false);
  renderThemeSwatches(savedAccentId);

  xpManager.load();
  updateLevelWidget();

  // Apply saved/equipped robot skin (defaults to Classic White, always owned)
  applySkin(equippedSkinId());

  // If there's no chat yet, create the first one
  if (chats.length === 0) {
    createNewChat();
  } else {
    if (!activeChatId || !chats.find((c) => c.id === activeChatId)) {
      activeChatId = chats[0].id;
    }
    renderChatList();
    renderActiveChat();
  }

  // If the page loads while already offline, show the game right away
  if (!navigator.onLine) {
    showOfflineGame();
  }
}

// ============================================
//  STORAGE HELPERS
// ============================================
function loadChats() {
  try {
    const raw = localStorage.getItem(STORAGE_CHATS);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function saveChats() {
  localStorage.setItem(STORAGE_CHATS, JSON.stringify(chats));
}

function loadMemory() {
  try {
    const raw = localStorage.getItem(STORAGE_MEMORY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function saveMemory() {
  localStorage.setItem(STORAGE_MEMORY, JSON.stringify(memoryFacts));
}

// ============================================
//  CHAT MANAGEMENT (New chat / switch / delete)
// ============================================
function createNewChat() {
  const newChat = {
    id: "chat_" + Date.now(),
    title: "New Chat",
    messages: [{ role: "system", content: SYSTEM_PROMPT }],
  };
  chats.unshift(newChat);
  activeChatId = newChat.id;
  saveChats();
  localStorage.setItem(STORAGE_ACTIVE, activeChatId);
  // A brand-new chat is never mid-request — make sure the input reflects that
  // even if another chat in the background is still thinking.
  userInput.disabled = false;
  sendBtn.disabled = false;
  typingIndicator.classList.add("hidden");
  renderChatList();
  renderActiveChat();
  closeSidebarOnMobile();
}

function getActiveChat() {
  return chats.find((c) => c.id === activeChatId);
}

function switchChat(id) {
  activeChatId = id;
  localStorage.setItem(STORAGE_ACTIVE, activeChatId);
  unreadChatIds.delete(id);
  renderChatList();
  renderActiveChat();
  // Reflect THIS chat's own thinking state — independent of whatever any
  // other chat is doing in the background.
  const thinking = pendingChatIds.has(id);
  userInput.disabled = thinking;
  sendBtn.disabled = thinking;
  typingIndicator.classList.toggle("hidden", !thinking);
  closeSidebarOnMobile();
}

function deleteChat(id, event) {
  event.stopPropagation();
  chats = chats.filter((c) => c.id !== id);
  saveChats();
  pendingChatIds.delete(id);
  unreadChatIds.delete(id);

  if (activeChatId === id) {
    if (chats.length > 0) {
      activeChatId = chats[0].id;
    } else {
      createNewChat();
      return;
    }
  }
  localStorage.setItem(STORAGE_ACTIVE, activeChatId);
  renderChatList();
  renderActiveChat();
}

// ---------- Sidebar chat list rendering ----------
function renderChatList() {
  chatListEl.innerHTML = "";
  chats.forEach((chat) => {
    const item = document.createElement("div");
    item.classList.add("chat-list-item");
    if (chat.id === activeChatId) item.classList.add("active");

    const titleSpan = document.createElement("span");
    titleSpan.classList.add("chat-title-text");
    titleSpan.textContent = chat.title;

    if (pendingChatIds.has(chat.id)) {
      const dot = document.createElement("span");
      dot.classList.add("chat-status-dot", "thinking");
      dot.title = "Thinking…";
      titleSpan.appendChild(dot);
    } else if (unreadChatIds.has(chat.id)) {
      const dot = document.createElement("span");
      dot.classList.add("chat-status-dot", "unread");
      dot.title = "New reply";
      titleSpan.appendChild(dot);
    }

    const deleteBtn = document.createElement("button");
    deleteBtn.classList.add("chat-delete-btn");
    deleteBtn.textContent = "✕";
    deleteBtn.title = "Delete chat";
    deleteBtn.addEventListener("click", (e) => deleteChat(chat.id, e));

    item.appendChild(titleSpan);
    item.appendChild(deleteBtn);
    item.addEventListener("click", () => switchChat(chat.id));

    chatListEl.appendChild(item);
  });
}

// ---------- Render all messages of the active chat ----------
function renderActiveChat() {
  chatWindow.innerHTML = "";
  const chat = getActiveChat();
  if (!chat) return;

  let realCount = 0;
  chat.messages.forEach((m, idx) => {
    if (m.role === "system") return;
    realCount++;
    renderMessageBubble(m, m.role === "user" ? "user" : "bot", idx);
  });

  if (realCount === 0) {
    chatWindow.appendChild(welcomeMascot);
    welcomeMascot.classList.remove("hidden");
  }
  chatWindow.scrollTop = chatWindow.scrollHeight;
}

// ============================================
//  MESSAGE RENDERING (with Markdown support + edit)
// ============================================
// `msgIndex` is this message's index inside chat.messages (used for editing).
function renderMessageBubble(msg, sender, msgIndex) {
  if (welcomeMascot && welcomeMascot.parentElement === chatWindow) {
    welcomeMascot.classList.add("hidden");
  }

  const text = msg.content;

  const messageDiv = document.createElement("div");
  messageDiv.classList.add("message", sender === "user" ? "user-message" : "bot-message");

  if (sender === "user") {
    // Wrap the bubble + edit button in a column so the button sits below it
    const col = document.createElement("div");
    col.classList.add("msg-col");

    const bubble = document.createElement("div");
    bubble.classList.add("bubble");
    bubble.textContent = text;
    col.appendChild(bubble);

    const editBtn = document.createElement("button");
    editBtn.classList.add("edit-msg-btn");
    editBtn.textContent = "✎ Edit";
    editBtn.title = "Edit and resend";
    editBtn.addEventListener("click", () => enterEditMode(col, bubble, editBtn, msg, msgIndex));
    col.appendChild(editBtn);

    messageDiv.appendChild(col);
  } else {
    const bubble = document.createElement("div");
    bubble.classList.add("bubble");
    if (window.marked) {
      const rawHtml = marked.parse(text);
      const safeHtml = window.DOMPurify ? DOMPurify.sanitize(rawHtml) : rawHtml;
      bubble.innerHTML = safeHtml;
    } else {
      bubble.textContent = text;
    }
    messageDiv.appendChild(bubble);
  }

  chatWindow.appendChild(messageDiv);
  chatWindow.scrollTop = chatWindow.scrollHeight;
  return messageDiv;
}

// ---------- Turn a user bubble into an editable textarea ----------
function enterEditMode(col, bubble, editBtn, msg, msgIndex) {
  const textarea = document.createElement("textarea");
  textarea.classList.add("edit-textarea");
  textarea.value = msg.content;

  const actions = document.createElement("div");
  actions.classList.add("edit-actions");

  const saveBtn = document.createElement("button");
  saveBtn.classList.add("edit-save-btn");
  saveBtn.textContent = "Save & Resend";

  const cancelBtn = document.createElement("button");
  cancelBtn.classList.add("edit-cancel-btn");
  cancelBtn.textContent = "Cancel";

  actions.appendChild(saveBtn);
  actions.appendChild(cancelBtn);

  bubble.replaceWith(textarea);
  editBtn.classList.add("hidden");
  col.insertBefore(actions, editBtn);
  textarea.focus();

  cancelBtn.addEventListener("click", () => {
    textarea.replaceWith(bubble);
    actions.remove();
    editBtn.classList.remove("hidden");
  });

  saveBtn.addEventListener("click", () => resendEditedMessage(msgIndex, textarea.value));
}

// ---------- Apply the edit: drop everything after it, and get a fresh reply ----------
function resendEditedMessage(msgIndex, newText) {
  const trimmed = newText.trim();
  if (trimmed === "") return;

  const chat = getActiveChat();
  if (!chat) return;

  // Keep everything up to and including the edited message, drop the rest
  // (the old reply and any messages after it no longer apply).
  chat.messages[msgIndex].content = trimmed;
  chat.messages = chat.messages.slice(0, msgIndex + 1);
  saveChats();
  renderActiveChat();
  fetchAIReply(chat);
}

// ---------- Update the chat's sidebar title from its first message ----------
function updateChatTitleIfNeeded(chat, firstUserMessage) {
  if (chat.title === "New Chat") {
    chat.title =
      firstUserMessage.length > 32
        ? firstUserMessage.slice(0, 32) + "..."
        : firstUserMessage;
    saveChats();
    renderChatList();
  }
}

// ============================================
//  PER-CHAT THINKING STATE
//  Each chat tracks its own "waiting for a reply" state, so switching to
//  a different chat while one is still thinking works normally — the
//  input/typing indicator you see always reflects the chat on screen,
//  never a different chat's request.
// ============================================
let pendingChatIds = new Set(); // chats currently waiting on a reply
let unreadChatIds = new Set(); // chats that got a reply while you were elsewhere

// Only touches the shared input/typing UI when `chatId` is the chat
// currently on screen — background chats never lock your active input.
function setChatThinking(chatId, thinking) {
  if (thinking) pendingChatIds.add(chatId);
  else pendingChatIds.delete(chatId);

  if (chatId === activeChatId) {
    userInput.disabled = thinking;
    sendBtn.disabled = thinking;
    typingIndicator.classList.toggle("hidden", !thinking);
  }
  renderChatList();
}

// Persists + shows a bot reply. If the user has switched away from this
// chat, it's saved silently and the chat gets an "unread" marker instead
// of being rendered into whatever chat is currently on screen.
function deliverBotReply(chatId, content) {
  const chat = chats.find((c) => c.id === chatId);
  if (!chat) return; // chat was deleted while its reply was in flight
  chat.messages.push({ role: "assistant", content });
  saveChats();
  if (chatId === activeChatId) {
    renderMessageBubble({ content }, "bot");
  } else {
    unreadChatIds.add(chatId);
    renderChatList();
  }
}

// Same idea, but for one-off notices (missing key, empty reply, errors)
// that intentionally aren't saved into chat history.
function deliverEphemeralNotice(chatId, content) {
  if (chatId === activeChatId) {
    renderMessageBubble({ content }, "bot");
  } else {
    unreadChatIds.add(chatId);
    renderChatList();
  }
}

// ============================================
//  SENDING MESSAGES TO OPENROUTER
// ============================================
function sendMessage() {
  const text = userInput.value.trim();
  if (text === "") return;

  const chat = getActiveChat();
  if (!chat) return;

  chat.messages.push({ role: "user", content: text });
  const newIndex = chat.messages.length - 1;
  renderMessageBubble(chat.messages[newIndex], "user", newIndex);
  updateChatTitleIfNeeded(chat, text);
  saveChats();
  userInput.value = "";
  xpManager.addXP(2); // small XP per message, so progression isn't game-only

  fetchAIReply(chat);
}

// ---------- Shared "get a bot reply for the current chat" logic ----------
// Used by: normal sending, edit & resend, and the offline auto-retry.
// Fully chat-scoped: this chat's `chat.id` is threaded through every async
// step, so a reply landing later never touches a chat the user has since
// switched away from.
async function fetchAIReply(chat) {
  const chatId = chat.id;
  const lastUserMsg = [...chat.messages].reverse().find((m) => m.role === "user");
  const lastText = lastUserMsg ? lastUserMsg.content : "";

  // ---- Instant answers: identity / date / islamic date / common FAQ ----
  // None of these need the API — they answer immediately, and only ever
  // touch the UI if this chat is still the one on screen.
  let instantReply = null;
  if (lastUserMsg && IDENTITY_REGEX.test(lastText)) {
    instantReply = "I am F3Studios, made by Taha Shahid";
  } else if (lastUserMsg && ISLAMIC_DATE_REGEX.test(lastText)) {
    instantReply = `Today's Islamic date is **${getIslamicDateString()}** (Hijri, Umm al-Qura calendar).`;
  } else if (lastUserMsg && DATE_REGEX.test(lastText)) {
    instantReply = `Today's date is **${getGregorianDateString()}**.`;
  } else if (lastUserMsg) {
    const faqHit = FAQ_MAP[normalizeForFaq(lastText)];
    if (faqHit) instantReply = faqHit;
  }

  if (instantReply) {
    setChatThinking(chatId, true);
    setTimeout(() => {
      deliverBotReply(chatId, instantReply);
      setChatThinking(chatId, false);
      if (chatId === activeChatId) userInput.focus();
    }, 350);
    return;
  }

  // ---- No internet: queue the reply and show the mini-game ----
  if (!navigator.onLine) {
    pendingOfflineMessage = true;
    showOfflineGame();
    return;
  }

  // ---- Missing API key ----
  if (!CONFIG.API_KEY || CONFIG.API_KEY.includes("PASTE_YOUR")) {
    deliverEphemeralNotice(
      chatId,
      "⚠️ No API key found. Open config.js and paste your real OpenRouter API key into API_KEY, then reload the page."
    );
    return;
  }

  setChatThinking(chatId, true);

  const memoryText =
    memoryEnabled && memoryFacts.length > 0
      ? "\n\nRemember these facts about the user:\n- " + memoryFacts.join("\n- ")
      : "";

  const apiMessages = [
    { role: "system", content: SYSTEM_PROMPT + memoryText },
    ...chat.messages.filter((m) => m.role !== "system"),
  ];

  // 30s timeout so a stalled request shows a clear message instead of
  // spinning forever or surfacing a confusing raw browser error.
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 30000);

  try {
    const response = await fetch(CONFIG.API_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${CONFIG.API_KEY}`,
      },
      body: JSON.stringify({
        model: CONFIG.MODEL,
        messages: apiMessages,
      }),
      signal: controller.signal,
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => null);
      throw new Error(
        errorData?.error?.message || `Request failed with status ${response.status}`
      );
    }

    const data = await response.json();
    const botReply = data.choices?.[0]?.message?.content?.trim();

    if (botReply) {
      deliverBotReply(chatId, botReply);
    } else {
      deliverEphemeralNotice(chatId, "Sorry, I didn't get a reply. Please try again.");
    }
  } catch (error) {
    console.error("F3Studios error:", error);
    if (!navigator.onLine) {
      // Connection dropped mid-request — queue it instead of showing an error
      pendingOfflineMessage = true;
      showOfflineGame();
    } else if (error.name === "AbortError") {
      deliverEphemeralNotice(chatId, "⌛ That took too long to respond. Please try again.");
    } else if (error instanceof TypeError) {
      // fetch() throws a generic TypeError for DNS/CORS/connection failures —
      // this is what used to surface as a confusing "Failed to fetch".
      deliverEphemeralNotice(chatId, "📡 No internet connection. Please check your connection and try again.");
    } else {
      deliverEphemeralNotice(chatId, "⚠️ Something went wrong: " + error.message);
    }
  } finally {
    clearTimeout(timeoutId);
    setChatThinking(chatId, false);
    if (chatId === activeChatId) userInput.focus();
  }
}

// ============================================
//  OFFLINE MINI-GAME: "Traffic Rush"
//  3-lane night-city dodger. Overtaking traffic earns XP, near
//  misses earn bonus XP, combos build up, and overtake milestones
//  earn TP (capped per day). Crashing shows a stats screen with a
//  same-game restart. High score is saved locally.
// ============================================
let gameCtx = null;
let gameAnimId = null;
let game = null;

const VEHICLE_TYPES = [
  { name: "sedan", w: 40, h: 62, body: "#60a5fa", roof: "#1e3a5f" },
  { name: "suv", w: 46, h: 70, body: "#f97316", roof: "#7c2d12" },
  { name: "taxi", w: 40, h: 62, body: "#facc15", roof: "#1e1b2e" },
  { name: "truck", w: 48, h: 78, body: "#94a3b8", roof: "#334155" },
  { name: "bus", w: 46, h: 84, body: "#22c55e", roof: "#14532d" },
];

function showOfflineGame() {
  offlineGameEl.classList.remove("hidden");
  chatWindow.classList.add("hidden");
  inputAreaWrap.classList.add("hidden");
  typingIndicator.classList.add("hidden");
  if (!gameCtx) gameCtx = offlineCanvas.getContext("2d");
  startGame();
}

function hideOfflineGame() {
  offlineGameEl.classList.add("hidden");
  chatWindow.classList.remove("hidden");
  inputAreaWrap.classList.remove("hidden");
  if (game) game.running = false;
  cancelAnimationFrame(gameAnimId);
}

function loadHighScore() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_HIGHSCORE) || "null") || { score: 0, overtakes: 0, bestCombo: 0 };
  } catch {
    return { score: 0, overtakes: 0, bestCombo: 0 };
  }
}
function saveHighScoreIfBetter(run) {
  const best = loadHighScore();
  const updated = {
    score: Math.max(best.score, Math.floor(run.score)),
    overtakes: Math.max(best.overtakes, run.overtakes),
    bestCombo: Math.max(best.bestCombo, run.bestCombo),
  };
  localStorage.setItem(STORAGE_HIGHSCORE, JSON.stringify(updated));
  return updated;
}

function startGame() {
  const w = offlineCanvas.width;
  game = {
    laneX: [w * 0.22, w * 0.5, w * 0.78],
    playerLane: 1,
    playerY: offlineCanvas.height - 80,
    obstacles: [], // { lane, y, vehicle, overtaken, nearMissChecked }
    speed: 2.6,
    score: 0,
    overtakes: 0,
    xpEarned: 0,
    combo: 0,
    bestCombo: 0,
    running: true,
    spawnTimer: 0,
    roadOffset: 0,
    buildings: Array.from({ length: 6 }, (_, i) => ({
      x: (i / 6) * w + Math.random() * 20,
      w: 24 + Math.random() * 20,
      h: 40 + Math.random() * 70,
    })),
  };
  offlineGameoverEl.classList.add("hidden");
  offlineScoreEl.textContent = "Score: 0";
  cancelAnimationFrame(gameAnimId);
  gameLoop();
}

function gameLoop() {
  if (!game || !game.running) return;
  updateGame();
  drawGame();
  gameAnimId = requestAnimationFrame(gameLoop);
}

function updateGame() {
  game.spawnTimer++;
  const spawnEvery = Math.max(34 - Math.floor(game.score / 8), 16);
  if (game.spawnTimer > spawnEvery) {
    game.spawnTimer = 0;
    const lane = Math.floor(Math.random() * 3);
    const vehicle = VEHICLE_TYPES[Math.floor(Math.random() * VEHICLE_TYPES.length)];
    game.obstacles.push({ lane, y: -60, vehicle, overtaken: false, nearMissChecked: false });
  }

  game.obstacles.forEach((o) => (o.y += game.speed));
  game.roadOffset = (game.roadOffset + game.speed) % 40;

  game.score += 0.06;
  game.speed = 2.6 + game.score / 22;

  // ---- Overtake detection: obstacle fully passed the player ----
  game.obstacles.forEach((o) => {
    if (!o.overtaken && o.y > game.playerY + 40) {
      o.overtaken = true;
      game.overtakes++;
      game.combo++;
      game.bestCombo = Math.max(game.bestCombo, game.combo);

      let xp = 1;
      spawnGameToast("🚗 Overtake  +1 XP", "overtake");
      if (game.combo % 25 === 0) {
        spawnGameToast(`💥 INSANE DRIVING (${game.combo}x)`, "combo");
      } else if (game.combo % 10 === 0) {
        spawnGameToast(`🔥🔥 ${game.combo}X COMBO`, "combo");
      } else if (game.combo % 5 === 0) {
        spawnGameToast(`🔥 ${game.combo}X COMBO`, "combo");
      }
      game.xpEarned += xp;
      xpManager.addXP(xp);

      // TP milestones from overtakes (capped per day)
      if (game.overtakes === 10) xpManager.addGameTP(2);
      if (game.overtakes === 25) xpManager.addGameTP(3);
      if (game.overtakes === 50) xpManager.addGameTP(5);
    }
    // ---- Near miss: adjacent lane, passing close beside the player ----
    if (
      !o.nearMissChecked &&
      Math.abs(o.lane - game.playerLane) === 1 &&
      o.y > game.playerY - 30 &&
      o.y < game.playerY + 10
    ) {
      o.nearMissChecked = true;
      spawnGameToast("⚡ NEAR MISS  +3 XP", "nearmiss");
      game.xpEarned += 3;
      xpManager.addXP(3);
    }
  });
  game.obstacles = game.obstacles.filter((o) => o.y < offlineCanvas.height + 80);

  // ---- Collision ----
  game.obstacles.forEach((o) => {
    if (
      o.lane === game.playerLane &&
      o.y > game.playerY - 34 &&
      o.y < game.playerY + 34
    ) {
      endGame();
    }
  });

  offlineScoreEl.textContent = "Score: " + Math.floor(game.score);
}

// ---------- Drawing: night city background + road + vehicles ----------
function drawGame() {
  const ctx = gameCtx;
  const w = offlineCanvas.width;
  const h = offlineCanvas.height;
  ctx.clearRect(0, 0, w, h);

  // Sky
  const sky = ctx.createLinearGradient(0, 0, 0, h * 0.4);
  sky.addColorStop(0, "#14111f");
  sky.addColorStop(1, "#2a2740");
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, h * 0.4);

  // Moon
  ctx.fillStyle = "rgba(230, 220, 255, 0.85)";
  ctx.beginPath();
  ctx.arc(w * 0.82, h * 0.1, 14, 0, Math.PI * 2);
  ctx.fill();

  // Buildings (silhouettes with lit windows)
  game.buildings.forEach((b) => {
    ctx.fillStyle = "#1c1930";
    ctx.fillRect(b.x, h * 0.4 - b.h, b.w, b.h);
    ctx.fillStyle = "rgba(250, 204, 21, 0.5)";
    for (let wy = h * 0.4 - b.h + 6; wy < h * 0.4 - 6; wy += 10) {
      for (let wx = b.x + 4; wx < b.x + b.w - 4; wx += 8) {
        if (Math.random() > 0.6) ctx.fillRect(wx, wy, 3, 4);
      }
    }
  });

  // Road
  ctx.fillStyle = "#2a2740";
  ctx.fillRect(0, h * 0.38, w, h * 0.62);

  // Road edges
  ctx.strokeStyle = "rgba(250, 204, 21, 0.6)";
  ctx.lineWidth = 3;
  [w * 0.06, w * 0.94].forEach((x) => {
    ctx.beginPath();
    ctx.moveTo(x, h * 0.38);
    ctx.lineTo(x, h);
    ctx.stroke();
  });

  // Lane lines (scroll with speed for a sense of motion)
  ctx.strokeStyle = "rgba(255,255,255,0.3)";
  ctx.lineWidth = 3;
  ctx.setLineDash([16, 18]);
  ctx.lineDashOffset = -game.roadOffset;
  [w * 0.36, w * 0.64].forEach((x) => {
    ctx.beginPath();
    ctx.moveTo(x, h * 0.38);
    ctx.lineTo(x, h);
    ctx.stroke();
  });
  ctx.setLineDash([]);

  // Traffic
  game.obstacles.forEach((o) => {
    drawVehicle(ctx, game.laneX[o.lane], o.y, o.vehicle);
  });

  // Player car (always the "sedan" silhouette in the theme's primary color)
  const primary = getComputedStyle(document.documentElement).getPropertyValue("--primary").trim() || "#8b5cf6";
  drawVehicle(ctx, game.laneX[game.playerLane], game.playerY, {
    w: 42, h: 66, body: primary, roof: "#1e1b2e",
  });
}

function drawVehicle(ctx, cx, cy, v) {
  const x = cx - v.w / 2;
  const y = cy - v.h / 2;
  // shadow
  ctx.fillStyle = "rgba(0,0,0,0.35)";
  ctx.beginPath();
  ctx.ellipse(cx, cy + v.h / 2 - 2, v.w / 2, 6, 0, 0, Math.PI * 2);
  ctx.fill();
  // body
  ctx.fillStyle = v.body;
  drawRoundRect(ctx, x, y, v.w, v.h, 10);
  // roof/windshield
  ctx.fillStyle = v.roof;
  drawRoundRect(ctx, x + v.w * 0.16, y + v.h * 0.14, v.w * 0.68, v.h * 0.4, 6);
  // headlights
  ctx.fillStyle = "#fef9c3";
  ctx.fillRect(x + 4, y + 2, 6, 4);
  ctx.fillRect(x + v.w - 10, y + 2, 6, 4);
  // tail lights
  ctx.fillStyle = "#ef4444";
  ctx.fillRect(x + 4, y + v.h - 6, 6, 4);
  ctx.fillRect(x + v.w - 10, y + v.h - 6, 6, 4);
}

function drawRoundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
  ctx.fill();
}

// ---------- Floating toasts for overtake/near-miss/combo ----------
function spawnGameToast(text, cls) {
  const el = document.createElement("div");
  el.className = "game-toast " + cls;
  el.textContent = text;
  el.style.top = 40 + Math.random() * 30 + "px";
  gameToastLayer.appendChild(el);
  setTimeout(() => el.remove(), 900);
}

function endGame() {
  game.running = false;
  cancelAnimationFrame(gameAnimId);

  gameCanvasWrap.classList.add("shake");
  setTimeout(() => gameCanvasWrap.classList.remove("shake"), 350);

  const best = saveHighScoreIfBetter(game);
  gameoverStatsEl.innerHTML =
    `Score: <span>${Math.floor(game.score)}</span><br>` +
    `Overtakes: <span>${game.overtakes}</span><br>` +
    `XP earned: <span>+${game.xpEarned}</span><br>` +
    `Best Combo: <span>${game.bestCombo}x</span><br>` +
    `Personal Best: <span>${best.score}</span>`;

  setTimeout(() => offlineGameoverEl.classList.remove("hidden"), 250);
}

function moveLane(dir) {
  if (!game || !game.running) return;
  game.playerLane = Math.max(0, Math.min(2, game.playerLane + dir));
}

offlineRestartBtn.addEventListener("click", startGame);
laneLeftBtn.addEventListener("click", () => moveLane(-1));
laneRightBtn.addEventListener("click", () => moveLane(1));

document.addEventListener("keydown", (e) => {
  if (offlineGameEl.classList.contains("hidden")) return;
  if (e.key === "ArrowLeft" || e.key === "a" || e.key === "A") moveLane(-1);
  if (e.key === "ArrowRight" || e.key === "d" || e.key === "D") moveLane(1);
});

// ---------- Touch swipe controls (mobile) ----------
let touchStartX = null;
offlineCanvas.addEventListener("touchstart", (e) => {
  touchStartX = e.touches[0].clientX;
});
offlineCanvas.addEventListener("touchend", (e) => {
  if (touchStartX === null) return;
  const dx = e.changedTouches[0].clientX - touchStartX;
  if (Math.abs(dx) > 30) moveLane(dx > 0 ? 1 : -1);
  touchStartX = null;
});

// ---------- Connection change handling ----------
window.addEventListener("offline", showOfflineGame);
window.addEventListener("online", () => {
  hideOfflineGame();
  // Automatically fetch the reply for the message that was queued while offline,
  // the same way other AI chat apps refresh once the connection comes back.
  if (pendingOfflineMessage) {
    pendingOfflineMessage = false;
    const chat = getActiveChat();
    if (chat) fetchAIReply(chat);
  }
});

// ============================================
//  THEME COLOR PICKER
// ============================================
// Applies a FULL theme pack: primary/accent/bubble colors AND the page
// background gradient (picking the light or dark variant based on whatever
// dark-mode is currently set to). This is intentionally everything except
// #send-btn, which stays fixed in style.css.
function applyThemeColor(colorId, save = true) {
  const color = THEME_COLORS.find((c) => c.id === colorId) || THEME_COLORS[0];
  currentThemePackId = color.id;
  const root = document.documentElement;
  const isDark = document.documentElement.getAttribute("data-theme") === "dark";

  root.style.setProperty("--primary", color.primary);
  root.style.setProperty("--primary-dark", color.dark);
  root.style.setProperty("--accent-blue", color.accent);
  root.style.setProperty(
    "--bubble-user",
    `linear-gradient(135deg, ${color.primary}, ${color.accent})`
  );
  root.style.setProperty("--bg-gradient", isDark ? color.bgDark : color.bgLight);

  if (save) localStorage.setItem(STORAGE_ACCENT, colorId);
}

function renderThemeSwatches(activeId) {
  themeSwatchRow.innerHTML = "";
  THEME_COLORS.forEach((color) => {
    const swatch = document.createElement("button");
    swatch.classList.add("theme-swatch");
    if (color.id === activeId) swatch.classList.add("active");
    swatch.style.background = `linear-gradient(135deg, ${color.primary}, ${color.accent})`;
    swatch.title = color.name;
    swatch.addEventListener("click", () => {
      applyThemeColor(color.id);
      renderThemeSwatches(color.id);
    });
    themeSwatchRow.appendChild(swatch);
  });
}

// ============================================
//  ROBOT SKIN MANAGER (Store)
// ============================================
function ownedSkins() {
  try {
    const raw = JSON.parse(localStorage.getItem(STORAGE_SKINS_OWNED) || '["classic"]');
    return Array.isArray(raw) && raw.length ? raw : ["classic"];
  } catch {
    return ["classic"];
  }
}
function saveOwnedSkins(list) {
  localStorage.setItem(STORAGE_SKINS_OWNED, JSON.stringify(list));
}
function equippedSkinId() {
  return localStorage.getItem(STORAGE_SKIN_EQUIPPED) || "classic";
}

// Paints the equipped skin onto BOTH robot icons (small sidebar + big mascot).
// Only the *animation* differs between them (handled purely in CSS/JS elsewhere) —
// the skin colors themselves stay consistent everywhere.
function applySkin(skinId) {
  const skin = SKINS.find((s) => s.id === skinId) || SKINS[0];
  const root = document.documentElement;
  root.style.setProperty("--robo-skin-a", skin.a);
  root.style.setProperty("--robo-skin-b", skin.b);
  root.style.setProperty("--robo-eye-color", skin.eye);
  mascotSvg.classList.toggle("skin-glow", !!skin.glow);
  logoIconBox.classList.toggle("skin-glow", !!skin.glow);
}

function equipSkin(skinId) {
  localStorage.setItem(STORAGE_SKIN_EQUIPPED, skinId);
  applySkin(skinId);
}

function renderStore() {
  storeTpBalance.textContent = xpManager.tp;
  const owned = ownedSkins();
  const equipped = equippedSkinId();

  storeGrid.innerHTML = "";
  SKINS.forEach((skin) => {
    const isOwned = owned.includes(skin.id);
    const isEquipped = equipped === skin.id;

    const card = document.createElement("div");
    card.classList.add("store-card");
    if (isEquipped) card.classList.add("equipped");

    const preview = document.createElement("div");
    preview.classList.add("store-card-preview");
    preview.style.background = `linear-gradient(135deg, ${skin.a}, ${skin.b})`;
    preview.textContent = "🤖";
    card.appendChild(preview);

    const name = document.createElement("div");
    name.classList.add("store-card-name");
    name.textContent = skin.name;
    card.appendChild(name);

    const rarity = document.createElement("div");
    rarity.classList.add("store-card-rarity", `rarity-${skin.rarity}`);
    rarity.textContent = `${RARITY_ICON[skin.rarity] || ""} ${skin.rarity}`;
    card.appendChild(rarity);

    const btn = document.createElement("button");
    btn.classList.add("store-card-btn");
    if (isEquipped) {
      btn.textContent = "✓ Equipped";
      btn.classList.add("equipped-btn");
      btn.disabled = true;
    } else if (isOwned) {
      btn.textContent = "Equip";
      btn.classList.add("owned");
      btn.addEventListener("click", () => {
        equipSkin(skin.id);
        renderStore();
        showGlobalToast(`🤖 Equipped ${skin.name}`);
      });
    } else {
      btn.textContent = skin.cost === 0 ? "Unlock — Free" : `🪙 Unlock · ${skin.cost} TP`;
      if (xpManager.tp < skin.cost) btn.disabled = true;
      btn.addEventListener("click", () => {
        if (xpManager.tp < skin.cost) return;
        xpManager.tp -= skin.cost;
        xpManager.save();
        const updatedOwned = ownedSkins();
        updatedOwned.push(skin.id);
        saveOwnedSkins(updatedOwned);
        equipSkin(skin.id);
        updateLevelWidget();
        renderStore();
        showGlobalToast(`🎉 Unlocked ${skin.name}!`);
      });
    }
    card.appendChild(btn);
    storeGrid.appendChild(card);
  });
}

// ============================================
//  MEMORY MODAL
// ============================================
function renderMemoryList() {
  memoryListEl.innerHTML = "";
  if (memoryFacts.length === 0) {
    const empty = document.createElement("div");
    empty.classList.add("memory-empty");
    empty.textContent = "Nothing saved yet. Add something below.";
    memoryListEl.appendChild(empty);
    return;
  }
  memoryFacts.forEach((fact, index) => {
    const item = document.createElement("div");
    item.classList.add("memory-item");

    const span = document.createElement("span");
    span.textContent = fact;

    const removeBtn = document.createElement("button");
    removeBtn.textContent = "✕";
    removeBtn.title = "Remove";
    removeBtn.addEventListener("click", () => {
      memoryFacts.splice(index, 1);
      saveMemory();
      renderMemoryList();
    });

    item.appendChild(span);
    item.appendChild(removeBtn);
    memoryListEl.appendChild(item);
  });
}

function addMemoryFact() {
  const value = memoryInput.value.trim();
  if (value === "") return;
  memoryFacts.push(value);
  saveMemory();
  memoryInput.value = "";
  renderMemoryList();
}

// ============================================
//  SIDEBAR (mobile open/close)
// ============================================
function openSidebar() {
  sidebar.classList.add("open");
  sidebarBackdrop.classList.remove("hidden");
}
function closeSidebar() {
  sidebar.classList.remove("open");
  sidebarBackdrop.classList.add("hidden");
}
function closeSidebarOnMobile() {
  if (window.innerWidth <= 860) closeSidebar();
}

// ============================================
//  VOICE INPUT (free, browser-based Web Speech API)
//  Uses SpeechRecognition / webkitSpeechRecognition — no paid
//  API, no external service, and audio never leaves the browser.
//  Recognized text is placed into the existing #user-input field;
//  the existing send button / Enter-to-send handles the rest.
// ============================================
const SpeechRecognitionAPI = window.SpeechRecognition || window.webkitSpeechRecognition;
let voiceRecognition = null;
let isListening = false;

function initVoiceInput() {
  if (!micBtn) return;

  if (!SpeechRecognitionAPI) {
    micBtn.classList.add("unsupported");
    micBtn.setAttribute("aria-label", "Voice input not supported");
    micBtn.title = "Voice input isn't supported in this browser";
    micBtn.addEventListener("click", () => {
      showGlobalToast("🎤 Voice input isn't supported in this browser.");
    });
    return;
  }

  // One recognition object for the whole session (reused across every chat
  // and every message) — the browser only needs to grant mic permission
  // once per site; we never recreate this object, so we never trigger an
  // extra permission request ourselves.
  voiceRecognition = new SpeechRecognitionAPI();
  voiceRecognition.continuous = false;
  voiceRecognition.interimResults = true;
  voiceRecognition.lang = (typeof CONFIG !== "undefined" && CONFIG.VOICE_LANG) || "en-US";
  voiceRecognition.maxAlternatives = 1;

  // Track the last known permission state so that once the user has
  // explicitly denied the mic, we stop trying (and tell them how to fix
  // it) instead of triggering the browser's prompt again on every tap.
  let micPermissionState = "unknown"; // "granted" | "denied" | "prompt" | "unknown"
  if (navigator.permissions && navigator.permissions.query) {
    navigator.permissions
      .query({ name: "microphone" })
      .then((status) => {
        micPermissionState = status.state;
        status.onchange = () => {
          micPermissionState = status.state;
        };
      })
      .catch(() => {
        // Some browsers (Safari) don't support querying "microphone" —
        // that's fine, we just fall back to letting start() handle it.
      });
  }

  // Whatever the user already typed before pressing the mic, so live
  // speech gets appended after it instead of wiping it out.
  let baseText = "";

  voiceRecognition.addEventListener("start", () => {
    isListening = true;
    baseText = userInput.value.trim() ? userInput.value.trim() + " " : "";
    micBtn.classList.add("listening");
    micBtn.setAttribute("aria-label", "Stop voice input");
    micBtn.title = "Listening… tap to stop";
  });

  voiceRecognition.addEventListener("result", (e) => {
    let finalText = "";
    let interimText = "";
    for (let i = 0; i < e.results.length; i++) {
      const transcript = e.results[i][0].transcript;
      if (e.results[i].isFinal) finalText += transcript;
      else interimText += transcript;
    }
    userInput.value = baseText + finalText + interimText;
  });

  voiceRecognition.addEventListener("error", (e) => {
    let message = "🎤 I couldn't hear anything. Please try again.";
    if (e.error === "not-allowed" || e.error === "service-not-allowed") {
      message = "🎤 Microphone permission is required.";
    } else if (e.error === "audio-capture") {
      message = "🎤 No microphone was found.";
    } else if (e.error === "network") {
      message = "🎤 Voice input needs a network connection.";
    }
    // "no-speech" and anything else fall back to the default message above.
    showGlobalToast(message);
  });

  voiceRecognition.addEventListener("end", () => {
    isListening = false;
    micBtn.classList.remove("listening");
    micBtn.setAttribute("aria-label", "Start voice input");
    micBtn.title = "Voice input";
    userInput.focus();
  });

  micBtn.addEventListener("click", () => {
    if (userInput.disabled) return; // bot is currently responding
    if (isListening) {
      voiceRecognition.stop();
      return;
    }
    // Already explicitly denied — asking again would just trigger another
    // OS-level prompt for nothing. Tell the user how to fix it instead.
    if (micPermissionState === "denied") {
      showGlobalToast("🎤 Microphone permission is required. Enable it for this site in your browser settings.");
      return;
    }
    try {
      voiceRecognition.start();
    } catch (err) {
      // start() throws if called while already starting/listening — safe to ignore.
    }
  });
}

initVoiceInput();

// ============================================
//  EVENT LISTENERS
// ============================================
sendBtn.addEventListener("click", sendMessage);
userInput.addEventListener("keydown", (e) => {
  if (e.key === "Enter") sendMessage();
});

newChatBtn.addEventListener("click", createNewChat);
mobileNewChatBtn.addEventListener("click", createNewChat);

menuToggle.addEventListener("click", openSidebar);
sidebarBackdrop.addEventListener("click", closeSidebar);

// Settings modal
settingsBtn.addEventListener("click", () => openModal(settingsModal));
closeSettingsBtn.addEventListener("click", () => closeModal(settingsModal));
settingsModal.addEventListener("click", (e) => {
  if (e.target === settingsModal) closeModal(settingsModal);
});

darkModeToggle.addEventListener("change", () => {
  if (darkModeToggle.checked) {
    document.documentElement.setAttribute("data-theme", "dark");
    localStorage.setItem(STORAGE_THEME, "dark");
  } else {
    document.documentElement.removeAttribute("data-theme");
    localStorage.setItem(STORAGE_THEME, "light");
  }
  // Re-apply the current theme pack so its background gradient switches
  // to the light/dark variant that matches the new mode.
  applyThemeColor(currentThemePackId, false);
});

memoryToggle.addEventListener("change", () => {
  memoryEnabled = memoryToggle.checked;
  localStorage.setItem(STORAGE_MEMORY_ENABLED, memoryEnabled ? "true" : "false");
});

clearAllBtn.addEventListener("click", () => {
  if (confirm("Delete all chats? This cannot be undone.")) {
    chats = [];
    saveChats();
    createNewChat();
    closeModal(settingsModal);
  }
});

// Memory modal
memoryBtn.addEventListener("click", () => {
  renderMemoryList();
  openModal(memoryModal);
});
closeMemoryBtn.addEventListener("click", () => closeModal(memoryModal));
memoryModal.addEventListener("click", (e) => {
  if (e.target === memoryModal) closeModal(memoryModal);
});
addMemoryBtn.addEventListener("click", addMemoryFact);
memoryInput.addEventListener("keydown", (e) => {
  if (e.key === "Enter") addMemoryFact();
});

// Store modal
storeBtn.addEventListener("click", () => {
  renderStore();
  openModal(storeModal);
});
closeStoreBtn.addEventListener("click", () => closeModal(storeModal));
storeModal.addEventListener("click", (e) => {
  if (e.target === storeModal) closeModal(storeModal);
});

// ---------- Generic modal helpers ----------
// Only ONE modal (Settings, Memory, or Store) can ever be open at the same time.
// Opening one automatically closes the others, so they never overlap.
const allModals = [settingsModal, memoryModal, storeModal];

function closeAllModals() {
  allModals.forEach((m) => m.classList.add("hidden"));
}

function openModal(modal) {
  closeAllModals();
  modal.classList.remove("hidden");
}

function closeModal(modal) {
  modal.classList.add("hidden");
}

// Press Escape to close whichever modal (or the mobile sidebar) is open
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") {
    closeAllModals();
    closeSidebar();
  }
});

// ============================================
//  BIG WELCOME ROBOT: eye-tracking
//  The small sidebar logo has NO animation at all (per spec). All personality
//  — hover zoom, idle float/blink (CSS), and this eye-tracking — lives on the
//  large mascot above the chat. Wrapped so a failure here can NEVER affect
//  any of the buttons/listeners registered above.
// ============================================
try {
  const EYE_MOVE_RADIUS = 3.2; // how far the pupils can travel from center, in SVG units

  const moveMascotPupils = (clientX, clientY) => {
    if (!mascotSvg || !mascotPupilLeft || !mascotPupilRight) return;
    const rect = mascotSvg.getBoundingClientRect();
    if (!rect.width || !rect.height) return;

    const centerX = rect.left + rect.width / 2;
    const centerY = rect.top + rect.height / 2;
    const dx = clientX - centerX;
    const dy = clientY - centerY;
    const dist = Math.hypot(dx, dy) || 1;
    const clamped = Math.min(dist, 120);
    const offsetX = (dx / dist) * (clamped / 120) * EYE_MOVE_RADIUS;
    const offsetY = (dy / dist) * (clamped / 120) * EYE_MOVE_RADIUS;

    mascotPupilLeft.style.transform = `translate(${offsetX}px, ${offsetY}px)`;
    mascotPupilRight.style.transform = `translate(${offsetX}px, ${offsetY}px)`;
  };

  const resetMascotPupils = () => {
    if (!mascotPupilLeft || !mascotPupilRight) return;
    mascotPupilLeft.style.transform = "translate(0, 0)";
    mascotPupilRight.style.transform = "translate(0, 0)";
  };

  document.addEventListener("mousemove", (e) => {
    if (!mascotSvg || welcomeMascot.offsetParent === null) return;
    moveMascotPupils(e.clientX, e.clientY);
  });
  if (mascotSvg) {
    mascotSvg.addEventListener("mouseleave", resetMascotPupils);
  }
} catch (err) {
  console.error("F3Studios eye-tracking setup failed (non-critical):", err);
}
