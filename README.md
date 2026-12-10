# Magic Library — Interactive English Reading & Writing Game

A responsive, 16-bit pixel-art magical fantasy English learning game built for 1st-semester university students (Reading & Writing skills). Runs as a pure static site on **GitHub Pages** with **Firebase Realtime Database** (Modular SDK v10+ via CDN) for real-time multiplayer rooms (up to 10 players) and cloud-synced editable questions.

---

## Features
- **5 Enchanted Levels & 25 Pre-loaded Questions** (15 Multiple Choice, 5 True/False, 5 Fill-in-the-Blank) + **Level 5 Bonus Writing Scroll** ("Write Your Ending").
- **Real-Time Multiplayer (Max 10 Players/Room)** with 6-character room codes, live progress (`Level X/5`), Mana Crystal scores, and Top-3 Trophy Leaderboard.
- **Solo Practice Mode** & **Graceful Local Fallback**: works immediately offline via `localStorage` even before Firebase is configured.
- **PIN-Protected Teacher / Admin Editor** (default PIN: `1234`, customizable): edit any of the 5 stories and 25 questions, switch question types (`multiple_choice`, `true_false`, `fill_blank`), Save to Cloud, Reset to Defaults, and Export/Import JSON.
- **Responsive Mobile & Desktop UI**: split-view parchment story reader on laptops and collapsible sticky story reader on phones, with Web Audio API retro sound effects (mute toggle included).

---

## Asset Checklist (`./assets/images/`)
Place your pixel-art PNG files inside `./assets/images/`:
- `bg-lobby.png`, `bg-gameplay.png`
- `book-1.png`, `book-2.png`, `book-3.png`, `book-4.png`, `book-5.png`
- `owl-happy.png`, `owl-thinking.png`
- `icon-crystal.png`, `icon-lock.png`, `icon-trophy.png`

---

## 3-Minute Setup: Firebase + GitHub Pages

### Step 1: Create a Free Firebase Realtime Database
1. Open the [Firebase Console](https://console.firebase.google.com/) and click **Add project** (e.g. `magic-library`).
2. In the left sidebar, click **Build → Realtime Database → Create Database**.
3. Choose a region closest to your students and select **Start in test mode** (for classroom use).
   - *(Optional)* Under **Rules**, you can scope access to `/questions`, `/practiceQuestions`, `/studyMaterials`, `/rooms`, and `/settings`:
     ```json
     {
       "rules": {
         "questions": { ".read": true, ".write": true },
         "practiceQuestions": { ".read": true, ".write": true },
         "studyMaterials": { ".read": true, ".write": true },
         "rooms": { ".read": true, ".write": true },
         "settings": { ".read": true, ".write": true }
       }
     }
     ```
4. Click the **Project Settings** gear icon → **Your apps** → click the Web icon (`</>`) → register the app → copy the `firebaseConfig` object.

### Step 2: Paste `firebaseConfig`
Open `js/firebase-config.js` and replace the placeholder values inside `export const firebaseConfig = { ... };` with your copied credentials.

> **Tip:** Until you paste your credentials, the game automatically runs in **Local Fallback Mode** (`localStorage`) so it never crashes on first load.

### Step 3: Deploy on GitHub Pages
1. Push this folder to a GitHub repository (make sure `index.html`, `css/`, `js/`, and `assets/images/` are at the repository root).
2. In your GitHub repo, go to **Settings → Pages**.
3. Under **Build and deployment → Source**, choose **Deploy from a branch**.
4. Select branch **`main`** and folder **`/ (root)`**, then click **Save**.
5. After ~1 minute, your live game URL (`https://<username>.github.io/<repo-name>/`) will be ready to share with your class!

---

## Teacher / Admin Editor
- Click the **Teacher** button in the top-right corner.
- Enter the default PIN: **`1234`** (you can change the PIN anytime at the bottom of the editor).
- Any changes saved with **Save to Cloud (Firebase)** immediately update the stories and questions for all new and active rooms.
