const STATUS_URL = "https://storage.googleapis.com/project-data-16/status.json";

const slides = Array.from(document.querySelectorAll(".slide"));
const tabs = Array.from(document.querySelectorAll(".slide-tab"));
const prevBtn = document.getElementById("prev-slide");
const nextBtn = document.getElementById("next-slide");
const counterEl = document.getElementById("slide-counter");

let currentSlide = 0;

if (typeof mermaid !== "undefined") {
  mermaid.initialize({
    startOnLoad: false,
    theme: "base",
    themeVariables: {
      fontSize: "24px"
    },
    securityLevel: "loose",
    flowchart: {
      useMaxWidth: true,
      htmlLabels: true,
      curve: "basis",
      nodeSpacing: 28,
      rankSpacing: 44,
      padding: 10
    }
  });
}

// --- Slide navigation ---
function goToSlide(newIndex) {
  if (newIndex < 0 || newIndex >= slides.length || newIndex === currentSlide) {
    return;
  }

  const direction = newIndex > currentSlide ? "kick-right" : "kick-left";

  slides[currentSlide].classList.remove("is-active", "kick-right", "kick-left");
  tabs[currentSlide].classList.remove("is-active");
  tabs[currentSlide].setAttribute("aria-selected", "false");

  currentSlide = newIndex;

  const activeSlide = slides[currentSlide];
  activeSlide.classList.add("is-active", direction);
  tabs[currentSlide].classList.add("is-active");
  tabs[currentSlide].setAttribute("aria-selected", "true");

  // Lazy-load Power BI iframes when slide becomes active
  const lazyIframes = activeSlide.querySelectorAll("iframe[data-src]");
  lazyIframes.forEach((iframe) => {
    if (!iframe.src) {
      iframe.src = iframe.dataset.src;
    }
  });

  updateControls();
}

function updateControls() {
  prevBtn.disabled = currentSlide === 0;
  nextBtn.disabled = currentSlide === slides.length - 1;
  counterEl.textContent = `${currentSlide + 1} / ${slides.length}`;
}

tabs.forEach((tab) => {
  tab.addEventListener("click", () => {
    goToSlide(Number(tab.dataset.slide));
  });
});

prevBtn.addEventListener("click", () => goToSlide(currentSlide - 1));
nextBtn.addEventListener("click", () => goToSlide(currentSlide + 1));

document.addEventListener("keydown", (event) => {
  if (event.key === "ArrowRight") {
    goToSlide(currentSlide + 1);
  } else if (event.key === "ArrowLeft") {
    goToSlide(currentSlide - 1);
  }
});

// --- Slide 1 sub-panel switcher ---
const tldrByPanel = {
  desc: "The project compares assets across two exchanges and attempts to capitalize on profitable price differences, while simultaneously gathering a large volume of data; this data is then processed and transformed into new insights that help refine the parameters and characteristics of the project's components.",
  arch: "Raw data from the exchanges (token names, timestamps, and prices) is collected and processed by a pipeline of bots. Based on this data, the trading bot runs and generates new data of its own. All of the data is then saved to a server and sent to Power BI dashboards.",
  cases: "[Short TL;DR for Data Case Studies will go here]",
  sql: "[Short TL;DR for SQL & Code on GitHub will go here]"
};

const panelBtns = document.querySelectorAll("[data-panel]");
const panels = document.querySelectorAll("[data-panel-content]");
const tldrTextEl = document.getElementById("tldr-text");

let diagramRendered = false;

panelBtns.forEach((btn) => {
  btn.addEventListener("click", () => {
    const target = btn.dataset.panel;

    panelBtns.forEach((b) => b.classList.remove("is-active"));
    btn.classList.add("is-active");

    panels.forEach((panel) => {
      panel.hidden = panel.dataset.panelContent !== target;
    });

    if (tldrTextEl && tldrByPanel[target]) {
      tldrTextEl.textContent = tldrByPanel[target];
    }

    if (target === "arch" && !diagramRendered) {
      diagramRendered = true;
      initPipelineDiagram();
    }
  });
});

