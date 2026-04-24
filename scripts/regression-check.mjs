import { spawn } from "node:child_process";

const chromePath = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
const port = 9333;
const appUrl = "http://127.0.0.1:5173/";
const correctAnswers = new Map([
  ["Cześć", "Hi"],
  ["Dzień dobry", "Good morning"],
  ["Do widzenia", "Goodbye"],
  ["Proszę", "Please"],
  ["Dziękuję", "Thank you"],
  ["Przepraszam", "Excuse me"],
  ["Woda", "Water"],
  ["Kawa", "Coffee"],
  ["Pierogi", "Dumplings"],
  ["Dworzec", "Station"],
  ["Bilet", "Ticket"],
  ["Dobrze", "Good / well"],
]);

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

  await assertEnterAdvances(ws);
  await assertLongWordContained(ws);

  ws.close();
  console.log("Regression checks passed.");
} finally {
  chrome.kill();
}

async function assertEnterAdvances(ws) {
  const before = await value(ws, `document.querySelector(".polish-word strong")?.textContent`);
  await send(ws, "Runtime.evaluate", { expression: `document.querySelector(".answer-button")?.click()` });
  await delay(150);
  await send(ws, "Input.dispatchKeyEvent", { type: "keyDown", key: "Enter", code: "Enter", windowsVirtualKeyCode: 13 });
  await send(ws, "Input.dispatchKeyEvent", { type: "keyUp", key: "Enter", code: "Enter", windowsVirtualKeyCode: 13 });
  await delay(250);
  const after = await value(ws, `document.querySelector(".polish-word strong")?.textContent`);
  if (before === after) {
    throw new Error("Expected Enter to advance to the next card after answering.");
  }
}

async function assertLongWordContained(ws) {
  for (let attempt = 0; attempt < 24; attempt += 1) {
    const word = await value(ws, `document.querySelector(".polish-word strong")?.textContent`);
    if (word === "Przepraszam") break;

    const answer = correctAnswers.get(word);
    if (!answer) {
      throw new Error(`Unknown card word: ${word}`);
    }

    await send(ws, "Runtime.evaluate", {
      expression: `[...document.querySelectorAll(".answer-button")].find((button) => button.textContent.includes(${JSON.stringify(answer)}))?.click()`,
    });
    await delay(100);
    await send(ws, "Runtime.evaluate", {
      expression: `[...document.querySelectorAll(".primary-action")].find((button) => button.textContent.includes("Next station"))?.click()`,
    });
    await delay(220);
  }

  const word = await value(ws, `document.querySelector(".polish-word strong")?.textContent`);
  if (word !== "Przepraszam") {
    throw new Error("Could not reach the Przepraszam card during regression check.");
  }

  const containment = await value(ws, `(() => {
    const word = document.querySelector(".polish-word strong").getBoundingClientRect();
    const panel = document.querySelector(".polish-word").getBoundingClientRect();
    return {
      wordLeft: word.left,
      wordRight: word.right,
      panelLeft: panel.left,
      panelRight: panel.right,
      fontSize: getComputedStyle(document.querySelector(".polish-word strong")).fontSize
    };
  })()`);

  if (containment.wordLeft < containment.panelLeft || containment.wordRight > containment.panelRight) {
    throw new Error(`Long word overflows panel: ${JSON.stringify(containment)}`);
  }
}

async function waitForTab() {
  const deadline = Date.now() + 10000;
  while (Date.now() < deadline) {
    try {
      const tabs = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json();
      const tab = tabs.find((item) => item.url.includes("127.0.0.1:5173"));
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
