import React, { useEffect, useMemo, useState } from "react";
import { createRoot } from "react-dom/client";
import {
  Anchor,
  Award,
  BadgeCheck,
  BookOpenText,
  Castle,
  ChevronRight,
  Compass,
  Flame,
  Heart,
  Landmark,
  Lock,
  MapPin,
  Mountain,
  RotateCcw,
  Shield,
  ShipWheel,
  Sparkles,
  Star,
  Trash2,
  Volume2,
} from "lucide-react";
import "./styles.css";

type Difficulty = "easy" | "normal" | "hard";

type Card = {
  id: string;
  category: string;
  polish: string;
  english: string;
  hint: string;
  example: string;
  note: string;
};

type LocationChapter = {
  id: string;
  title: string;
  focus: string;
  cards: Card[];
};

type Location = {
  id: string;
  city: string;
  title: string;
  region: string;
  description: string;
  background: string;
  icon: React.ReactNode;
  x: number;
  y: number;
  facts: string[];
  chapters: LocationChapter[];
};

type RoundStatus = "idle" | "correct" | "wrong";
type GameMode = "quiz" | "listen" | "missing" | "build";

type SavedProgress = {
  xp: number;
  totalScore: number;
  bestStreak: number;
  selectedLocationId: string;
  selectedChapterId: string;
  difficulty: Difficulty;
  completedChapters: Record<string, string[]>;
  masteredCards: Record<string, string[]>;
  failedRuns: Record<string, number>;
};

const STORAGE_KEY = "polish-quest-progress-v3";
const answerNumbers = ["1", "2", "3", "4"];
const fallbackDistractors = ["Okno", "Jutro", "Lewo", "Zimno", "Pociąg", "Chleb", "Przyjaciel", "Ulica"];

const difficultyRules: Record<Difficulty, { label: string; runLength: number; xp: number; score: number; detail: string }> = {
  easy: { label: "Easy", runLength: 6, xp: 0.85, score: 0.85, detail: "Shorter runs for learning new words." },
  normal: { label: "Normal", runLength: 8, xp: 1, score: 1, detail: "Balanced campaign pace." },
  hard: { label: "Hard", runLength: 10, xp: 1.35, score: 1.25, detail: "Longer runs with stronger rewards." },
};

