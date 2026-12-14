const STATUS_URL = "https://storage.googleapis.com/project-data-16/status.json";

const slides = Array.from(document.querySelectorAll(".slide"));
const tabs = Array.from(document.querySelectorAll(".slide-tab"));
const prevBtn = document.getElementById("prev-slide");
const nextBtn = document.getElementById("next-slide");
const counterEl = document.getElementById("slide-counter");

let currentSlide = 0;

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

// --- Interactive Data Flow ---
const pipelineDescriptions = {
  ws: "<strong>WebSocket Tickers:</strong> [File/table name, columns, update frequency -- to be filled]",
  csv: "<strong>CSV:</strong> [File/table name, columns, update frequency -- to be filled]",
  pg: "<strong>PostgreSQL ETL:</strong> [File/table name, columns, update frequency -- to be filled]",
  scorer: "<strong>Token Scorer:</strong> [File/table name, columns, update frequency -- to be filled]",
  bot: "<strong>Execution Bot:</strong> [File/table name, columns, update frequency -- to be filled]",
  gcs: "<strong>GCS:</strong> [File/table name, columns, update frequency -- to be filled]",
  pbi: "<strong>Power BI:</strong> [File/table name, columns, update frequency -- to be filled]"
};

const pipelineNodes = document.querySelectorAll(".pipeline-node");
const pipelineDetails = document.getElementById("pipeline-details");

pipelineNodes.forEach((node) => {
  node.addEventListener("click", () => {
    pipelineNodes.forEach((n) => n.classList.remove("is-selected"));
    node.classList.add("is-selected");
    pipelineDetails.innerHTML = pipelineDescriptions[node.dataset.node] || "";
  });
});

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
