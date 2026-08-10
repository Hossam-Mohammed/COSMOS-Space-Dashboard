(function () {
  "use strict";

  /* ---------------------------------------------------------------
     Navigation
  --------------------------------------------------------------- */
  const sidebar = document.getElementById("sidebar");
  const sidebarToggle = document.getElementById("sidebar-toggle");
  const navLinks = document.querySelectorAll(".nav-link");
  const sections = document.querySelectorAll(".app-section");

  function showSection(name) {
    sections.forEach((s) => s.classList.toggle("d-none", s.dataset.section !== name));
    navLinks.forEach((l) => l.classList.toggle("active", l.dataset.section === name));
    sidebar.classList.remove("open");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  navLinks.forEach((link) => {
    link.addEventListener("click", (e) => {
      e.preventDefault();
      showSection(link.dataset.section);
    });
  });

  sidebarToggle?.addEventListener("click", () => sidebar.classList.toggle("open"));

  /* ---------------------------------------------------------------
     Helpers
  --------------------------------------------------------------- */
  function fmtNumber(n, opts = {}) {
    if (n === null || n === undefined || Number.isNaN(n)) return "N/A";
    return Number(n).toLocaleString("en-US", opts);
  }

  function fmtDistanceKm(km) {
    if (!km) return "N/A";
    return `${fmtNumber(Math.round(km))} km`;
  }

  function fmtAU(km) {
    if (!km) return "N/A";
    return (km / 149597870.7).toFixed(2);
  }

  function fmtMassEarth(mass) {
    const EARTH_MASS = 5.9722e24;
    if (!mass?.massValue) return "N/A";
    const kg = mass.massValue * Math.pow(10, mass.massExponent);
    return `${(kg / EARTH_MASS).toFixed(kg / EARTH_MASS < 1 ? 3 : 1)}×`;
  }

  function fmtMassKg(mass) {
    if (!mass?.massValue) return "N/A";
    return `${mass.massValue} × 10^${mass.massExponent} kg`;
  }

  function fmtVolume(vol) {
    if (!vol?.volValue) return "N/A";
    return `${vol.volValue} × 10^${vol.volExponent} km³`;
  }

  function fmtDays(d) {
    if (!d) return "N/A";
    if (d >= 365) return `${(d / 365.25).toFixed(2)} years`;
    return `${fmtNumber(Math.round(d))} days`;
  }

  function fmtRotation(hours) {
    if (!hours) return "N/A";
    const abs = Math.abs(hours);
    if (abs >= 24) return `${(abs / 24).toFixed(1)} days`;
    return `${abs.toFixed(1)} hours`;
  }

  function moonCount(moons) {
    if (!moons) return 0;
    return Array.isArray(moons) ? moons.length : 0;
  }

  function escapeHtml(str) {
    const div = document.createElement("div");
    div.textContent = str ?? "";
    return div.innerHTML;
  }

  /* ---------------------------------------------------------------
     TODAY IN SPACE (NASA APOD)
  --------------------------------------------------------------- */
  const apodEls = {
    loading: document.getElementById("apod-loading"),
    error: document.getElementById("apod-error"),
    errorMsg: document.getElementById("apod-error-msg"),
    img: document.getElementById("apod-image"),
    video: document.getElementById("apod-video"),
    fullres: document.getElementById("apod-fullres"),
    title: document.getElementById("apod-title"),
    dateLabel: document.getElementById("apod-date-label"),
    dateDetail: document.getElementById("apod-date-detail"),
    explanation: document.getElementById("apod-explanation"),
    copyright: document.getElementById("apod-copyright"),
    dateInfo: document.getElementById("apod-date-info"),
    mediaType: document.getElementById("apod-media-type"),
    dateInput: document.getElementById("apod-date-input"),
  };

  const todayISO = new Date().toISOString().split("T")[0];
  apodEls.dateInput.max = todayISO;
  apodEls.dateInput.value = todayISO;

  function setApodState(state) {
    apodEls.loading.classList.toggle("d-none", state !== "loading");
    apodEls.error.classList.toggle("d-none", state !== "error");
    apodEls.img.classList.add("d-none");
    apodEls.video.classList.add("d-none");
  }

  async function loadApod(date) {
    setApodState("loading");
    apodEls.title.textContent = "Loading…";
    try {
      const data = await CosmosAPI.fetchApod(date);
      const prettyDate = new Date(data.date + "T00:00:00").toLocaleDateString("en-US", {
        year: "numeric", month: "long", day: "numeric",
      });

      apodEls.title.textContent = data.title;
      apodEls.dateLabel.textContent = `Astronomy Picture of the Day — ${prettyDate}`;
      apodEls.dateDetail.textContent = prettyDate;
      apodEls.explanation.textContent = data.explanation;
      apodEls.dateInfo.textContent = prettyDate;
      apodEls.mediaType.textContent = data.media_type === "video" ? "Video" : "Image";

      if (data.copyright) {
        apodEls.copyright.textContent = `© ${data.copyright.trim()}`;
        apodEls.copyright.classList.remove("d-none");
      } else {
        apodEls.copyright.classList.add("d-none");
      }

      setApodState("done");
      if (data.media_type === "video") {
        apodEls.video.src = data.url;
        apodEls.video.classList.remove("d-none");
        apodEls.fullres.href = data.url;
      } else {
        const src = data.hdurl || data.url;
        apodEls.img.src = data.url;
        apodEls.img.alt = data.title;
        apodEls.img.classList.remove("d-none");
        apodEls.fullres.href = src;
      }
    } catch (err) {
      setApodState("error");
      apodEls.errorMsg.textContent = err.message || "Couldn't load this image. Try a different date.";
      apodEls.title.textContent = "Unavailable";
    }
  }

  document.getElementById("load-date-btn").addEventListener("click", () => {
    if (apodEls.dateInput.value) loadApod(apodEls.dateInput.value);
  });
  document.getElementById("today-apod-btn").addEventListener("click", () => {
    apodEls.dateInput.value = todayISO;
    loadApod();
  });
  document.getElementById("apod-fullres").addEventListener("click", (e) => {
    if (apodEls.img.classList.contains("d-none")) return;
    e.preventDefault();
    document.getElementById("lightbox-img").src = apodEls.fullres.href;
    document.getElementById("lightbox-img").alt = apodEls.img.alt;
    new bootstrap.Modal(document.getElementById("imageModal")).show();
  });

  /* ---------------------------------------------------------------
     LAUNCHES (SpaceDevs Launch Library 2)
  --------------------------------------------------------------- */
  function statusClass(name = "") {
    const n = name.toLowerCase();
    if (n.includes("go")) return "status-go";
    if (n.includes("tbd") || n.includes("hold")) return "status-tbd";
    if (n.includes("fail") || n.includes("abort")) return "status-hold";
    if (n.includes("success")) return "status-success";
    return "status-default";
  }

  function launchDateParts(iso) {
    const d = new Date(iso);
    return {
      date: d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" }),
      time: d.toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit", timeZoneName: "short" }),
    };
  }

  function featuredLaunchCard(launch) {
    const { date, time } = launchDateParts(launch.net);
    const provider = launch.launch_service_provider?.name || "Unknown provider";
    const pad = launch.pad?.name || "";
    const location = launch.pad?.location?.name || "";
    return `
      <div class="featured-launch-card">
        <div class="flex-1">
          <span class="featured-badge"><i class="fas fa-star"></i> Next Launch</span>
          <h3 class="section-title mb-2">${escapeHtml(launch.name)}</h3>
          <p class="body-copy mb-3">${escapeHtml(provider)}${pad ? ` · ${escapeHtml(pad)}` : ""}${location ? `, ${escapeHtml(location)}` : ""}</p>
          <div class="d-flex flex-wrap gap-3 tiny text-muted-2">
            <span><i class="far fa-calendar me-1"></i>${date}</span>
            <span><i class="far fa-clock me-1"></i>${time}</span>
            <span class="launch-status ${statusClass(launch.status?.name)}">${escapeHtml(launch.status?.name || "Unknown")}</span>
          </div>
        </div>
        ${launch.image?.image_url || launch.image ? `<img src="${escapeHtml(launch.image?.image_url || launch.image)}" alt="" style="width:220px;max-width:100%;border-radius:14px;object-fit:cover;height:140px;">` : ""}
      </div>`;
  }

  function launchCard(launch) {
    const { date, time } = launchDateParts(launch.net);
    const provider = launch.launch_service_provider?.name || "Unknown provider";
    return `
      <div class="col-sm-6 col-lg-4">
        <div class="launch-card">
          <span class="launch-status ${statusClass(launch.status?.name)} mb-3 d-inline-flex">${escapeHtml(launch.status?.name || "Unknown")}</span>
          <h4 class="fs-6 fw-semibold mb-1">${escapeHtml(launch.name)}</h4>
          <p class="tiny text-muted-2 mb-3">${escapeHtml(provider)}</p>
          <div class="tiny text-muted-2 d-flex flex-column gap-1">
            <span><i class="far fa-calendar me-2"></i>${date}</span>
            <span><i class="far fa-clock me-2"></i>${time}</span>
            ${launch.pad?.location?.name ? `<span><i class="fas fa-location-dot me-2"></i>${escapeHtml(launch.pad.location.name)}</span>` : ""}
          </div>
        </div>
      </div>`;
  }

  async function loadLaunches() {
    const status = document.getElementById("launches-status");
    const featured = document.getElementById("featured-launch");
    const grid = document.getElementById("launches-grid");
    const heading = document.getElementById("all-launches-heading");
    try {
      const data = await CosmosAPI.fetchLaunches(13);
      const results = data.results || [];
      status.classList.add("d-none");

      document.getElementById("launches-count").innerHTML =
        `${data.count ?? results.length}<span class="d-none d-sm-inline"> Launches</span>`;

      if (!results.length) {
        featured.innerHTML = `<p class="text-muted-2">No upcoming launches found right now.</p>`;
        return;
      }

      featured.innerHTML = featuredLaunchCard(results[0]);
      heading.classList.remove("d-none");
      grid.innerHTML = results.slice(1).map(launchCard).join("");
    } catch (err) {
      status.innerHTML = `<i class="fas fa-triangle-exclamation"></i><p>${escapeHtml(err.message || "Couldn't load launch data.")}</p>`;
    }
  }

  /* ---------------------------------------------------------------
     PLANETS
  --------------------------------------------------------------- */
  let planetsCache = [];

  function orbGradient(colors) {
    const [a, b] = colors || ["#3b82f6", "#1e3a8a"];
    return `radial-gradient(circle at 35% 30%, ${a}, ${b} 70%)`;
  }

  function planetChip(p) {
    return `
      <button type="button" class="planet-chip" data-planet="${p.id}">
        <div class="planet-orb" style="background:${orbGradient(p.color)}"></div>
        <p class="planet-name">${escapeHtml(p.englishName)}</p>
      </button>`;
  }

  function renderPlanetDetail(p) {
    document.getElementById("planet-detail-orb").style.background = orbGradient(p.color);
    document.getElementById("planet-detail-name").textContent = p.englishName;
    document.getElementById("planet-body-type-badge").textContent = p.bodyType || "Planet";
    document.getElementById("planet-detail-description").textContent = p.description || "No description available.";

    document.getElementById("planet-distance").textContent = fmtDistanceKm(p.semimajorAxis);
    document.getElementById("planet-radius").textContent = `${fmtNumber(p.meanRadius)} km`;
    document.getElementById("planet-mass").textContent = fmtMassKg(p.mass);
    document.getElementById("planet-density").textContent = p.density ? `${p.density} g/cm³` : "N/A";
    document.getElementById("planet-orbital-period").textContent = fmtDays(p.sideralOrbit);
    document.getElementById("planet-rotation").textContent = fmtRotation(p.sideralRotation);
    document.getElementById("planet-moons").textContent = moonCount(p.moons);
    document.getElementById("planet-gravity").textContent = p.gravity ? `${p.gravity} m/s²` : "N/A";

    document.getElementById("planet-discoverer").textContent = p.discoveredBy || "Known since antiquity";
    document.getElementById("planet-discovery-date").textContent = p.discoveryDate || "Ancient";
    document.getElementById("planet-body-type").textContent = p.bodyType || "Planet";
    document.getElementById("planet-volume").textContent = fmtVolume(p.vol);

    document.getElementById("planet-perihelion").textContent = fmtDistanceKm(p.perihelion);
    document.getElementById("planet-aphelion").textContent = fmtDistanceKm(p.aphelion);
    document.getElementById("planet-eccentricity").textContent = p.eccentricity ?? "N/A";
    document.getElementById("planet-inclination").textContent = p.inclination !== undefined ? `${p.inclination}°` : "N/A";
    document.getElementById("planet-axial-tilt").textContent = p.axialTilt !== undefined ? `${p.axialTilt}°` : "N/A";
    document.getElementById("planet-temp").textContent = p.avgTemp ? `${p.avgTemp - 273} °C` : "N/A";
    document.getElementById("planet-escape").textContent = p.escape ? `${(p.escape / 1000).toFixed(1)} km/s` : "N/A";

    document.getElementById("planet-facts").innerHTML = (p.facts || [])
      .map((f) => `<li><i class="fas fa-check"></i><span>${escapeHtml(f)}</span></li>`)
      .join("") || `<li><span class="text-muted-2">No quick facts available.</span></li>`;

    document.querySelectorAll(".planet-chip").forEach((chip) => {
      chip.classList.toggle("active", chip.dataset.planet === p.id);
    });
  }

  function renderComparisonTable(planets) {
    const tbody = document.getElementById("planet-comparison-tbody");
    tbody.innerHTML = planets
      .map(
        (p) => `
        <tr>
          <td class="sticky-col">
            <span class="d-inline-block rounded-circle me-2" style="width:14px;height:14px;background:${orbGradient(p.color)};vertical-align:middle;"></span>
            ${escapeHtml(p.englishName)}
          </td>
          <td>${fmtAU(p.semimajorAxis)}</td>
          <td>${fmtNumber(Math.round((p.meanRadius || 0) * 2))}</td>
          <td>${fmtMassEarth(p.mass)}</td>
          <td>${fmtDays(p.sideralOrbit)}</td>
          <td>${moonCount(p.moons)}</td>
          <td>${escapeHtml(p.bodyType || "Planet")}</td>
        </tr>`
      )
      .join("");
  }

  async function loadPlanets() {
    const grid = document.getElementById("planets-grid");
    grid.innerHTML = `<div class="apod-state py-4" style="grid-column:1/-1"><i class="fas fa-spinner fa-spin"></i><p>Loading planet data…</p></div>`;

    const { data } = await CosmosAPI.fetchPlanets();
    const order = typeof PLANET_ORDER !== "undefined" ? PLANET_ORDER : data.map((p) => p.id);
    planetsCache = order.map((id) => data.find((p) => p.id === id)).filter(Boolean);
    if (!planetsCache.length) planetsCache = data;

    grid.innerHTML = planetsCache.map(planetChip).join("");
    grid.querySelectorAll(".planet-chip").forEach((chip) => {
      chip.addEventListener("click", () => {
        const p = planetsCache.find((pl) => pl.id === chip.dataset.planet);
        if (p) renderPlanetDetail(p);
      });
    });

    renderPlanetDetail(planetsCache[2] || planetsCache[0]); // Earth by default
    renderComparisonTable(planetsCache);
  }

  /* ---------------------------------------------------------------
     SETTINGS
  --------------------------------------------------------------- */
  document.getElementById("nasa-key-input").value =
    CosmosAPI.getNasaKey() === "DEMO_KEY" ? "" : CosmosAPI.getNasaKey();
  document.getElementById("solar-key-input").value = CosmosAPI.getSolarToken();

  document.getElementById("save-settings-btn").addEventListener("click", () => {
    CosmosAPI.setKeys({
      nasaKey: document.getElementById("nasa-key-input").value.trim(),
      solarToken: document.getElementById("solar-key-input").value.trim(),
    });
    bootstrap.Modal.getInstance(document.getElementById("settingsModal"))?.hide();
    loadApod(apodEls.dateInput.value);
    loadPlanets();
  });

  /* ---------------------------------------------------------------
     Init
  --------------------------------------------------------------- */
  loadApod();
  loadLaunches();
  loadPlanets();
})();
