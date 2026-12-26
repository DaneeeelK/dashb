const STATUS_URL = "https://storage.googleapis.com/project-data-16/status.json";

const slides = Array.from(document.querySelectorAll(".slide"));
const tabs = Array.from(document.querySelectorAll(".slide-tab"));
const prevBtn = document.getElementById("prev-slide");
const nextBtn = document.getElementById("next-slide");
const counterEl = document.getElementById("slide-counter");

let currentSlide = 0;

const slideEventNames = [
  "slide-1-overview",
  "slide-2-scale",
  "slide-3-live-execution",
  "slide-4-orders-configs",
  "slide-5-skills-impact"
];

function trackEvent(eventName, eventTitle) {
  if (window.goatcounter && typeof window.goatcounter.count === "function") {
    window.goatcounter.count({
      path: eventName,
      title: eventTitle || eventName,
      event: true
    });
  }
}

if (typeof mermaid !== "undefined") {
  mermaid.initialize({
    startOnLoad: false,
    theme: "base",
    themeVariables: {
      fontSize: "22px"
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

  const eventName = slideEventNames[currentSlide] || `slide-${currentSlide + 1}`;
  trackEvent(eventName, tabs[currentSlide].textContent.trim());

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
  cases: "Real production investigations from the dev diary: tracking down anomalies with PostgreSQL, diagnosing data quality issues, and fixing the trading & analytics pipeline.",
  sql: "[Short TL;DR for SQL & Code on GitHub will go here]"
};

const panelBtns = document.querySelectorAll("[data-panel]");
const panels = document.querySelectorAll("[data-panel-content]");
const tldrTextEl = document.getElementById("tldr-text");
const caseSelector = document.getElementById("case-selector");
const caseSelectBtns = document.querySelectorAll(".case-select-btn");
const caseCards = document.querySelectorAll("[data-case-content]");

let diagramRendered = false;

panelBtns.forEach((btn) => {
  btn.addEventListener("click", () => {
    const target = btn.dataset.panel;

    panelBtns.forEach((b) => b.classList.remove("is-active"));
    btn.classList.add("is-active");

    if (tldrTextEl && tldrByPanel[target]) {
      tldrTextEl.textContent = tldrByPanel[target];
    }

    if (target === "cases") {
      panels.forEach((panel) => {
        panel.hidden = true;
      });
      caseSelector.hidden = false;
      caseSelectBtns.forEach((b) => b.classList.remove("is-active"));
      caseCards.forEach((card) => {
        card.hidden = true;
      });
    } else {
      caseSelector.hidden = true;
      panels.forEach((panel) => {
        panel.hidden = panel.dataset.panelContent !== target;
      });
    }

    trackEvent(`panel-${target}`, btn.textContent.trim());

    if (target === "arch" && !diagramRendered) {
      diagramRendered = true;
      initPipelineDiagram();
    }
  });
});

caseSelectBtns.forEach((btn) => {
  btn.addEventListener("click", () => {
    const targetCase = btn.dataset.case;

    caseSelectBtns.forEach((b) => b.classList.remove("is-active"));
    btn.classList.add("is-active");

    const casesPanel = document.querySelector('[data-panel-content="cases"]');
    if (casesPanel) {
      casesPanel.hidden = false;
    }

    caseCards.forEach((card) => {
      card.hidden = card.dataset.caseContent !== targetCase;
    });

    trackEvent(`case-select-${targetCase}`, btn.textContent.trim());
  });
});

document.querySelectorAll("details.case-details").forEach((detailsEl) => {
  detailsEl.addEventListener("toggle", () => {
    if (!detailsEl.open) return;

    const parentCase = detailsEl.closest("[data-case-content]");
    const caseId = parentCase ? parentCase.dataset.caseContent : "case";
    const summaryEl = detailsEl.querySelector("summary");
    const summaryText = summaryEl ? summaryEl.textContent.toLowerCase() : "";
    const type = summaryText.includes("sql") ? "sql" : "story";

    trackEvent(`${caseId}-${type}`, `Opened ${caseId} ${type}`);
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
    text: "Perp DEXs. Backpack (Maker, Post-Only 0.02% fee, price leader) &amp; Extended (Taker, IOC 0.025% fee). Live L2 WebSocket + REST."
  },
  B_TBE: {
    title: "ticker_b_e.py",
    text: "24/7 collector (Core 0). Discovers crypto USDC perp pairs &gt;= $750k 24h vol hourly; computes $400 Dual VWAP &rarr; ticks_b_e.csv."
  },
  B_CTT: {
    title: "current_token_ticker.py",
    text: "Dedicated high-precision $400 Dual VWAP collector for the active token (Core 0). Reset &amp; restarted daily at 06:00 by analyzer.py."
  },
  B_ANZ: {
    title: "analyzer.py",
    text: "Daily 06:00 ETL &amp; backtest (Core 0). Bulk-loads ticks to PostgreSQL, runs LEAD-corrected Gaps &amp; Islands, updates archives, triggers token_chooser.py."
  },
  B_TC: {
    title: "token_chooser.py",
    text: "Queries PostgreSQL using liveness (&lt; 12m, &gt; 7h), symmetry (0.125-8.0), and momentum ranking; exports TOP-5 &amp; updates config.json (or IDLE)."
  },
  B_BOT: {
    title: "be_bot.py",
    text: "Execution bot isolated on CPU Core 1. Polls config.json every 30s; manages PRIMARY + exit-only PREVIOUS slots with a 2.0s volatility guard."
  },
  B_IA: {
    title: "intraday_analytics.py",
    text: "Triggered every 15m by sync_to_cloud.py. Uses binary bisection disk seek from 06:00 on ticks_b_e.csv for live intraday cycle stats."
  },
  B_SYNC: {
    title: "sync_to_cloud.py",
    text: "Runs every 15m (Core 0). Slices full_logs.csv by active symbol &rarr; live_trade_logs.csv, triggers intraday_analytics.py, uploads 6 CSVs to GCS."
  },
  F_TBE: {
    title: "ticks_b_e.csv",
    text: "10 columns: [id, local_time, ts, symbol, bp_bid_vwap, bp_ask_vwap, ext_bid_vwap, ext_ask_vwap, spr_a, spr_b]. Loaded into PostgreSQL ticks_bp_ext."
  },
  F_CTT: {
    title: "current_token_ticks.csv",
    text: "High-frequency $400 Dual VWAP tick buffer for the active pair. Cleared daily at 06:00 by analyzer.py and synced to GCS."
  },
  F_TOKENS_ARC: {
    title: "tokens_archive.csv",
    text: "18 columns: daily Gaps &amp; Islands stats, mean/med lifetimes, cycle counts, duration, net profit per $100, and strategy per symbol."
  },
  F_TEL: {
    title: "pipeline_telemetry.csv",
    text: "3 columns: [id, date, daily_ticks] -- daily count of valid non-zero ticks collected across all pairs over the trailing 24h window."
  },
  F_INT: {
    title: "intraday_top5_performance.csv",
    text: "Live intraday cycle performance for the top-5 pairs, recalculated every 15 min from 06:00 and uploaded to GCS."
  },
  F_INT_ARC: {
    title: "intraday_top5_performance_archive.csv",
    text: "Historical archive of previous days' intraday top-5 summaries, saved daily at 06:00 by analyzer.py."
  },
  F_SEL: {
    title: "selected_token_stats.csv",
    text: "TOP-5 ranked candidate pairs exported by token_chooser.py for Power BI reporting and GCS sync."
  },
  F_FULL: {
    title: "full_logs.csv",
    text: "27 columns: full execution log (Order_ID, Status [SENT/FILLED/PARTIALLY_FILLED/CANCELLED/REJECTED], Latency_MS, Realized_Spread, config params)."
  },
  F_LIVE: {
    title: "live_trade_logs.csv",
    text: "Active session trade logs sliced from full_logs.csv every 15m by sync_to_cloud.py using exact base-symbol matching."
  },
  GCS: {
    title: "Cloud Bucket (GCS)",
    text: "Hosts 6 CSVs (current_token_ticks, live_trade_logs, selected_token_stats, tokens_archive, pipeline_telemetry, intraday_top5_performance) + status.json."
  },
  PBI: {
    title: "Power BI Dashboards",
    text: "Public Publish-to-Web reports consuming the 6 GCS CSVs to visualize telemetry, live execution, and strategy performance."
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
      trackEvent(`diagram-node-${key}`, `Node: ${info.title}`);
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
