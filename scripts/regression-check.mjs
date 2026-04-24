import { spawn } from "node:child_process";

const chromePath = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
const port = 9333;
const appUrl = `http://127.0.0.1:${process.env.PORT || 5173}/`;

const chrome = spawn(chromePath, [
  "--headless=new",
  "--disable-gpu",
  "--no-sandbox",
  "--disable-background-networking",
  "--disable-component-update",
  "--disable-sync",
  "--disable-features=OptimizationHints,MediaRouter",
  `--user-data-dir=/tmp/polish-quest-regression-${Date.now()}`,
  `--remote-debugging-port=${port}`,
  "--window-size=2048,1234",
  appUrl,
], { stdio: "ignore" });

try {
  const tab = await waitForTab();
  const ws = new WebSocket(tab.webSocketDebuggerUrl);
  await once(ws, "open");

  await send(ws, "Runtime.enable");
  await send(ws, "Page.enable");
  await send(ws, "Page.reload", { ignoreCache: true });
  await delay(900);

  await assertChapterMap(ws);
  await assertXpHudPresentation(ws);
  await assertMapCollapseSummary(ws);
  await assertSidebarPanelOrder(ws);
  await assertExplorerLogStableToggle(ws);
  await assertProgressResetConfirmation(ws);
  await assertMiniGameVariation(ws);
  await assertNumericAnswerBadges(ws);
  await assertEnterAdvances(ws);
  await assertTextContained(ws);
  await assertMobileLayout(ws);

  ws.close();
  console.log("Regression checks passed.");
} finally {
  chrome.kill();
}

async function assertXpHudPresentation(ws) {
  const xp = await value(ws, `(() => {
    const pill = document.querySelector(".xp-pill");
    const icon = document.querySelector(".xp-pill svg");
    const value = document.querySelector(".xp-pill strong");
    const label = document.querySelector(".xp-pill span");
    const bar = document.querySelector(".hud-xp-bar");
    const pillRect = pill?.getBoundingClientRect();
    const valueRect = value?.getBoundingClientRect();
    const barRect = bar?.getBoundingClientRect();

    return {
      iconWidth: icon ? parseFloat(getComputedStyle(icon).width) : 0,
      valueFontSize: value ? parseFloat(getComputedStyle(value).fontSize) : 0,
      labelText: label?.textContent?.trim(),
      barBelowValue: !!valueRect && !!barRect && barRect.top > valueRect.bottom - 2,
      pillHeight: pillRect?.height ?? 0,
    };
  })()`);

  if (xp.iconWidth > 30 || xp.valueFontSize > 18 || !xp.barBelowValue || xp.pillHeight > 68) {
    throw new Error(`Expected compact XP HUD presentation: ${JSON.stringify(xp)}`);
  }
}

async function assertMapCollapseSummary(ws) {
  const before = await value(ws, `(() => ({
    livesLabel: document.querySelector(".heart-bank span")?.textContent?.trim(),
    mapOpen: document.querySelector(".map-details")?.hasAttribute("open"),
    summary: document.querySelector(".map-summary")?.textContent?.trim(),
  }))()`);

  if (before.livesLabel !== "Lives") {
    throw new Error(`Expected HUD label to use Lives: ${JSON.stringify(before)}`);
  }
  if (!before.mapOpen || !before.summary) {
    throw new Error(`Expected collapsible map summary to start open and populated: ${JSON.stringify(before)}`);
  }

  await send(ws, "Runtime.evaluate", { expression: `document.querySelector(".map-details summary")?.click()` });
  await delay(150);
  const after = await value(ws, `(() => ({
    mapOpen: document.querySelector(".map-details")?.hasAttribute("open"),
    summary: document.querySelector(".map-summary")?.textContent?.trim(),
    mapVisible: (() => {
      const rect = document.querySelector(".poland-map")?.getBoundingClientRect();
      return !!rect && rect.width > 0 && rect.height > 0;
    })(),
  }))()`);

  if (after.mapOpen || !after.summary || after.mapVisible) {
    throw new Error(`Expected map to collapse while preserving summary: ${JSON.stringify(after)}`);
  }

  await send(ws, "Runtime.evaluate", { expression: `document.querySelector(".map-details summary")?.click()` });
  await delay(150);
}

