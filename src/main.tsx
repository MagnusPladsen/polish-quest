import React, { useEffect, useMemo, useState } from "react";
import { createRoot } from "react-dom/client";
import {
  BadgeCheck,
  BookOpenText,
  Heart,
  Map,
  RotateCcw,
  Sparkles,
  Trophy,
  Volume2,
  Zap,
} from "lucide-react";
import "./styles.css";

type Card = {
  id: number;
  level: string;
  polish: string;
  english: string;
  hint: string;
  example: string;
  note: string;
};

type RoundStatus = "idle" | "correct" | "wrong";

const cards: Card[] = [
  {
    id: 1,
    level: "Greetings",
    polish: "Cześć",
    english: "Hi",
    hint: "A casual hello or bye.",
    example: "Cześć, jak się masz?",
    note: "Say it with a soft 'ch' sound at the start.",
  },
  {
    id: 2,
    level: "Greetings",
    polish: "Dzień dobry",
    english: "Good morning",
    hint: "Use this politely during the day.",
    example: "Dzień dobry, poproszę kawę.",
    note: "Literally means 'good day'.",
  },
  {
    id: 3,
    level: "Greetings",
    polish: "Do widzenia",
    english: "Goodbye",
    hint: "A polite farewell.",
    example: "Do widzenia, do jutra.",
    note: "Useful in shops, offices, and restaurants.",
  },
  {
    id: 4,
    level: "Basics",
    polish: "Proszę",
    english: "Please",
    hint: "Also used when handing something over.",
    example: "Poproszę bilet.",
    note: "A small word that makes Polish sound natural.",
  },
  {
    id: 5,
    level: "Basics",
    polish: "Dziękuję",
    english: "Thank you",
    hint: "The everyday thank-you.",
    example: "Dziękuję bardzo.",
    note: "The nasal 'ę' is subtle at the end.",
  },
  {
    id: 6,
    level: "Basics",
    polish: "Przepraszam",
    english: "Excuse me",
    hint: "Use it to apologize or get attention.",
    example: "Przepraszam, gdzie jest metro?",
    note: "Long but extremely useful.",
  },
  {
    id: 7,
    level: "Food",
    polish: "Woda",
    english: "Water",
    hint: "A drink you will order constantly.",
    example: "Poproszę wodę.",
    note: "Woda becomes wodę after 'I would like'.",
  },
  {
    id: 8,
    level: "Food",
    polish: "Kawa",
    english: "Coffee",
    hint: "A cafe essential.",
    example: "Kawa z mlekiem.",
    note: "Polish cafes are good pronunciation practice.",
  },
  {
    id: 9,
    level: "Food",
    polish: "Pierogi",
    english: "Dumplings",
    hint: "A famous Polish dish.",
    example: "Pierogi ruskie, proszę.",
    note: "The final 'i' is pronounced like 'ee'.",
  },
  {
    id: 10,
    level: "City",
    polish: "Dworzec",
    english: "Station",
    hint: "Look for this when traveling.",
    example: "Gdzie jest dworzec?",
    note: "Often means train or bus station.",
  },
  {
    id: 11,
    level: "City",
    polish: "Bilet",
    english: "Ticket",
    hint: "Needed for trams, trains, and museums.",
    example: "Jeden bilet, proszę.",
    note: "Looks familiar, but stress the first syllable.",
  },
  {
    id: 12,
    level: "City",
    polish: "Dobrze",
    english: "Good / well",
    hint: "A quick positive answer.",
    example: "Tak, dobrze.",
    note: "The 'rz' sounds like the 's' in measure.",
  },
];

const stations = ["Start", "Rynek", "Cafe", "Tram", "Wisła", "Castle", "Final"];
const wrongLabels = ["Bread", "Left", "Today", "Cold", "Friend", "Train", "Slow", "Window"];

function shuffle<T>(items: T[]) {
  return [...items].sort(() => Math.random() - 0.5);
}