const locations: Location[] = [
  location("gdansk", "Gdańsk", "Arrival by the Sea", "Baltic coast", "Start at the shipyards and old port with greetings, water, boats, and welcome phrases.", "/assets/chapters/gdansk.png", <Anchor />, 45.6, 12.5, [
    "Famous for the historic shipyards and amber trade.",
    "The Motława waterfront and crane are recognizable Gdańsk landmarks.",
  ], [
    chapter("arrival", "Harbor Welcome", "water, boats, hello", [
      ["Woda", "Water", "The word you need near the sea.", "Woda jest zimna.", "Water changes to wodę after poproszę."],
      ["Morze", "Sea", "The Baltic Sea is Bałtyk.", "Lubię morze.", "Rz sounds like the 's' in measure."],
      ["Statek", "Ship", "Useful around docks and cruises.", "To jest duży statek.", "St starts cleanly, like in English."],
      ["Łódź", "Boat", "A smaller boat or the city Łódź.", "Mała łódź płynie.", "Ł sounds like English w."],
      ["Witaj", "Welcome", "A warm way to greet someone.", "Witaj w Gdańsku.", "Friendly but a little formal."],
      ["Cześć", "Hi", "Casual hello or bye.", "Cześć, jak się masz?", "Great for friends."],
      ["Port", "Port", "Easy waterfront cognate.", "Port jest blisko.", "Short and crisp."],
      ["Ryba", "Fish", "A food word for the coast.", "Ryba jest dobra.", "Y is a short central vowel."],
      ["Plaża", "Beach", "Where you go by the sea.", "Idziemy na plażę.", "Ż sounds like the 's' in measure."],
      ["Latarnia", "Lighthouse", "A coastal landmark.", "Widzę latarnię.", "Ń adds a soft ny sound."],
    ]),
    chapter("old-town", "Old Town Clues", "amber, streets, photos", [
      ["Bursztyn", "Amber", "Gdańsk is famous for it.", "Bursztyn jest piękny.", "Sz sounds like sh."],
      ["Brama", "Gate", "Old city gates appear everywhere.", "To jest stara brama.", "A practical sightseeing word."],
      ["Ulica", "Street", "Useful for navigation.", "To jest długa ulica.", "C before a sounds like ts."],
      ["Zdjęcie", "Photo", "What tourists take.", "Robię zdjęcie.", "Dź is a soft j-like sound."],
      ["Mapa", "Map", "You need one in the old town.", "Mam mapę.", "Final ę is subtle."],
      ["Most", "Bridge", "Common on river walks.", "Most jest stary.", "Short and useful."],
      ["Sklep", "Shop", "For amber and souvenirs.", "Sklep jest otwarty.", "A high-frequency travel word."],
      ["Piękny", "Beautiful", "A city compliment.", "Gdańsk jest piękny.", "Ę has a nasal quality."],
    ]),
  ]),
  location("torun", "Toruń", "Gingerbread Astronomy", "Kuyavia-Pomerania", "A medieval Vistula stop with Copernicus, brick towers, gingerbread, and river travel words.", "/assets/chapters/torun.png", <ShipWheel />, 45.2, 33.1, [
    "Known for Nicolaus Copernicus, gothic brick old town, and pierniki gingerbread.",
    "The Vistula riverside makes Toruń a strong inland stop between Gdańsk and central Poland.",
  ], [
    chapter("old-town", "Copernicus Old Town", "astronomy, river, gingerbread", [
      ["Piernik", "Gingerbread", "Toruń is famous for it.", "Piernik jest słodki.", "A recognizable city word."],
      ["Rzeka", "River", "The Vistula runs by Toruń.", "Rzeka jest szeroka.", "Rz appears again."],
      ["Wisła", "Vistula", "Poland's major river.", "Wisła płynie przez Toruń.", "Ł sounds like w."],
      ["Gwiazda", "Star", "Copernicus and astronomy.", "Widzę gwiazdę.", "A useful sky word."],
      ["Niebo", "Sky", "Astronomy vocabulary.", "Niebo jest ciemne.", "Nie sounds like nyeh."],
      ["Cegła", "Brick", "Old gothic buildings.", "Cegła jest czerwona.", "A distinctive old-town word."],
      ["Wieża", "Tower", "Toruń has brick towers.", "Wieża jest wysoka.", "Ż sounds like measure."],
      ["Słodki", "Sweet", "For gingerbread.", "Piernik jest słodki.", "Ł sounds like w."],
    ]),
  ]),
  location("szczecin", "Szczecin", "Oder Harbor", "West Pomerania", "A western port city chapter with river words, ships, terraces, and direction practice.", "/assets/chapters/szczecin.png", <Anchor />, 8.9, 26.7, [
    "Recognizable for Wały Chrobrego terraces over the Oder River.",
    "A major city near the German border with a strong port identity.",
  ], [
    chapter("oder", "River Port", "river, harbor, directions", [
      ["Rzeka", "River", "The Oder runs through Szczecin.", "Rzeka jest szeroka.", "Rz appears again."],
      ["Port", "Port", "Szczecin is a port city.", "Port pracuje nocą.", "Looks like English port."],
      ["Taras", "Terrace", "Wały Chrobrego has terraces.", "Taras jest wysoki.", "A landmark word."],
      ["Granica", "Border", "Szczecin is close to Germany.", "Granica jest blisko.", "C sounds like ts."],
      ["Zachód", "West", "This city is in western Poland.", "Szczecin jest na zachodzie.", "Ó sounds like u."],
      ["Północ", "North", "Direction practice.", "Jedziemy na północ.", "Ł sounds like w."],
      ["Statek", "Ship", "Harbor vocabulary.", "Statek płynie.", "Useful from Gdańsk too."],
      ["Szeroki", "Wide", "For rivers and streets.", "Most jest szeroki.", "Sz is sh."],
    ]),
  ]),
  location("poznan", "Poznań", "Market Goats", "Greater Poland", "Market square, food, meetings, and city-center phrases around Poznań's famous town hall goats.", "/assets/chapters/poznan.png", <Landmark />, 30.2, 42.5, [
    "Famous for the mechanical goats on the town hall clock.",
    "Stary Rynek and rogale świętomarcińskie are Poznań classics.",
  ], [
    chapter("market", "Old Market", "market, meeting, food", [
      ["Rynek", "Market square", "A central Polish city word.", "Rynek jest kolorowy.", "Many cities have a Rynek."],
      ["Koziołki", "Little goats", "Poznań's famous clock goats.", "Koziołki są znane.", "A city-specific plural."],
      ["Rogal", "Croissant", "Poznań is known for special rogale.", "Rogal jest słodki.", "Food words stick well."],
      ["Spotkanie", "Meeting", "Useful in a city square.", "Mam spotkanie.", "Long but common."],
      ["Czekam", "I am waiting", "For meeting people.", "Czekam przy rynku.", "Cz sounds like ch."],
      ["Kolorowy", "Colorful", "Market buildings are colorful.", "Rynek jest kolorowy.", "Useful adjective."],
      ["Ratusz", "Town hall", "The famous goat clock is there.", "Ratusz jest stary.", "Sz sounds like sh."],
      ["Smaczny", "Tasty", "Use for food.", "Rogal jest smaczny.", "Cz again sounds like ch."],
    ]),
    chapter("people", "Meeting Friends", "people, time, plans", [
      ["Przyjaciel", "Friend", "Someone you meet.", "To jest mój przyjaciel.", "Long but common."],
      ["Godzina", "Hour", "For meeting times.", "Która godzina?", "A key phrase starter."],
      ["Teraz", "Now", "Time word.", "Idziemy teraz.", "Short and useful."],
      ["Później", "Later", "Planning word.", "Do zobaczenia później.", "Ó sounds like u."],
      ["Razem", "Together", "Group plans.", "Idziemy razem.", "Easy rhythm."],
      ["Miasto", "City", "General travel word.", "Poznań to duże miasto.", "Ś is soft."],
      ["Bardzo", "Very", "A booster word.", "Bardzo dobrze.", "High-frequency."],
      ["Dobrze", "Good / well", "Core response word.", "Dobrze, chodźmy.", "Useful everywhere."],
    ]),
  ]),
  location("lodz", "Łódź", "Film City Factory", "Central Poland", "A famous creative-industrial stop with Piotrkowska Street, Manufaktura, film culture, and factory-city words.", "/assets/chapters/lodz.png", <BookOpenText />, 52.9, 52.4, [
    "Known for Piotrkowska Street, Manufaktura, textile factories, murals, and Poland's famous film-school culture.",
    "It fits the campaign route naturally between Poznań and Warszawa while adding a major recognizable city.",
  ], [
    chapter("film-city", "Piotrkowska Walk", "film, factory, street life", [
      ["Ulica", "Street", "Piotrkowska is one of Łódź's best-known streets.", "Ulica jest długa.", "C before a sounds like ts."],
      ["Fabryka", "Factory", "Łódź is famous for textile factories.", "Stara fabryka jest duża.", "A key city-history word."],
      ["Film", "Film", "Łódź is known for film culture.", "Lubię polski film.", "Easy cognate."],
      ["Kino", "Cinema", "A film-city word.", "Idziemy do kina.", "Very practical."],
      ["Mur", "Wall", "For murals and old factory walls.", "Mur jest kolorowy.", "Short and visual."],
      ["Czerwony", "Red", "Red brick factory color.", "Budynek jest czerwony.", "Cz sounds like ch."],
      ["Spacer", "Walk", "What you do on Piotrkowska.", "Idziemy na spacer.", "Useful city phrase."],
      ["Kreatywny", "Creative", "Modern Łódź identity.", "To kreatywne miasto.", "A portfolio-friendly word."],
    ]),
  ]),
  location("warsaw", "Warszawa", "Capital Streets", "Mazovia", "The capital chapter: trams, metro, tickets, museums, cafes, and practical city Polish.", "/assets/chapters/warsaw.png", <Landmark />, 66.9, 45.2, [
    "Poland's capital, known for the Royal Castle, Old Town, and Palace of Culture and Science.",
    "The city has trams, metro lines, museums, and a fast urban pace.",
  ], [
    chapter("transit", "Metro Run", "tickets, metro, stations", [
      ["Bilet", "Ticket", "Needed for transport and museums.", "Jeden bilet, proszę.", "Stress the first syllable."],
      ["Tramwaj", "Tram", "Warsaw has many tram lines.", "Tramwaj jedzie szybko.", "W sounds like v."],
      ["Metro", "Subway", "Warsaw has the metro.", "Metro jest tutaj.", "Looks familiar."],
      ["Dworzec", "Station", "For bus or train stations.", "Gdzie jest dworzec?", "Very useful."],
      ["Przystanek", "Stop", "Bus or tram stop.", "To jest mój przystanek.", "Prz clusters are common."],
      ["Prawo", "Right", "Direction word.", "Proszę w prawo.", "A clear direction."],
      ["Lewo", "Left", "Direction word.", "Proszę w lewo.", "Pair with prawo."],
      ["Szybko", "Quickly", "City movement word.", "Idziemy szybko.", "Sz sounds like sh."],
    ]),
    chapter("capital", "Museum Cafe", "polite city basics", [
      ["Muzeum", "Museum", "Common in Warsaw.", "Muzeum jest otwarte.", "Easy cognate."],
      ["Kawa", "Coffee", "Cafe essential.", "Kawa z mlekiem.", "Good daily word."],
      ["Mleko", "Milk", "Useful with coffee.", "Poproszę mleko.", "Say mleh-ko."],
      ["Proszę", "Please", "Also used when giving something.", "Poproszę kawę.", "High-value word."],
      ["Dziękuję", "Thank you", "Everyday thanks.", "Dziękuję bardzo.", "Final ę is subtle."],
      ["Przepraszam", "Excuse me", "For attention or apology.", "Przepraszam, gdzie jest metro?", "Long but essential."],
      ["Centrum", "Center", "City center.", "Jestem w centrum.", "Easy cognate."],
      ["Otwarte", "Open", "For shops and museums.", "Muzeum jest otwarte.", "Very practical."],
    ]),
  ]),
  location("wroclaw", "Wrocław", "Bridges and Dwarfs", "Lower Silesia", "A playful bridge-city stop with market words, colors, questions, and Wrocław's dwarf statues.", "/assets/chapters/wroclaw.png", <Sparkles />, 31.2, 62.4, [
    "Known for many bridges and small dwarf statues around the city.",
    "The colorful market square is one of the most recognizable in Poland.",
  ], [
    chapter("bridges", "Bridge Hunt", "bridges, colors, questions", [
      ["Most", "Bridge", "Wrocław has many bridges.", "Ten most jest stary.", "Short and useful."],
      ["Krasnal", "Dwarf", "Wrocław's famous little statues.", "Widzę krasnala.", "A memorable city word."],
      ["Wyspa", "Island", "Wrocław has river islands.", "Wyspa jest mała.", "Y is short."],
      ["Kolor", "Color", "For buildings.", "Jaki kolor?", "A useful question."],
      ["Czerwony", "Red", "Common color.", "Dom jest czerwony.", "Cz sounds like ch."],
      ["Niebieski", "Blue", "Common color.", "Most jest niebieski.", "Nie sounds like nyeh."],
      ["Gdzie", "Where", "Start travel questions.", "Gdzie jest rynek?", "Gd is quick."],
      ["Tutaj", "Here", "Pointing at a place.", "Jestem tutaj.", "J sounds like y."],
    ]),
  ]),
  location("katowice", "Katowice", "Silesian Beat", "Silesia", "Modern Silesia with Spodek, industry, music, work, trains, and big-city energy.", "/assets/chapters/katowice.png", <Star />, 49.0, 75.4, [
    "Known for Spodek arena and the Silesian Museum zone.",
    "A major city in the Silesian metropolitan area with industrial history.",
  ], [
    chapter("city", "Spodek Night", "music, work, trains", [
      ["Muzyka", "Music", "Katowice is known for events.", "Lubię muzykę.", "A useful culture word."],
      ["Koncert", "Concert", "Spodek hosts big events.", "Koncert jest dziś.", "Easy cognate."],
      ["Praca", "Work", "Industrial city theme.", "Mam pracę.", "Everyday word."],
      ["Pociąg", "Train", "Silesian travel word.", "Pociąg jedzie.", "Ą is nasal."],
      ["Dworzec", "Station", "Useful for arrival.", "Dworzec jest blisko.", "Travel staple."],
      ["Światło", "Light", "City lights.", "Widzę światło.", "Ś is soft."],
      ["Głośno", "Loud", "Concert word.", "Tu jest głośno.", "Ł sounds like w."],
      ["Nowoczesny", "Modern", "Modern city word.", "Katowice są nowoczesne.", "Long adjective."],
    ]),
    chapter("silesia", "Silesian Day", "people, food, rhythm", [
      ["Region", "Region", "Silesia is a region.", "To ważny region.", "Easy cognate."],
      ["Kopalnia", "Mine", "Industrial-history word.", "Kopalnia jest stara.", "A Silesian context word."],
      ["Mieszkanie", "Apartment", "Urban life.", "Mam mieszkanie.", "Useful practical word."],
      ["Tłum", "Crowd", "Big event word.", "Tłum jest duży.", "Ł sounds like w."],
      ["Obiad", "Lunch / dinner", "Main meal.", "Obiad jest dobry.", "Often eaten earlier."],
      ["Dziś", "Today", "Planning word.", "Dziś idziemy.", "Ś is soft."],
      ["Noc", "Night", "Events happen then.", "To długa noc.", "Short and useful."],
      ["Energia", "Energy", "City feeling.", "Miasto ma energię.", "Looks familiar."],
    ]),
  ]),
  location("krakow", "Kraków", "Castle Legends", "Lesser Poland", "Wawel Castle, dragons, old town evenings, restaurants, history, and polite travel Polish.", "/assets/chapters/krakow.png", <Castle />, 57.3, 78.5, [
    "Known for Wawel Castle, the dragon legend, and the Main Market Square.",
    "One of Poland's best-known historic cities and a major visitor destination.",
  ], [
    chapter("wawel", "Dragon Castle", "history, legends, old town", [
      ["Zamek", "Castle", "Wawel Castle is famous.", "Zamek jest duży.", "Z starts like zoo."],
      ["Smok", "Dragon", "A Kraków legend.", "Smok mieszka pod zamkiem.", "Easy story word."],
      ["Historia", "History", "Museum and city word.", "Lubię historię.", "Looks familiar."],
      ["Wieża", "Tower", "Old town landmark.", "Wieża jest wysoka.", "Ż sounds like measure."],
      ["Kościół", "Church", "Historic city word.", "Kościół jest piękny.", "Ś and ó practice."],
      ["Stary", "Old", "Old Town phrase.", "To jest stary dom.", "Core adjective."],
      ["Piękny", "Beautiful", "Useful for Kraków.", "Kraków jest piękny.", "Ę has nasal quality."],
      ["Rynek", "Market square", "Kraków's main square.", "Rynek jest duży.", "High-value travel word."],
    ]),
    chapter("evening", "Evening Table", "food and polite phrases", [
      ["Pierogi", "Dumplings", "Famous Polish dish.", "Pierogi ruskie, proszę.", "Final i sounds like ee."],
      ["Restauracja", "Restaurant", "Useful in old town.", "Gdzie jest restauracja?", "Long but transparent."],
      ["Dobry wieczór", "Good evening", "Use after daytime.", "Dobry wieczór! Jak się masz?", "Wieczór means evening."],
      ["Dobranoc", "Good night", "Use when leaving for bed.", "Dobranoc, do jutra.", "Noc means night."],
      ["Poproszę", "I would like", "Ordering word.", "Poproszę pierogi.", "Extremely useful."],
      ["Jutro", "Tomorrow", "Planning word.", "Do zobaczenia jutro.", "Common in farewells."],
      ["Przy stole", "At the table", "Restaurant phrase.", "Siedzimy przy stole.", "Stół is table."],
      ["Rachunek", "Bill", "Restaurant ending.", "Rachunek, proszę.", "Use politely."],
    ]),
  ]),
  location("zakopane", "Zakopane", "Tatra Finale", "Tatra mountains", "The final mountain route: trails, snow, lodging, weather, food, safety, and the last Polish quest test.", "/assets/chapters/zakopane.png", <Mountain />, 57.3, 90.3, [
    "Famous for the Tatra Mountains, Krupówki street, and highlander culture.",
    "A classic ending point for a Poland travel route because it sits near the southern mountain border.",
  ], [
    chapter("trail", "Tatra Trail", "mountains, weather, safety", [
      ["Góra", "Mountain", "Essential in Zakopane.", "Ta góra jest wysoka.", "Ó sounds like u."],
      ["Śnieg", "Snow", "Weather and winter word.", "Pada śnieg.", "Ś is soft."],
      ["Szlak", "Trail", "Used for hiking routes.", "Szlak jest długi.", "Sz sounds like sh."],
      ["Las", "Forest", "Common around trails.", "Las jest cichy.", "Short and useful."],
      ["Zimno", "Cold", "Mountain weather word.", "Jest zimno.", "Very practical."],
      ["Ciepło", "Warm", "Opposite of cold.", "W domu jest ciepło.", "Cie sounds like cheh."],
      ["Pomoc", "Help", "Important safety word.", "Potrzebuję pomocy.", "Emergency value."],
      ["Daleko", "Far", "Distance word.", "To jest daleko.", "Pair with blisko."],
    ]),
    chapter("finale", "Highlander Finale", "food, lodging, final review", [
      ["Pokój", "Room", "For lodging.", "Mam pokój.", "Ó sounds like u."],
      ["Nocleg", "Accommodation", "A place to sleep.", "Szukam noclegu.", "Useful for travel."],
      ["Herbata", "Tea", "Warm mountain drink.", "Herbata jest gorąca.", "H is pronounced."],
      ["Ser", "Cheese", "Highlander cheese is famous.", "Ser jest słony.", "Short food word."],
      ["Widok", "View", "Mountain reward.", "Widok jest piękny.", "Easy to use."],
      ["Rano", "Morning", "Trail planning word.", "Idziemy rano.", "Simple time word."],
      ["Zmęczony", "Tired", "After hiking.", "Jestem zmęczony.", "Cz sounds like ch."],
      ["Koniec", "End", "Final chapter word.", "To koniec trasy.", "A satisfying finale word."],
    ]),
    chapter("summit", "Summit Review", "final travel challenge", [
      ["Cel", "Goal", "The end of the route.", "To jest mój cel.", "Short final word."],
      ["Droga", "Road / way", "How you travelled through Poland.", "Droga jest długa.", "Useful in many contexts."],
      ["Pamiątka", "Souvenir", "What you bring home.", "Kupuję pamiątkę.", "Ą is nasal."],
      ["Ognisko", "Campfire", "Mountain evening image.", "Ognisko jest ciepłe.", "A vivid final word."],
      ["Góralski", "Highlander", "Zakopane culture word.", "To jest góralska muzyka.", "Ó sounds like u."],
      ["Gratulacje", "Congratulations", "Final reward phrase.", "Gratulacje, to koniec!", "A celebratory cognate."],
      ["Umiem", "I can", "A learner confidence phrase.", "Umiem mówić po polsku.", "Great portfolio-game payoff."],
      ["Podróż", "Journey", "The whole campaign.", "To była długa podróż.", "Ż sounds like measure."],
    ]),
  ]),
];