async function assertSidebarPanelOrder(ws) {
  const sidebar = await value(ws, `(() => {
    const route = document.querySelector(".route-panel");
    const children = [...route.children].map((child) => child.className);
    const mapToggle = document.querySelector(".map-details .collapse-toggle")?.textContent?.trim();
    const logToggle = document.querySelector(".reward-panel .collapse-toggle")?.textContent?.trim();

    return {
      children,
      locationTitle: document.querySelector(".chapter-preview strong")?.textContent?.trim(),
      placeTitle: document.querySelector(".place-details summary span")?.textContent?.trim(),
      mapTitle: document.querySelector(".map-details summary strong")?.textContent?.trim(),
      mapToggle,
      logToggle,
    };
  })()`);

  if (!sidebar.children[0]?.includes("chapter-preview") || !sidebar.children[1]?.includes("place-details") || !sidebar.children[2]?.includes("map-details")) {
    throw new Error(`Expected sidebar order to be location, place details, map: ${JSON.stringify(sidebar)}`);
  }
  if (sidebar.locationTitle !== "Gdańsk" || sidebar.placeTitle !== "Arrival by the Sea" || sidebar.mapTitle !== "Map of Poland") {
    throw new Error(`Expected location/place/map labels in sidebar: ${JSON.stringify(sidebar)}`);
  }
  if (!["Show", "Hide"].includes(sidebar.mapToggle) || !["Show", "Hide"].includes(sidebar.logToggle)) {
    throw new Error(`Expected visible collapse toggles for map and log: ${JSON.stringify(sidebar)}`);
  }
}

async function assertExplorerLogStableToggle(ws) {
  const closed = await value(ws, `(() => {
    const panel = document.querySelector(".reward-panel");
    panel.scrollIntoView({ block: "center" });
    const style = getComputedStyle(panel);
    return {
      open: panel.hasAttribute("open"),
      background: style.backgroundImage,
      scrollY: window.scrollY,
    };
  })()`);

  if (closed.open) {
    await send(ws, "Runtime.evaluate", { expression: `document.querySelector(".reward-panel summary")?.click()` });
    await delay(150);
  }

  await send(ws, "Runtime.evaluate", { expression: `document.querySelector(".reward-panel summary")?.click()` });
  await delay(150);

  const opened = await value(ws, `(() => {
    const panel = document.querySelector(".reward-panel");
    const style = getComputedStyle(panel);
    return {
      open: panel.hasAttribute("open"),
      background: style.backgroundImage,
      scrollY: window.scrollY,
    };
  })()`);

  await send(ws, "Runtime.evaluate", { expression: `document.querySelector(".reward-panel summary")?.click()` });
  await delay(150);

  const collapsedAgain = await value(ws, `(() => {
    const panel = document.querySelector(".reward-panel");
    const style = getComputedStyle(panel);
    return {
      open: panel.hasAttribute("open"),
      background: style.backgroundImage,
      scrollY: window.scrollY,
    };
  })()`);

  if (!opened.open || opened.background !== collapsedAgain.background) {
    throw new Error(`Explorer log should keep the same panel background when toggled: ${JSON.stringify({ opened, collapsedAgain })}`);
  }
  if (Math.abs(collapsedAgain.scrollY - opened.scrollY) > 8) {
    throw new Error(`Explorer log collapse should not shift the page background: ${JSON.stringify({ opened, collapsedAgain })}`);
  }
}

