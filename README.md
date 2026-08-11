F3Studios (F3Studios) 🚀

Welcome to F3Studios (developed by F3Studios), a premium, gamified AI Chat Assistant client with built-in memory, custom themes, and an offline mini-game.

1. Project Kya Hai? / What is this project? 🧐

F3Studios ek advanced AI Chat Client application hai jo user-experience ko premium aesthetics aur gamified elements ke sath visually appealing banata hai.
- AI Chat Assistant: Aik responsive chat interface jahan aap AI se baatein kar sakte hain.
- Gamification System: Chatting aur game khelne se XP aur TP (Token Points) earn hote hain, jise use karke aap Store se custom themes aur features unlock kar sakte hain.
- Offline Mini-Game: Internet na hone par ya farigh waqt mein khelne ke liye ek canvas-based lane-running mini-game.
- AI Memory: AI aapki zaroori baatein yaad rakhta hai aur memory list mein save karta hai.

2. Kaam Kaise Karta Hai? / How does it work? ⚙️

Ye project completely client-side technology par chalta hai aur local resources ka behtareen istemaal karta hai:
1. Frontend UI/UX: `index.html` aur `style.css` responsive layout provide karte hain jo desktop aur mobile dono par smoothly chalta hai. Dynamic gradients aur ambient color blobs user interface ko modern look dete hain.
2. Local Storage: Aapka saara chat data, memory list, high scores, earned XP/TP points, aur select kiya gaya theme aapke browser ke `localStorage` mein save rehta hai.
3. OpenRouter API Integration: AI responses lane ke liye ye client `config.js` mein majood configuration ke mutabiq **OpenRouter API** se direct fetch requests bhejta hai. Default model `openai/gpt-oss-20b:free` use kiya jata hai.
4. Voice Input: Web Speech API ka use kar ke voice typing support karta hai.
5. Offline Identity Regex: "Who are you" ya "Aap kaun ho" jaise sawaalaat ko API call bheje baghair directly JavaScript frontend se handle karta hai taake API usage safe rahe.

3. Banane ke Liye Kon se Sources Use Kiye Gaye Hain? / Tech Stack & Sources 🛠️

Project ko simple, lightweight, aur fast rakhne ke liye modern web standards ka istemaal kiya gaya hai:

- HTML5 & CSS3 (Vanilla): UI layouts ke liye CSS Flexbox/Grid aur dynamic animations ke liye standard CSS transitions. Glow effects aur theme-switching ke liye CSS variables/custom properties use kiye gaye hain.
-Vanilla JavaScript (ES6+): Bina kisi heavy framework (jaise React/Vue) ke complete chat state management, DOM manipulation, aur storage handling ki gayi hai.
- Canvas API: Offline game graphics aur loop rendering ke liye standard HTML5 `<canvas>` use kiya gaya hai.
- OpenRouter API: AI model integration aur streaming/fetch capabilities ke liye.
- Google Fonts (Inter): Clean aur modern typography display ke liye.
- Web Speech API: Speech-to-text functionality ke liye.