function location(
  id: string,
  city: string,
  title: string,
  region: string,
  description: string,
  background: string,
  icon: React.ReactNode,
  x: number,
  y: number,
  facts: string[],
  chapters: LocationChapter[],
): Location {
  return { id, city, title, region, description, background, icon, x, y, facts, chapters };
}

function chapter(id: string, title: string, focus: string, rows: Array<[string, string, string, string, string]>): LocationChapter {
  return {
    id,
    title,
    focus,
    cards: rows.map(([polish, english, hint, example, note]) => ({
      id: `${id}-${polish.toLowerCase().replace(/\s+/g, "-")}`,
      category: focus,
      polish,
      english,
      hint,
      example,
      note,
    })),
  };
}

function allCards() {
  return locations.flatMap((place) => place.chapters.flatMap((item) => item.cards));
}

function shuffle<T>(items: T[]) {
  return [...items].sort(() => Math.random() - 0.5);
}

function speakPolish(text: string) {
  if (!("speechSynthesis" in window)) return;
  window.speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = "pl-PL";
  utterance.rate = 0.82;
  window.speechSynthesis.speak(utterance);
}

function defaultProgress(): SavedProgress {
  return {
    xp: 0,
    totalScore: 0,
    bestStreak: 0,
    selectedLocationId: locations[0].id,
    selectedChapterId: locations[0].chapters[0].id,
    difficulty: "normal",
    completedChapters: {},
    masteredCards: {},
    failedRuns: {},
  };
}