async function assertProgressResetConfirmation(ws) {
  await send(ws, "Runtime.evaluate", {
    expression: `localStorage.setItem("polish-quest-progress-v3", JSON.stringify({
      xp: 780,
      totalScore: 3200,
      bestStreak: 9,
      selectedLocationId: "gdansk",
      selectedChapterId: "arrival",
      difficulty: "hard",
      completedChapters: { gdansk: ["arrival"] },
      masteredCards: { arrival: ["arrival-woda"] },
      failedRuns: { gdansk: 2 }
    }))`,
  });
  await send(ws, "Page.reload", { ignoreCache: true });
  await delay(900);

  const before = await value(ws, `(() => {
    const panel = document.querySelector(".reward-panel");
    if (!panel.hasAttribute("open")) panel.querySelector("summary")?.click();
    const buttons = [...document.querySelectorAll("button")].map((button) => button.textContent?.trim());
    return {
      xpText: document.querySelector(".xp-pill strong")?.textContent?.trim(),
      resetButton: buttons.includes("Reset progress"),
      confirmVisible: !!document.querySelector(".reset-confirm"),
    };
  })()`);

  if (!before.xpText?.includes("XP") || !before.resetButton || before.confirmVisible) {
    throw new Error(`Expected reset progress control without confirmation by default: ${JSON.stringify(before)}`);
  }

  await send(ws, "Runtime.evaluate", {
    expression: `[...document.querySelectorAll("button")].find((button) => button.textContent?.trim() === "Reset progress")?.click()`,
  });
  await delay(150);

  const prompting = await value(ws, `(() => ({
    confirmVisible: !!document.querySelector(".reset-confirm"),
    confirmCopy: document.querySelector(".reset-confirm")?.textContent?.trim(),
    buttons: [...document.querySelectorAll(".reset-confirm button")].map((button) => button.textContent?.trim()),
  }))()`);

  if (!prompting.confirmVisible || !prompting.confirmCopy?.includes("Clear saved progress") || !prompting.buttons.includes("Keep progress") || !prompting.buttons.includes("Confirm reset")) {
    throw new Error(`Expected reset progress to require confirmation: ${JSON.stringify(prompting)}`);
  }

  await send(ws, "Runtime.evaluate", {
    expression: `[...document.querySelectorAll(".reset-confirm button")].find((button) => button.textContent?.trim() === "Keep progress")?.click()`,
  });
  await delay(150);

  const cancelled = await value(ws, `(() => ({
    confirmVisible: !!document.querySelector(".reset-confirm"),
    stored: JSON.parse(localStorage.getItem("polish-quest-progress-v3")),
  }))()`);

  if (cancelled.confirmVisible || cancelled.stored.xp !== 780 || cancelled.stored.difficulty !== "hard") {
    throw new Error(`Expected reset cancellation to preserve saved progress: ${JSON.stringify(cancelled)}`);
  }

  await send(ws, "Runtime.evaluate", {
    expression: `[...document.querySelectorAll("button")].find((button) => button.textContent?.trim() === "Reset progress")?.click()`,
  });
  await delay(150);
  await send(ws, "Runtime.evaluate", {
    expression: `[...document.querySelectorAll(".reset-confirm button")].find((button) => button.textContent?.trim() === "Confirm reset")?.click()`,
  });
  await delay(300);

  const reset = await value(ws, `(() => {
    const stored = JSON.parse(localStorage.getItem("polish-quest-progress-v3"));
    return {
      stored,
      xpText: document.querySelector(".xp-pill strong")?.textContent?.trim(),
      bestText: [...document.querySelectorAll(".log-summary span")].map((item) => item.textContent?.trim()).find((text) => text?.includes("best")),
    };
  })()`);

  if (reset.stored.xp !== 0 || reset.stored.totalScore !== 0 || reset.stored.bestStreak !== 0 || reset.stored.difficulty !== "normal" || Object.keys(reset.stored.completedChapters).length || Object.keys(reset.stored.masteredCards).length || Object.keys(reset.stored.failedRuns).length || !reset.xpText?.startsWith("0/")) {
    throw new Error(`Expected confirmed reset to clear saved progress: ${JSON.stringify(reset)}`);
  }
}