// --- Interactive Mermaid Data Flow & Tooltips ---
const PIPELINE_DIAGRAM = `
flowchart LR
    EX["Backpack & Extended<br/>(Live WebSocket + REST)"]

    B_TBE{"&nbsp;&nbsp;ticker_b_e.py&nbsp;&nbsp;"}
    B_CTT{"&nbsp;&nbsp;current_token_ticker.py&nbsp;&nbsp;"}
    B_ANZ{"&nbsp;&nbsp;analyzer.py&nbsp;&nbsp;"}
    B_TC{"&nbsp;&nbsp;token_chooser.py&nbsp;&nbsp;"}
    B_BOT{"&nbsp;&nbsp;be_bot.py&nbsp;&nbsp;"}
    B_IA{"&nbsp;&nbsp;intraday_analytics.py&nbsp;&nbsp;"}
    B_SYNC{"&nbsp;&nbsp;sync_to_cloud.py&nbsp;&nbsp;"}

    F_TBE["ticks_b_e.csv"]
    F_CTT["current_token_ticks.csv"]
    F_TOKENS_ARC["tokens_archive.csv"]
    F_TEL["pipeline_telemetry.csv"]
    F_INT["intraday_top5_performance.csv"]
    F_INT_ARC["intraday_top5_performance_archive.csv"]
    F_SEL["selected_token_stats.csv"]
    F_FULL["full_logs.csv"]
    F_LIVE["live_trade_logs.csv"]

    GCS[("Cloud Bucket")]
    PBI(["Power BI<br/>Dashboards"])

    EX --> B_TBE
    B_TBE --> F_TBE

    EX --> B_CTT
    B_CTT --> F_CTT

    F_TBE --> B_ANZ
    F_INT --> B_ANZ
    B_ANZ -->|Stops / Resets / Restarts| B_CTT
    B_ANZ -->|Clears / Resets| F_CTT
    B_ANZ -->|Triggers| B_TC
    B_ANZ --> F_TOKENS_ARC
    B_ANZ --> F_TEL
    B_ANZ --> F_INT_ARC

    F_TOKENS_ARC --> B_TC
    B_TC --> F_SEL

    EX --> B_BOT
    B_BOT --> F_FULL

    F_TBE --> B_IA
    F_SEL --> B_IA
    B_IA --> F_INT
    F_INT --> GCS

    F_CTT --> B_SYNC
    F_FULL --> B_SYNC
    F_SEL --> B_SYNC
    F_TOKENS_ARC --> B_SYNC
    F_TEL --> B_SYNC
    B_SYNC -->|Every 15 min| B_IA
    B_SYNC --> F_LIVE
    F_LIVE --> GCS
    B_SYNC --> GCS

    GCS --> PBI

    classDef bot fill:#dbeafe,stroke:#1d4ed8,stroke-width:1.5px,color:#0f172a;
    classDef csv fill:#f8fafc,stroke:#334155,stroke-width:1.5px,color:#0f172a;
    classDef exch fill:#f1f5f9,stroke:#475569,stroke-width:1.5px,stroke-dasharray:5 4,color:#0f172a;
    classDef dest fill:#f1f5f9,stroke:#475569,stroke-width:1.5px,color:#0f172a;
    classDef pbi fill:#fef3c7,stroke:#d97706,stroke-width:1.5px,color:#0f172a;

    class B_TBE,B_CTT,B_ANZ,B_TC,B_BOT,B_IA,B_SYNC bot;
    class F_TBE,F_CTT,F_TOKENS_ARC,F_TEL,F_INT,F_INT_ARC,F_SEL,F_FULL,F_LIVE csv;
    class EX exch;
    class GCS dest;
    class PBI pbi;

    linkStyle 0,2,4,5,12,14,16,17,20,21,22,23,24 stroke:#16a34a,stroke-width:2px;
    linkStyle 1,3,7,9,10,11,13,15,18,19,26,27,28,29 stroke:#dc2626,stroke-width:2px;
    linkStyle 6,8,25 stroke:#eab308,stroke-width:2px;
`;