function loadProgress() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? { ...defaultProgress(), ...JSON.parse(raw) } : defaultProgress();
  } catch {
    return defaultProgress();
  }
}

function xpForLevel(level: number) {
  return 260 + level * 110;
}

function levelState(totalXp: number) {
  let level = 1;
  let xp = totalXp;
  while (xp >= xpForLevel(level)) {
    xp -= xpForLevel(level);
    level += 1;
  }
  return { level, currentXp: xp, nextXp: xpForLevel(level), progress: Math.round((xp / xpForLevel(level)) * 100) };
}

function isLocationComplete(place: Location, progress: SavedProgress) {
  const completed = progress.completedChapters[place.id] ?? [];
  return place.chapters.every((item) => completed.includes(item.id));
}

function isLocationUnlocked(index: number, progress: SavedProgress) {
  if (index === 0) return true;
  return isLocationComplete(locations[index - 1], progress);
}

function isChapterUnlocked(place: Location, chapterIndex: number, progress: SavedProgress) {
  if (chapterIndex === 0) return true;
  return (progress.completedChapters[place.id] ?? []).includes(place.chapters[chapterIndex - 1].id);
}

function createDeck(chapterData: LocationChapter, difficulty: Difficulty) {
  const runLength = difficultyRules[difficulty].runLength;
  return shuffle(chapterData.cards).slice(0, Math.min(runLength, chapterData.cards.length));
}

function buildOptions(card: Card, chapterData: LocationChapter) {
  const chapterDistractors = chapterData.cards.filter((item) => item.id !== card.id).map((item) => item.polish);
  const globalDistractors = allCards().filter((item) => item.id !== card.id).map((item) => item.polish);
  return shuffle([card.polish, ...shuffle([...chapterDistractors, ...globalDistractors, ...fallbackDistractors]).slice(0, 3)]);
}