async function assertMiniGameVariation(ws) {
  const variation = await value(ws, `(() => ({
    mode: document.querySelector(".challenge-card")?.dataset.mode,
    badge: document.querySelector(".mode-badge")?.textContent?.trim(),
    tiles: document.querySelectorAll(".phrase-builder .word-tile").length,
  }))()`);

  const modes = ["quiz", "listen", "missing", "build"];
  if (!modes.includes(variation.mode) || !variation.badge) {
    throw new Error(`Expected a visible mini-game mode badge: ${JSON.stringify(variation)}`);
  }
}

async function assertNumericAnswerBadges(ws) {
  const answers = await value(ws, `(() => ({
    badges: [...document.querySelectorAll(".answer-button > span")].map((item) => item.textContent?.trim()),
    extraHints: document.querySelectorAll(".answer-button small").length,
  }))()`);

  if (answers.badges.length === 4 && (answers.badges.join(",") !== "1,2,3,4" || answers.extraHints !== 0)) {
    throw new Error(`Expected numeric answer badges without extra key hints: ${JSON.stringify(answers)}`);
  }
}

async function assertEnterAdvances(ws) {
  const before = await value(ws, `document.querySelector(".challenge-topline span:last-child")?.textContent`);
  await send(ws, "Runtime.evaluate", { expression: `document.querySelector(".answer-button")?.click()` });
  await delay(150);
  await send(ws, "Input.dispatchKeyEvent", { type: "keyDown", key: "Enter", code: "Enter", windowsVirtualKeyCode: 13 });
  await send(ws, "Input.dispatchKeyEvent", { type: "keyUp", key: "Enter", code: "Enter", windowsVirtualKeyCode: 13 });
  await delay(250);
  const after = await value(ws, `document.querySelector(".challenge-topline span:last-child")?.textContent`);
  if (before === after) {
    throw new Error("Expected Enter to advance to the next card after answering.");
  }
}

async function assertChapterMap(ws) {
  const map = await value(ws, `(() => ({
    nodes: document.querySelectorAll(".city-node").length,
    preview: document.querySelector(".chapter-preview strong")?.textContent,
    background: getComputedStyle(document.querySelector(".game-hero")).backgroundImage,
  }))()`);

  if (map.nodes < 10) {
    throw new Error(`Expected 10 city nodes on the Poland map, found ${map.nodes}.`);
  }
  if (!map.preview || !map.background.includes("/assets/chapters/")) {
    throw new Error(`Chapter preview/background missing: ${JSON.stringify(map)}`);
  }
}

async function assertTextContained(ws) {
  const containment = await value(ws, `(() => {
    const items = [
      ...[...document.querySelectorAll(".answer-button strong")].map((word) => ({ word, panel: word.closest(".answer-button") })),
      { word: document.querySelector(".polish-word strong"), panel: document.querySelector(".polish-word") },
    ].filter((item) => item.word && item.panel);

    return items.map(({ word, panel }) => {
      const wordRect = word.getBoundingClientRect();
      const panelRect = panel.getBoundingClientRect();
      return {
        text: word.textContent,
        wordLeft: wordRect.left,
        wordRight: wordRect.right,
        panelLeft: panelRect.left,
        panelRight: panelRect.right,
        fontSize: getComputedStyle(word).fontSize,
      };
    });
  })()`);

  const overflow = containment.find((item) => item.wordLeft < item.panelLeft - 1 || item.wordRight > item.panelRight + 1);
  if (overflow) {
    throw new Error(`Text overflows its card: ${JSON.stringify(overflow)}`);
  }
}

