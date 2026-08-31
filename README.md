![AI-assisted](https://img.shields.io/badge/built%20with-AI%20assistance-blue)

# Polish Quest

A portfolio-ready browser game for learning beginner Polish through a stylized travel campaign across Poland. Players clear location chapters, protect three lives, earn XP, and unlock the next stop on a route from Gdańsk to Zakopane.

## Run

```bash
npm install
npm run dev
```

Then open http://127.0.0.1:5173/.

## Verify

```bash
npm run build
npm run test:regression
```

## Features

- React + Vite + TypeScript
- 10-location Poland campaign map with sequential chapter unlocks
- Beginner Polish vocabulary across travel, food, city, direction, and culture themes
- Quiz, listen-lock, missing-word, and phrase-builder mini-game modes
- Score, streak, lives, XP level, difficulty, failed runs, mastered words, and replay state
- Progress saved in localStorage with a confirmation-gated reset control for demos
- Number-key answer shortcuts plus Enter, Space, and ArrowRight to advance after answers
- Browser speech synthesis for Polish words and example phrases
- Responsive game-first layout for desktop and mobile