function buildMeaningOptions(card: Card, chapterData: LocationChapter) {
  const chapterDistractors = chapterData.cards.filter((item) => item.id !== card.id).map((item) => item.english);
  const globalDistractors = allCards().filter((item) => item.id !== card.id).map((item) => item.english);
  return shuffle([card.english, ...shuffle([...chapterDistractors, ...globalDistractors]).slice(0, 3)]);
}

function createRoundModes(length: number): GameMode[] {
  const openingModes: GameMode[] = ["quiz", "listen", "missing"];
  const modes: GameMode[] = ["quiz", "listen", "missing", "build"];
  return Array.from({ length }, (_, index) => (index === 0 ? shuffle(openingModes)[0] : shuffle(modes)[0]));
}

function phraseWords(text: string) {
  return text.replace(/[.,!?]/g, "").split(/\s+/).filter(Boolean);
}

function normalizePhrase(text: string) {
  return text.toLocaleLowerCase("pl-PL").replace(/[.,!?]/g, "").replace(/\s+/g, " ").trim();
}

function blankPhrase(card: Card) {
  const exact = new RegExp(card.polish.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i");
  const blanked = card.example.replace(exact, "_____");
  return blanked === card.example ? `${card.example}  →  _____ (${card.english})` : blanked;
}

const modeMeta: Record<GameMode, { label: string; instruction: string }> = {
  quiz: { label: "Word Quest", instruction: "Pick the Polish word that matches the meaning." },
  listen: { label: "Listen Lock", instruction: "Listen to the Polish audio and pick the English meaning." },
  missing: { label: "Missing Word", instruction: "Complete the Polish phrase with the right word." },
  build: { label: "Phrase Builder", instruction: "Tap the tiles in order to rebuild the Polish phrase." },
};

function App() {
  const [progress, setProgress] = useState<SavedProgress>(() => loadProgress());
  const [mapPanelOpen, setMapPanelOpen] = useState(() => (typeof window === "undefined" ? true : window.innerWidth > 880));
  const [placePanelOpen, setPlacePanelOpen] = useState(() => (typeof window === "undefined" ? true : window.innerWidth > 880));
  const [rewardPanelOpen, setRewardPanelOpen] = useState(false);
  const [locationId, setLocationId] = useState(() => loadProgress().selectedLocationId);
  const place = locations.find((item) => item.id === locationId) ?? locations[0];
  const [chapterId, setChapterId] = useState(() => loadProgress().selectedChapterId);
  const activeChapter = place.chapters.find((item) => item.id === chapterId) ?? place.chapters[0];
  const [deck, setDeck] = useState(() => createDeck(activeChapter, progress.difficulty));
  const [round, setRound] = useState(0);
  const [runScore, setRunScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [hearts, setHearts] = useState(3);
  const [selected, setSelected] = useState<string | null>(null);
  const [status, setStatus] = useState<RoundStatus>("idle");
  const [roundModes, setRoundModes] = useState<GameMode[]>(() => createRoundModes(createDeck(activeChapter, progress.difficulty).length));
  const [builtWords, setBuiltWords] = useState<string[]>([]);
  const [usedTileIndexes, setUsedTileIndexes] = useState<number[]>([]);
  const [runMastered, setRunMastered] = useState<string[]>([]);
  const [runFinished, setRunFinished] = useState(false);
  const [resetConfirmOpen, setResetConfirmOpen] = useState(false);

  const locationIndex = locations.findIndex((item) => item.id === place.id);
  const chapterIndex = place.chapters.findIndex((item) => item.id === activeChapter.id);
  const level = levelState(progress.xp);
  const current = deck[round] ?? deck[0];
  const mode = roundModes[round] ?? "quiz";
  const options = useMemo(() => (mode === "listen" ? buildMeaningOptions(current, activeChapter) : buildOptions(current, activeChapter)), [current, activeChapter, mode]);
  const phraseTiles = useMemo(() => shuffle(phraseWords(current.example)), [current.id]);
  const availableTiles = phraseTiles.map((word, index) => ({ word, index })).filter((tile) => !usedTileIndexes.includes(tile.index));
  const builtPhrase = builtWords.join(" ");
  const challengePrompt = mode === "listen" ? "Listen first" : mode === "missing" ? blankPhrase(current) : mode === "build" ? current.english : current.english;
  const challengeHint = mode === "build" ? "Build the Polish example phrase from shuffled tiles." : mode === "listen" ? "Use the speaker, then choose the English meaning." : current.hint;
  const gameOver = hearts === 0;
  const answeredCount = round + (status !== "idle" || runFinished ? 1 : 0);
  const runProgress = Math.min(100, Math.round((answeredCount / deck.length) * 100));
  const completedForLocation = progress.completedChapters[place.id] ?? [];
  const masteredForChapter = progress.masteredCards[activeChapter.id] ?? [];
  const chapterMastery = Math.round((masteredForChapter.length / activeChapter.cards.length) * 100);
  const recentCards = activeChapter.cards.filter((item) => masteredForChapter.includes(item.id)).slice(-4);
  const completedLocationCount = locations.filter((item) => isLocationComplete(item, progress)).length;
  const totalMastered = Object.values(progress.masteredCards).reduce((sum, items) => sum + items.length, 0);
  const nextLockedLocation = locations.find((item, index) => !isLocationUnlocked(index, progress));
  const routePoints = locations.map((item) => `${item.x},${item.y}`).join(" ");
  const difficulty = difficultyRules[progress.difficulty];
  const goals = [
    { label: "Coast landing", detail: "Complete Gdańsk", done: isLocationComplete(locations[0], progress) },
    { label: "Half Poland", detail: "Complete 5 locations", done: completedLocationCount >= 5 },
    { label: "Streak boost", detail: "Reach a 6 answer streak", done: progress.bestStreak >= 6 },
    { label: "Word collector", detail: "Master 40 words", done: totalMastered >= 40 },
  ];

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
  }, [progress]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const number = Number(event.key);
      if (mode !== "build" && number >= 1 && number <= options.length && status === "idle" && !runFinished) {
        answer(options[number - 1]);
      }
      if ((event.key === "Enter" || event.key === " " || event.key === "ArrowRight") && status !== "idle" && !gameOver) {
        event.preventDefault();
        nextRound();
      }
      if (event.key.toLowerCase() === "r" && (gameOver || runFinished)) {
        restartRun(place, activeChapter, progress.difficulty);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  });

  function selectLocation(nextPlace: Location) {
    const nextIndex = locations.findIndex((item) => item.id === nextPlace.id);
    if (!isLocationUnlocked(nextIndex, progress)) return;
    const firstPlayable = nextPlace.chapters.find((item, index) => isChapterUnlocked(nextPlace, index, progress)) ?? nextPlace.chapters[0];
    setLocationId(nextPlace.id);
    setChapterId(firstPlayable.id);
    setProgress((value) => ({ ...value, selectedLocationId: nextPlace.id, selectedChapterId: firstPlayable.id }));
    restartRun(nextPlace, firstPlayable, progress.difficulty);
  }

  function selectChapter(nextChapter: LocationChapter, index: number) {
    if (!isChapterUnlocked(place, index, progress)) return;
    setChapterId(nextChapter.id);
    setProgress((value) => ({ ...value, selectedChapterId: nextChapter.id }));
    restartRun(place, nextChapter, progress.difficulty);
  }

  function setDifficulty(nextDifficulty: Difficulty) {
    setProgress((value) => ({ ...value, difficulty: nextDifficulty }));
    restartRun(place, activeChapter, nextDifficulty);
  }

  function resetProgress() {
    const nextProgress = defaultProgress();
    const firstPlace = locations[0];
    const firstChapter = firstPlace.chapters[0];
    setProgress(nextProgress);
    setResetConfirmOpen(false);
    restartRun(firstPlace, firstChapter, nextProgress.difficulty);
  }

  function restartRun(nextPlace = place, nextChapter = activeChapter, nextDifficulty = progress.difficulty) {
    const nextDeck = createDeck(nextChapter, nextDifficulty);
    setDeck(nextDeck);
    setRoundModes(createRoundModes(nextDeck.length));
    setRound(0);
    setRunScore(0);
    setStreak(0);
    setHearts(3);
    setSelected(null);
    setStatus("idle");
    setBuiltWords([]);
    setUsedTileIndexes([]);
    setRunMastered([]);
    setRunFinished(false);
    setLocationId(nextPlace.id);
    setChapterId(nextChapter.id);
  }

  function answer(option: string) {
    if (status !== "idle" || gameOver || runFinished) return;

    setSelected(option);
    const correctAnswer = mode === "listen" ? current.english : mode === "build" ? normalizePhrase(current.example) : current.polish;
    const isCorrect = mode === "build" ? normalizePhrase(option) === correctAnswer : option === correctAnswer;
    setStatus(isCorrect ? "correct" : "wrong");

    if (isCorrect) {
      const nextStreak = streak + 1;
      const earnedScore = Math.round((100 + nextStreak * 22) * difficulty.score);
      const earnedXp = Math.round((28 + nextStreak * 7) * difficulty.xp);
      setStreak(nextStreak);
      setRunScore((value) => value + earnedScore);
      setRunMastered((items) => (items.includes(current.id) ? items : [...items, current.id]));
      setProgress((value) => ({
        ...value,
        xp: value.xp + earnedXp,
        totalScore: value.totalScore + earnedScore,
        bestStreak: Math.max(value.bestStreak, nextStreak),
        masteredCards: {
          ...value.masteredCards,
          [activeChapter.id]: Array.from(new Set([...(value.masteredCards[activeChapter.id] ?? []), current.id])),
        },
      }));
    } else {
      const nextHearts = Math.max(0, hearts - 1);
      setStreak(0);
      setHearts(nextHearts);
      if (nextHearts === 0) {
        setProgress((value) => ({
          ...value,
          failedRuns: { ...value.failedRuns, [place.id]: (value.failedRuns[place.id] ?? 0) + 1 },
        }));
      }
    }
  }

  function nextRound() {
    if (round >= deck.length - 1 || gameOver) {
      finishRun();
      return;
    }
    setStatus("idle");
    setSelected(null);
    setBuiltWords([]);
    setUsedTileIndexes([]);
    setRound((value) => value + 1);
  }

  function addBuildWord(word: string, index: number) {
    if (status !== "idle" || gameOver || runFinished) return;
    setBuiltWords((items) => [...items, word]);
    setUsedTileIndexes((items) => [...items, index]);
  }

  function removeBuildWord() {
    if (status !== "idle") return;
    setBuiltWords((items) => items.slice(0, -1));
    setUsedTileIndexes((items) => items.slice(0, -1));
  }

  function finishRun() {
    if (runFinished || gameOver) return;
    const perfect = runMastered.length === deck.length;
    const clearBonus = Math.round((runMastered.length * 12 + (perfect ? 100 : 0)) * difficulty.xp);
    setProgress((value) => ({
      ...value,
      xp: value.xp + clearBonus,
      totalScore: value.totalScore + clearBonus,
      completedChapters: {
        ...value.completedChapters,
        [place.id]: Array.from(new Set([...(value.completedChapters[place.id] ?? []), activeChapter.id])),
      },
    }));
    setRunFinished(true);
  }

  function nextCampaignStep() {
    const nextChapter = place.chapters[chapterIndex + 1];
    if (nextChapter) {
      selectChapter(nextChapter, chapterIndex + 1);
      return;
    }
    const nextPlace = locations[locationIndex + 1];
    if (nextPlace) selectLocation(nextPlace);
  }

  return (
    <main className="app-shell">
      <section
        className="game-hero"
        aria-label="Polish Quest game"
        style={{ backgroundImage: `linear-gradient(90deg, rgba(4, 11, 19, 0.72), rgba(6, 17, 27, 0.16) 48%, rgba(5, 10, 16, 0.78)), linear-gradient(180deg, rgba(8, 20, 33, 0.12), rgba(5, 9, 14, 0.78)), url(${place.background})` }}
      >
        <div className="skyline" />
        <header className="topbar">
          <div className="brand-lockup" aria-label="Polish Quest">
            <span className="brand-mark"><Shield /></span>
            <div>
              <p className="eyebrow">Learn Poland. Master Polish.</p>
              <h1>Polish Quest</h1>
            </div>
          </div>
          <div className="hud" aria-label="Game stats">
            <Stat icon={<Star />} label="Score" value={runScore.toLocaleString()} />
            <Stat icon={<Flame />} label="Streak" value={`${streak}`} />
            <div className="xp-pill">
              <Award />
              <span>Level {level.level}</span>
              <strong>{level.currentXp}/{level.nextXp} XP</strong>
              <div className="hud-xp-bar" aria-label={`${level.progress}% to next level`}>
                <i style={{ width: `${level.progress}%` }} />
              </div>
            </div>
            <div className="heart-bank" aria-label={`${hearts} lives remaining`}>
              <span>Lives</span>
              {[0, 1, 2].map((heart) => (
                <Heart key={heart} className={heart < hearts ? "heart full" : "heart"} />
              ))}
            </div>
          </div>
        </header>

        <div className="game-grid">
          <aside className="route-panel map-panel" aria-label="Poland campaign map">
            <div className="chapter-preview">
              <img src={place.background} alt="" />
              <div>
                <span>Location {locationIndex + 1} / {locations.length}</span>
                <strong>{place.city}</strong>
                <p>{place.description}</p>
              </div>
            </div>

            <details className="progress-card place-details" open={placePanelOpen} onToggle={(event) => setPlacePanelOpen(event.currentTarget.open)}>
              <summary>
                <BookOpenText />
                <span>{place.title}</span>
              </summary>
              <small>{place.region}</small>
              <div className="fact-list">
                {place.facts.map((fact) => <p key={fact}>{fact}</p>)}
              </div>
              <span>{completedForLocation.length}/{place.chapters.length} local chapters complete</span>
              <div className="meter">
                <span style={{ width: `${Math.round((completedForLocation.length / place.chapters.length) * 100)}%` }} />
              </div>
              <div className="chapter-picker">
                {place.chapters.map((item, index) => {
                  const locked = !isChapterUnlocked(place, index, progress);
                  return (
                    <button
                      key={item.id}
                      className={item.id === activeChapter.id ? "chapter-tab active" : "chapter-tab"}
                      type="button"
                      onClick={() => selectChapter(item, index)}
                      disabled={locked}
                    >
                      {locked ? <Lock /> : <BadgeCheck />}
                      <span>{index + 1}. {item.title}</span>
                    </button>
                  );
                })}
              </div>
            </details>

            <details className="map-details collapse-panel" open={mapPanelOpen} onToggle={(event) => setMapPanelOpen(event.currentTarget.open)}>
              <summary className="map-heading">
                <Compass />
                <div>
                  <strong>Map of Poland</strong>
                  <span>Complete each location to unlock the next stop</span>
                </div>
                <div className="map-summary" aria-label="Current location summary">
                  <strong>{place.city}</strong>
                  <span>{locationIndex + 1}/{locations.length}</span>
                  <span>{completedForLocation.length}/{place.chapters.length} chapters</span>
                  <span>{activeChapter.title}</span>
                </div>
                <span className="collapse-toggle">{mapPanelOpen ? "Hide" : "Show"}</span>
              </summary>
              <div className="map-body">
                <div className="poland-map">
                  <svg className="poland-shape" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
                    <path d="M47.30 87.05 L46.90 84.61 L45.37 83.91 L44.84 80.94 L42.44 80.93 L39.84 78.79 L40.11 79.46 L38.37 79.91 L36.52 77.87 L36.13 76.99 L37.55 76.16 L37.19 74.72 L34.65 75.80 L32.52 73.68 L29.87 72.84 L30.97 76.14 L27.79 78.08 L24.94 73.81 L23.64 73.25 L25.68 70.77 L24.83 69.59 L21.69 70.21 L21.60 69.06 L20.49 69.11 L19.99 68.07 L16.07 67.57 L15.29 64.84 L14.17 63.93 L12.52 64.22 L12.71 66.28 L11.17 66.29 L13.04 59.92 L12.38 57.19 L10.26 55.94 L10.47 53.97 L9.15 51.73 L10.73 47.53 L8.79 42.82 L9.68 39.82 L5.00 35.61 L7.85 29.43 L6.26 22.53 L6.53 21.77 L9.19 24.09 L8.78 22.47 L9.55 20.20 L9.16 20.79 L7.77 19.36 L6.75 20.71 L5.46 19.35 L20.59 14.06 L23.46 13.86 L23.79 13.30 L23.09 13.44 L24.76 12.52 L26.97 9.33 L38.79 5.22 L42.66 5.00 L46.57 7.28 L47.32 8.62 L43.67 5.87 L45.10 11.23 L47.78 12.52 L52.19 12.09 L54.28 10.88 L82.02 12.63 L83.27 11.74 L84.40 12.03 L85.18 13.37 L88.76 15.52 L90.04 23.90 L92.76 30.97 L92.89 37.93 L88.26 40.86 L86.22 44.25 L90.46 47.41 L89.51 53.96 L91.00 57.88 L90.44 59.42 L95.00 66.32 L93.33 67.07 L94.69 69.81 L93.55 73.27 L90.86 73.84 L81.73 86.17 L81.87 92.42 L83.41 93.60 L83.43 95.00 L76.11 91.87 L75.11 89.81 L72.17 88.34 L67.38 88.45 L67.42 89.41 L66.04 90.44 L63.98 88.74 L60.64 88.88 L59.00 90.15 L58.24 92.24 L57.23 91.44 L55.63 91.92 L55.71 88.85 L54.43 88.72 L52.91 85.70 L50.90 87.10 L50.07 88.84 L48.46 88.91 L48.45 87.32 L47.30 87.05 Z" />
                  </svg>
                  <svg className="route-svg" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
                    <polyline points={routePoints} />
                  </svg>
                  {locations.map((item, index) => {
                    const locked = !isLocationUnlocked(index, progress);
                    const complete = isLocationComplete(item, progress);
                    return (
                      <button
                        key={item.id}
                        className={["city-node", item.id === place.id ? "active" : "", complete ? "completed" : "", locked ? "locked" : ""].join(" ")}
                        type="button"
                        data-city={item.city}
                        style={{ left: `${item.x}%`, top: `${item.y}%` }}
                        onClick={() => selectLocation(item)}
                        disabled={locked}
                        aria-label={`${item.city}, ${locked ? "locked" : complete ? "complete" : "available"}`}
                      >
                        <span>{locked ? <Lock /> : item.icon}</span>
                        <strong>{index + 1}</strong>
                      </button>
                    );
                  })}
                </div>
              </div>
            </details>
          </aside>

          <section className="challenge-card" data-mode={mode} aria-live="polite">
            <span className="clipboard-clip" aria-hidden="true" />
            <div className="challenge-topline">
              <span>{activeChapter.title}</span>
              <span>{place.city} · Card {Math.min(round + 1, deck.length)} / {deck.length}</span>
            </div>
            <div className="mode-badge">{modeMeta[mode].label}</div>

            <div className="polish-word">
              <p>{mode === "quiz" ? activeChapter.focus : modeMeta[mode].instruction}</p>
              <button className="speak-button" type="button" onClick={() => speakPolish(current.polish)} aria-label={`Hear ${current.polish} pronounced`}>
                <Volume2 />
              </button>
              <strong>{challengePrompt}</strong>
              <span>{challengeHint}</span>
            </div>

            {mode === "build" ? (
              <div className="phrase-builder">
                <div className="built-phrase" aria-label="Built phrase">
                  {builtWords.length ? builtPhrase : "Tap tiles to build the phrase"}
                </div>
                <div className="tile-row">
                  {availableTiles.map((tile) => (
                    <button className="word-tile" type="button" key={`${tile.word}-${tile.index}`} onClick={() => addBuildWord(tile.word, tile.index)}>
                      {tile.word}
                    </button>
                  ))}
                </div>
                <div className="builder-actions">
                  <button className="secondary-action compact-action" type="button" onClick={removeBuildWord} disabled={!builtWords.length || status !== "idle"}>
                    Undo
                  </button>
                  <button className="primary-action compact-action" type="button" onClick={() => answer(builtPhrase)} disabled={builtWords.length !== phraseTiles.length || status !== "idle"}>
                    Check phrase
                  </button>
                </div>
              </div>
            ) : (
              <div className="answer-grid">
                {options.map((option, index) => {
                  const isSelected = selected === option;
                  const correctOption = mode === "listen" ? current.english : current.polish;
                  const isCorrect = option === correctOption;
                  const className =
                    status === "idle"
                      ? "answer-button"
                      : isCorrect
                        ? "answer-button correct"
                        : isSelected
                          ? "answer-button wrong"
                          : "answer-button muted";

                  return (
                    <button className={className} type="button" key={option} onClick={() => answer(option)} disabled={status !== "idle" || gameOver || runFinished}>
                      <span>{answerNumbers[index]}</span>
                      <strong>{option}</strong>
                    </button>
                  );
                })}
              </div>
            )}

            <div className={`feedback ${status}`}>
              {status === "idle" && (
                <>
                  <BookOpenText />
                  <span>Use 1-4 to answer. Press Enter, Space, or → for next.</span>
                </>
              )}
              {status === "correct" && (
                <>
                  <BadgeCheck />
                  <span>Świetnie. Streak XP boosted by {difficulty.label} mode.</span>
                </>
              )}
              {status === "wrong" && (
                <>
                  <Sparkles />
                  <span>{hearts <= 1 ? "Last life lost. Retry this location." : `Close. The answer is ${mode === "listen" ? current.english : mode === "build" ? current.example : current.polish}. Tip: ${current.note}`}</span>
                </>
              )}
            </div>

            <div className="challenge-actions">
              <button className="secondary-action" type="button" onClick={() => speakPolish(current.example)}>
                Hear example
              </button>
              <button className="primary-action" type="button" onClick={nextRound} disabled={status === "idle" || runFinished || gameOver}>
                {round >= deck.length - 1 ? "Finish" : "Dalej"}
                <ChevronRight />
              </button>
            </div>

            <div className="phrase-strip">
              <span>Use it in a phrase</span>
              <strong>{current.example}</strong>
              <small>{current.english} · {current.note}</small>
            </div>
          </section>

          <details className="reward-panel" aria-label="Explorer log" open={rewardPanelOpen} onToggle={(event) => setRewardPanelOpen(event.currentTarget.open)}>
            <summary className="panel-heading">
              <Sparkles />
              <span>{status === "correct" ? "Świetnie!" : "Explorer Log"}</span>
              <div className="log-summary" aria-label="Explorer log summary">
                <strong>Lv {level.level}</strong>
                <span>{level.progress}% XP</span>
                <span>{masteredForChapter.length}/{activeChapter.cards.length} words</span>
                <span>{progress.bestStreak} best</span>
                <span>{progress.failedRuns[place.id] ?? 0} fails</span>
              </div>
              <span className="collapse-toggle">{rewardPanelOpen ? "Hide" : "Show"}</span>
            </summary>
            <div className="reward-body">
              <div className="combo-card">
                <span>Level {level.level}</span>
                <strong>{level.progress}%</strong>
                <p>{progress.xp.toLocaleString()} total XP · best streak {progress.bestStreak}</p>
                <div className="meter xp-meter">
                  <span style={{ width: `${level.progress}%` }} />
                </div>
              </div>
              <div className="difficulty-card">
                <span>Difficulty</span>
                <div className="difficulty-options">
                  {(["easy", "normal", "hard"] as Difficulty[]).map((item) => (
                    <button key={item} className={item === progress.difficulty ? "difficulty active" : "difficulty"} type="button" onClick={() => setDifficulty(item)}>
                      {difficultyRules[item].label}
                    </button>
                  ))}
                </div>
                <small>{difficulty.detail}</small>
              </div>
              <div className="reset-progress-card">
                <div>
                  <span>Demo controls</span>
                  <strong>Saved route progress</strong>
                  <small>Clear XP, unlocks, mastered words, fail counts, and return to Gdańsk.</small>
                </div>
                <button className="secondary-action compact-action reset-action" type="button" onClick={() => setResetConfirmOpen(true)}>
                  <Trash2 />
                  Reset progress
                </button>
                {resetConfirmOpen && (
                  <div className="reset-confirm" role="alertdialog" aria-label="Confirm progress reset">
                    <p>Clear saved progress for this browser?</p>
                    <div>
                      <button className="secondary-action compact-action" type="button" onClick={() => setResetConfirmOpen(false)}>
                        Keep progress
                      </button>
                      <button className="danger-action compact-action" type="button" onClick={resetProgress}>
                        Confirm reset
                      </button>
                    </div>
                  </div>
                )}
              </div>
              <div className="unlock-ticket">
                <span>Current chapter</span>
                <strong>{activeChapter.title}</strong>
                <small>{nextLockedLocation ? `Next locked: ${nextLockedLocation.city}` : "Final route open"}</small>
              </div>
              <div className="chapter-stats">
                <article><span>Run</span><strong>{runProgress}%</strong></article>
                <article><span>Fails</span><strong>{progress.failedRuns[place.id] ?? 0}</strong></article>
                <article><span>Words</span><strong>{masteredForChapter.length}/{activeChapter.cards.length}</strong></article>
              </div>
              <div className="goal-list" aria-label="Travel goals">
                {goals.map((goal) => (
                  <article className={goal.done ? "goal done" : "goal"} key={goal.label}>
                    <BadgeCheck />
                    <div>
                      <strong>{goal.label}</strong>
                      <span>{goal.detail}</span>
                    </div>
                  </article>
                ))}
              </div>
              <div className="vault-list">
                {(recentCards.length ? recentCards : activeChapter.cards.slice(0, 4)).map((item) => (
                  <article className={masteredForChapter.includes(item.id) ? "vault-item unlocked" : "vault-item"} key={item.id}>
                    <span>{item.polish}</span>
                    <small>{masteredForChapter.includes(item.id) ? item.english : "Locked"}</small>
                  </article>
                ))}
              </div>
            </div>
          </details>
        </div>

        {(gameOver || runFinished) && (
          <div className="end-state" role="dialog" aria-modal="true" aria-labelledby="end-title">
            <div>
              <p className="eyebrow">{runFinished ? `${place.city} logged` : "Route failed"}</p>
              <h2 id="end-title">{runFinished ? "Chapter complete." : "Three lives lost."}</h2>
              <p>
                {runFinished
                  ? `Run score: ${runScore.toLocaleString()}. Completing every chapter in ${place.city} unlocks the next location.`
                  : `Retry ${place.city}. Failed runs do not unlock the next location.`}
              </p>
              <div className="end-actions">
                <button className="secondary-action" type="button" onClick={() => restartRun(place, activeChapter, progress.difficulty)}>
                  <RotateCcw />
                  Retry chapter
                </button>
                {runFinished && (
                  <button className="primary-action" type="button" onClick={nextCampaignStep}>
                    <MapPin />
                    Next step
                  </button>
                )}
              </div>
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