function buildOptions(card: Card) {
  const realDistractors = cards
    .filter((item) => item.id !== card.id)
    .map((item) => item.english);
  return shuffle([card.english, ...shuffle([...realDistractors, ...wrongLabels]).slice(0, 3)]);
}

function speakPolish(text: string) {
  if (!("speechSynthesis" in window)) return;
  window.speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = "pl-PL";
  utterance.rate = 0.82;
  window.speechSynthesis.speak(utterance);
}

function App() {
  const [deck, setDeck] = useState(() => shuffle(cards));
  const [round, setRound] = useState(0);
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [bestStreak, setBestStreak] = useState(0);
  const [hearts, setHearts] = useState(3);
  const [selected, setSelected] = useState<string | null>(null);
  const [status, setStatus] = useState<RoundStatus>("idle");
  const [mastered, setMastered] = useState<number[]>([]);

  const current = deck[round % deck.length];
  const options = useMemo(() => buildOptions(current), [current]);
  const progress = Math.min(100, Math.round((mastered.length / cards.length) * 100));
  const stationIndex = Math.min(stations.length - 1, Math.floor((progress / 100) * (stations.length - 1)));
  const gameOver = hearts === 0;
  const completed = mastered.length === cards.length;

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const number = Number(event.key);
      if (number >= 1 && number <= options.length && status === "idle") {
        answer(options[number - 1]);
      }
      if ((event.key === "Enter" || event.key === " " || event.key === "ArrowRight") && status !== "idle" && !gameOver && !completed) {
        event.preventDefault();
        nextRound();
      }
      if (event.key.toLowerCase() === "r" && (gameOver || completed)) {
        restart();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  });

  function answer(option: string) {
    if (status !== "idle" || gameOver || completed) return;

    setSelected(option);
    const isCorrect = option === current.english;
    setStatus(isCorrect ? "correct" : "wrong");

    if (isCorrect) {
      const nextStreak = streak + 1;
      setStreak(nextStreak);
      setBestStreak(Math.max(bestStreak, nextStreak));
      setScore((value) => value + 120 + nextStreak * 18);
      setMastered((items) => (items.includes(current.id) ? items : [...items, current.id]));
    } else {
      setStreak(0);
      setHearts((value) => Math.max(0, value - 1));
    }
  }

  function nextRound() {
    setStatus("idle");
    setSelected(null);
    setRound((value) => value + 1);
  }

  function restart() {
    setDeck(shuffle(cards));
    setRound(0);
    setScore(0);
    setStreak(0);
    setBestStreak(0);
    setHearts(3);
    setSelected(null);
    setStatus("idle");
    setMastered([]);
  }

  const recentCards = cards.filter((item) => mastered.includes(item.id)).slice(-4);

  return (
    <main className="app-shell">
      <section className="game-hero" aria-label="Polish Quest game">
        <div className="skyline" />
        <header className="topbar">
          <div className="brand-lockup" aria-label="Polish Quest">
            <span className="brand-mark">PQ</span>
            <div>
              <p className="eyebrow">Beginner Polish arcade</p>
              <h1>Polish Quest</h1>
            </div>
          </div>
          <div className="hud" aria-label="Game stats">
            <Stat icon={<Trophy />} label="Score" value={score.toLocaleString()} />
            <Stat icon={<Zap />} label="Streak" value={`${streak}x`} />
            <div className="heart-bank" aria-label={`${hearts} hearts remaining`}>
              {[0, 1, 2].map((heart) => (
                <Heart key={heart} className={heart < hearts ? "heart full" : "heart"} />
              ))}
            </div>
          </div>
        </header>

        <div className="game-grid">
          <aside className="route-panel" aria-label="Quest route">
            <div className="panel-heading">
              <Map />
              <span>Quest Route</span>
            </div>
            <div className="route-line">
              {stations.map((station, index) => (
                <div className="station" key={station}>
                  <span className={index <= stationIndex ? "station-dot active" : "station-dot"} />
                  <span>{station}</span>
                </div>
              ))}
            </div>
            <div className="progress-card">
              <span>{progress}% mastered</span>
              <div className="meter">
                <span style={{ width: `${progress}%` }} />
              </div>
            </div>
          </aside>

          <section className="challenge-card" aria-live="polite">
            <div className="challenge-topline">
              <span>{current.level}</span>
              <span>Card {mastered.length + (mastered.includes(current.id) ? 0 : 1)} / {cards.length}</span>
            </div>

            <div className="polish-word">
              <p>Translate this</p>
              <button
                className="speak-button"
                type="button"
                onClick={() => speakPolish(current.polish)}
                aria-label={`Hear ${current.polish} pronounced`}
              >
                <Volume2 />
              </button>
              <strong>{current.polish}</strong>
              <span>{current.hint}</span>
            </div>

            <div className="answer-grid">
              {options.map((option, index) => {
                const isSelected = selected === option;
                const isCorrect = option === current.english;
                const className =
                  status === "idle"
                    ? "answer-button"
                    : isCorrect
                      ? "answer-button correct"
                      : isSelected
                        ? "answer-button wrong"
                        : "answer-button muted";

                return (
                  <button
                    className={className}
                    type="button"
                    key={option}
                    onClick={() => answer(option)}
                    disabled={status !== "idle" || gameOver || completed}
                  >
                    <span>{index + 1}</span>
                    {option}
                  </button>
                );
              })}
            </div>

            <div className={`feedback ${status}`}>
              {status === "idle" && (
                <>
                  <BookOpenText />
                  <span>Pick the matching English meaning. Use 1-4, then Enter for next.</span>
                </>
              )}
              {status === "correct" && (
                <>
                  <BadgeCheck />
                  <span>Correct. "{current.example}" means you can use it in a real sentence.</span>
                </>
              )}
              {status === "wrong" && (
                <>
                  <Sparkles />
                  <span>Close. The answer is {current.english}. Tip: {current.note}</span>
                </>
              )}
            </div>

            <div className="challenge-actions">
              <button className="secondary-action" type="button" onClick={() => speakPolish(current.example)}>
                Hear example
              </button>
              <button
                className="primary-action"
                type="button"
                onClick={nextRound}
                disabled={status === "idle" || gameOver || completed}
              >
                Next station
              </button>
            </div>
          </section>

          <aside className="reward-panel" aria-label="Learning rewards">
            <div className="panel-heading">
              <Sparkles />
              <span>Phrase Vault</span>
            </div>
            <div className="combo-card">
              <span>Best streak</span>
              <strong>{bestStreak}x</strong>
              <p>{bestStreak >= 4 ? "Flow state unlocked" : "Chain answers to light the route"}</p>
            </div>
            <div className="vault-list">
              {(recentCards.length ? recentCards : cards.slice(0, 4)).map((item) => (
                <article className={mastered.includes(item.id) ? "vault-item unlocked" : "vault-item"} key={item.id}>
                  <span>{item.polish}</span>
                  <small>{mastered.includes(item.id) ? item.english : "Locked"}</small>
                </article>
              ))}
            </div>
          </aside>
        </div>

        {(gameOver || completed) && (
          <div className="end-state" role="dialog" aria-modal="true" aria-labelledby="end-title">
            <div>
              <p className="eyebrow">{completed ? "Quest complete" : "Route paused"}</p>
              <h2 id="end-title">{completed ? "You reached the castle." : "You ran out of hearts."}</h2>
              <p>
                {completed
                  ? `Final score: ${score.toLocaleString()}. You practiced ${cards.length} useful Polish basics.`
                  : `Score: ${score.toLocaleString()}. Try another run and rebuild your phrase vault.`}
              </p>
              <button className="primary-action" type="button" onClick={restart}>
                <RotateCcw />
                Play again
              </button>
            </div>
          </div>
        )}
      </section>
    </main>
  );
}

function Stat({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
  return (
    <div className="stat-pill">
      {icon}
      <span>{label}</span>
      <strong>{value}</strong>
    </div>
  );
}

createRoot(document.getElementById("root")!).render(<App />);
