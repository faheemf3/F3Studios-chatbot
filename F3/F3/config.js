// ============================================
//  F3Studios - API CONFIGURATION
// ============================================
// 1. Go to https://openrouter.ai and create a free account.
// 2. Go to "Keys" in your account and create a new API key.
// 3. Paste that key below, between the quotes.
// 4. NEVER share this file publicly (e.g. don't upload it to
//    a public GitHub repo) once your real key is in it.

const CONFIG = {
  // Paste your OpenRouter API key here 👇
  API_KEY: "PASTE_YOUR_OPENROUTER_API_KEY_HERE",

  // Which AI model to use. This one is free on OpenRouter.
  // You can browse more models at https://openrouter.ai/models
  MODEL: "openai/gpt-oss-20b:free",

  // OpenRouter's chat endpoint (no need to change this)
  API_URL: "https://openrouter.ai/api/v1/chat/completions",

  // Language used by the free browser voice input (Web Speech API).
  // Change this to switch what language the mic listens for.
  // Examples: "en-US", "en-GB", "ur-PK"
  VOICE_LANG: "en-US",
};