const nodeDescriptions = {
  EX: {
    title: "Backpack & Extended",
    text: "Live WebSocket streams & REST API market data."
  },
  B_TBE: {
    title: "ticker_b_e.py",
    text: "Collects market ticks across pairs. [Add frequency / details]"
  },
  B_CTT: {
    title: "current_token_ticker.py",
    text: "Streams high-frequency ticks for the active token."
  },
  B_ANZ: {
    title: "analyzer.py",
    text: "Evaluates spreads, resets tickers, and triggers token selection."
  },
  B_TC: {
    title: "token_chooser.py",
    text: "Scores and selects the optimal trading pair."
  },
  B_BOT: {
    title: "be_bot.py",
    text: "Execution bot placing and managing arbitrage orders."
  },
  B_IA: {
    title: "intraday_analytics.py",
    text: "Aggregates top-5 intraday token performance every 15 min."
  },
  B_SYNC: {
    title: "sync_to_cloud.py",
    text: "Syncs CSV logs and telemetry to Cloud Bucket."
  },
  F_TBE: {
    title: "ticks_b_e.csv",
    text: "Raw market ticks. [Add columns / update rate]"
  },
  F_CTT: {
    title: "current_token_ticks.csv",
    text: "Active pair tick buffer. [Add columns / update rate]"
  },
  F_TOKENS_ARC: {
    title: "tokens_archive.csv",
    text: "Historical archive of analyzed tokens."
  },
  F_TEL: {
    title: "pipeline_telemetry.csv",
    text: "Pipeline health and runtime telemetry logs."
  },
  F_INT: {
    title: "intraday_top5_performance.csv",
    text: "Current intraday top-5 token metrics."
  },
  F_INT_ARC: {
    title: "intraday_top5_performance_archive.csv",
    text: "Historical archive of top-5 intraday snapshots."
  },
  F_SEL: {
    title: "selected_token_stats.csv",
    text: "Stats for the currently selected trading pair."
  },
  F_FULL: {
    title: "full_logs.csv",
    text: "Complete execution and order log."
  },
  F_LIVE: {
    title: "live_trade_logs.csv",
    text: "Filtered live trade events synced to cloud."
  },
  GCS: {
    title: "Cloud Bucket (GCS)",
    text: "Stores: current_token_ticks, live_trade_logs, selected_token_stats, tokens_archive, pipeline_telemetry, intraday_top5_performance."
  },
  PBI: {
    title: "Power BI Dashboards",
    text: "Public interactive reports visualizing telemetry and trades."
  }
};

const nodeKeys = Object.keys(nodeDescriptions).sort((a, b) => b.length - a.length);

function findNodeKey(nodeEl) {
  const dataId = nodeEl.getAttribute("data-id");
  if (dataId && nodeDescriptions[dataId]) return dataId;

  const id = nodeEl.id || "";
  for (const key of nodeKeys) {
    if (
      id === key ||
      id.includes(`-${key}-`) ||
      id.endsWith(`-${key}`) ||
      id.startsWith(`${key}-`)
    ) {
      return key;
    }
  }
  return null;
}

async function initPipelineDiagram() {
  if (typeof mermaid === "undefined") return;

  const wrapper = document.getElementById("mermaid-wrapper");
  if (!wrapper) return;

  await new Promise((resolve) => setTimeout(resolve, 30));

  const { svg } = await mermaid.render("arb-pipeline-svg", PIPELINE_DIAGRAM);
  wrapper.innerHTML = svg;

  const tooltip = document.getElementById("mermaid-tooltip");
  const detailsBox = document.getElementById("pipeline-details");
  const svgNodes = wrapper.querySelectorAll(".node");

  svgNodes.forEach((nodeEl) => {
    const key = findNodeKey(nodeEl);
    if (!key) return;

    const info = nodeDescriptions[key];

    nodeEl.addEventListener("mouseenter", (e) => {
      tooltip.innerHTML = `<strong>${info.title}</strong>${info.text}`;
      tooltip.hidden = false;
      moveTooltip(e);
    });

    nodeEl.addEventListener("mousemove", moveTooltip);

    nodeEl.addEventListener("mouseleave", () => {
      tooltip.hidden = true;
    });

    nodeEl.addEventListener("click", () => {
      detailsBox.innerHTML = `<strong>${info.title}:</strong> ${info.text}`;
    });
  });

  function moveTooltip(e) {
    const offset = 14;
    const x = Math.min(e.clientX + offset, window.innerWidth - 316);
    const y = Math.min(e.clientY + offset, window.innerHeight - 120);
    tooltip.style.left = `${x}px`;
    tooltip.style.top = `${y}px`;
  }
}

// --- Live status bar ---
async function fetchStatus() {
  const servicesEl = document.getElementById("status-services");
  const syncEl = document.getElementById("last-sync");

  try {
    const response = await fetch(STATUS_URL, { cache: "no-store" });
    if (!response.ok) throw new Error("Network response error");

    const data = await response.json();

    syncEl.textContent = `LAST SYNC: ${data.last_update || "--"}`;

    servicesEl.innerHTML = "";
    const services = data.services || {};

    Object.entries(services).forEach(([name, state]) => {
      const isOnline = state === "ONLINE";
      const pill = document.createElement("span");
      pill.className = `service-pill ${isOnline ? "service-pill--online" : "service-pill--offline"}`;
      pill.innerHTML = `<span class="service-dot"></span>${name}: ${state}`;
      servicesEl.appendChild(pill);
    });
  } catch (err) {
    syncEl.textContent = "LAST SYNC: CONNECTION ERROR";
    servicesEl.innerHTML = `<span class="service-pill service-pill--offline"><span class="service-dot"></span>Telemetry unavailable</span>`;
  }
}

updateControls();
fetchStatus();
setInterval(fetchStatus, 60000);
