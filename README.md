# 🛡️ FakeShield – Fake News Detector Extension

A smart, user-friendly browser extension that **detects and highlights fake news, clickbait, and misinformation** on any webpage in real time.

---

## ✨ Features

- 🔍 **One-click page scan** — instantly analyzes all text on the page
- 🚨 **Coloured highlights** on suspicious content:
  - 🔴 **Red** — High risk / likely fake news
  - 🟡 **Yellow** — Suspicious / possibly misleading
  - 🔵 **Blue** — Clickbait / sensationalism
- 🌐 **Domain check** — warns you if the site is a known unreliable source
- 📊 **Visual risk score** — animated ring showing overall danger level
- 💬 **Hover tooltips** — explains exactly why content was flagged
- 👁️ **Toggle highlights** on/off without re-scanning
- 🗑️ **Clear** to reset and re-scan

---

## 📁 File Structure

```
fake-news-detector/
├── manifest.json       ← Extension config (Manifest V3)
├── background.js       ← Service worker (state tracking)
├── content.js          ← Detection engine + page highlighter
├── content.css         ← Injected highlight styles
├── popup.html          ← Extension popup UI
├── popup.css           ← Popup styles
├── popup.js            ← Popup logic + animations
└── icons/
    ├── icon16.png
    ├── icon48.png
    └── icon128.png
```

---

## 🚀 How to Install in Chrome / Edge

1. Open your browser and go to:
   - **Chrome:** `chrome://extensions`
   - **Edge:** `edge://extensions`

2. Enable **Developer Mode** (toggle in the top-right corner)

3. Click **"Load unpacked"**

4. Select the `fake-news-detector` folder

5. The 🛡️ FakeShield icon will appear in your toolbar!

---

## 🔍 How to Use

1. Navigate to any news website or article
2. Click the **FakeShield** icon in your browser toolbar
3. Click **"Scan This Page"**
4. Watch highlighted sections appear on the page
5. Hover over any highlighted section to see **why** it was flagged
6. Use the toggle to hide/show highlights
7. Click **Clear** to remove all highlights

---

## 🧠 How Detection Works

FakeShield uses a **multi-layer heuristic engine**:

| Check | What it detects |
|---|---|
| **Domain blacklist** | 35+ known fake news / satire sites |
| **Clickbait patterns** | "You won't believe", "SHOCKING", "They don't want you to know" |
| **Conspiracy keywords** | Deep state, chemtrails, plandemic, false flag, etc. |
| **Emotional manipulation** | Words designed to trigger outrage or fear |
| **Excessive caps** | >35% of words in ALL CAPS |
| **Punctuation abuse** | Multiple `!!!` or `???` |

---

## ⚠️ Disclaimer

FakeShield is a **heuristic tool** — it flags *patterns* commonly associated with misinformation. It is not a substitute for critical thinking. Always verify news with trusted, authoritative sources.

---

## 🛠️ Built With

- Vanilla JavaScript (no dependencies)
- Chrome Extension Manifest V3
- CSS animations & glassmorphism UI
