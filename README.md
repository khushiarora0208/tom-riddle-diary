# 📖 Riddle Diary — Magical Candlelit Journal

Riddle Diary is an immersive, magical Progressive Web Application (PWA) that allows users to interact directly with a memory of Tom Riddle preserved in ink. Drawing or writing on the digital parchment triggers Tom to read the handwriting and whisper cryptic, cunning, and manipulative responses back onto the page.

Designed with rich candlelit aesthetics, dynamic micro-animations, and handwriting/sketch analysis, this project brings a slice of the wizarding world to life.

---

## ✨ Features

- **Magical Canvas**: Write or sketch in glowing, gold-rose ink on antique sepia parchment.
- **Handwriting Recognition & Vision AI**: Automatically transcribes user drawing input via Gemini Vision API (with Ollama local fallback using Llava).
- **Enigmatic Tom Riddle AI**: Highly thematic, brief, and manipulative replies that react specifically to what you drew or your writing style.
- **Handwritten Ink Animation**: Replies ink-type character-by-character on the page using a customized, elegant Apple script font with bleed effects.
- **Responsive Layout**: Fluid design that automatically scales and centers. Exposes easily for mobile preview.
- **Progressive Web App (PWA)**: Installable on iOS and Android with customized splash screens and standalone mode.
- **MySQL Persistence**: Full session database history so you can retrieve your conversation history.

---

## 🛠️ Tech Stack

### Frontend
- **Framework**: React + Vite (Fast HMR)
- **Styling**: Vanilla CSS (Tailored HSL theme, radial parchment gradients, flickering candle glow animations)
- **Animations**: Framer Motion (Staggered ink typing, page fade transitions)
- **PWA Capabilities**: `vite-plugin-pwa` for service worker caching and manifest generation

### Backend
- **Runtime**: Node.js + Express
- **Database**: MySQL (History tracking and session preservation)
- **Primary AI Client**: Google `@google/generative-ai` (using `gemini-3.1-flash-lite`)
- **Fallback AI Engine**: Local Ollama Server (`llava` for vision transcription, `llama3` for text generation)

---

## ⚙️ Getting Started

### Prerequisites
1. **Node.js**: Version 18+ installed.
2. **MySQL**: A running MySQL database instance.
3. **Gemini API Key**: Obtain a key from [Google AI Studio](https://aistudio.google.com/).
4. **Ollama (Optional Fallback)**: Install [Ollama](https://ollama.com/) locally if you want to support offline vision fallback.

### Database Setup
Create a MySQL database named `riddle_diary` and run the schema file located at `backend/schema.sql` to initialize the messages table.

---

### Backend Configuration

1. Navigate to the `backend` directory:
   ```bash
   cd backend
   ```
2. Install dependencies:
   ```bash
   npm install
   ```
3. Create a `.env` file from the template:
   ```bash
   cp .env.example .env
   ```
4. Configure your environment variables in `.env`:
   ```env
   PORT=5000
   DB_HOST=127.0.0.1
   DB_USER=root
   DB_PASSWORD=your_mysql_password
   DB_NAME=riddle_diary
   GEMINI_API_KEY=your_gemini_api_key
   ```
5. Start the backend dev server (uses nodemon):
   ```bash
   npm run dev
   ```

---

### Frontend Configuration

1. Navigate to the root directory:
   ```bash
   cd ..
   ```
2. Install dependencies:
   ```bash
   npm install
   ```
3. Expose the app to your local Wi-Fi network (optional, for testing on mobile):
   - The Vite config is pre-configured with `server: { host: true }`.
4. Start the frontend dev server:
   ```bash
   npm run dev
   ```
5. Open the app in your browser using the local network IP or `http://localhost:5173` (or port `5174`).

---

## 📱 Mobile Preview (Wi-Fi)

To test the application on your physical mobile device:
1. Ensure both your computer and phone are connected to the **same Wi-Fi network**.
2. Run `ipconfig` (Windows) or `ifconfig` (macOS/Linux) to find your computer's local IP address (e.g., `192.168.29.147`).
3. Open your mobile browser and enter:
   `http://<YOUR_COMPUTER_IP>:<VITE_PORT>` (e.g., `http://192.168.29.147:5174`).
4. Tap the browser options and click **"Add to Home Screen"** to experience it as an installable standalone app!

---

## 📜 License

This project is open-source. Customize, extend, and conjure up your own magical journals!