async function assertMobileLayout(ws) {
  await send(ws, "Emulation.setDeviceMetricsOverride", {
    width: 390,
    height: 844,
    deviceScaleFactor: 2,
    mobile: true,
  });
  await send(ws, "Page.reload", { ignoreCache: true });
  await delay(900);

  const layout = await value(ws, `(() => {
    const overflowing = [...document.querySelectorAll("body *")]
      .filter((element) => {
        const rect = element.getBoundingClientRect();
        return rect.width > 0 && rect.height > 0 && (rect.left < -1 || rect.right > window.innerWidth + 1);
      })
      .map((element) => ({
        tag: element.tagName,
        className: String(element.className),
        text: (element.textContent || "").trim().slice(0, 60),
      }))
      .slice(0, 8);

    return {
      innerWidth: window.innerWidth,
      scrollWidth: document.documentElement.scrollWidth,
      answerCount: [...document.querySelectorAll(".answer-grid .answer-button")]
        .filter((item) => {
          const rect = item.getBoundingClientRect();
          return rect.width > 0 && rect.height > 0;
        }).length,
      tileCount: [...document.querySelectorAll(".phrase-builder .word-tile")]
        .filter((item) => {
          const rect = item.getBoundingClientRect();
          return rect.width > 0 && rect.height > 0;
        }).length,
      cityNodes: document.querySelectorAll(".city-node").length,
      idleHintVisible: getComputedStyle(document.querySelector(".feedback.idle") ?? document.body).display !== "none",
      keyHintsVisible: [...document.querySelectorAll(".answer-button small")].some((item) => getComputedStyle(item).display !== "none"),
      hudLabelsVisible: [...document.querySelectorAll(".hud .stat-pill span, .hud .xp-pill span, .hud .heart-bank span")]
        .some((item) => item.getBoundingClientRect().width > 1 || item.getBoundingClientRect().height > 1),
      xpBarVisible: (() => {
        const bar = document.querySelector(".hud-xp-bar");
        if (!bar) return false;
        const rect = bar.getBoundingClientRect();
        return getComputedStyle(bar).display !== "none" && rect.width > 1 && rect.height > 1;
      })(),
      hudContentVisible: [...document.querySelectorAll(".hud svg, .hud strong, .hud .heart.full")]
        .every((item) => {
          const rect = item.getBoundingClientRect();
          return rect.width > 8 && rect.height > 8;
        }),
      overflowing,
    };
  })()`);

  if (layout.scrollWidth > layout.innerWidth || layout.overflowing.length > 0) {
    throw new Error(`Mobile layout overflows: ${JSON.stringify(layout)}`);
  }
  if ((layout.answerCount !== 4 && layout.tileCount < 2) || layout.cityNodes < 10) {
    throw new Error(`Mobile game controls missing: ${JSON.stringify(layout)}`);
  }
  if (layout.idleHintVisible || layout.keyHintsVisible) {
    throw new Error(`Mobile keyboard hints should be hidden: ${JSON.stringify(layout)}`);
  }
  if (layout.hudLabelsVisible || layout.xpBarVisible || !layout.hudContentVisible) {
    throw new Error(`Mobile HUD should be compact icon/value content only: ${JSON.stringify(layout)}`);
  }
}

async function waitForTab() {
  const deadline = Date.now() + 10000;
  while (Date.now() < deadline) {
    try {
      const tabs = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json();
      const tab = tabs.find((item) => item.url === appUrl);
      if (tab) return tab;
    } catch {
      await delay(100);
    }
  }
  throw new Error("Chrome remote debugging tab did not become available.");
}

function send(ws, method, params = {}) {
  return new Promise((resolve, reject) => {
    const id = Math.floor(Math.random() * 1e9);
    const onMessage = (event) => {
      const message = JSON.parse(event.data);
      if (message.id !== id) return;
      ws.removeEventListener("message", onMessage);
      if (message.error) {
        reject(new Error(JSON.stringify(message.error)));
      } else {
        resolve(message.result);
      }
    };
    ws.addEventListener("message", onMessage);
    ws.send(JSON.stringify({ id, method, params }));
  });
}

async function value(ws, expression) {
  const result = await send(ws, "Runtime.evaluate", { expression, returnByValue: true });
  return result.result.value;
}

function once(target, eventName) {
  return new Promise((resolve) => target.addEventListener(eventName, resolve, { once: true }));
}

function delay(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
