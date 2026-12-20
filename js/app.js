import { calculateDistanceKm, filterSpaces } from "./utils.js";

const FAVORITES_KEY = "open-study-spaces:favorites";
const THEME_KEY = "open-study-spaces:theme";
const DEFAULT_CENTER = [41.0369, 28.985];
const DEFAULT_ZOOM = 11;

const state = {
  spaces: [],
  filtered: [],
  selectedId: null,
  userLocation: null,
  favoriteIds: loadFavorites(),
  filters: {
    query: "",
    district: "all",
    wifi: false,
    outlets: false,
    open24h: false,
    quietZone: false,
    favoritesOnly: false,
  },
};

const els = {
  searchInput: document.getElementById("search-input"),
  districtSelect: document.getElementById("district-select"),
  filterChips: document.querySelectorAll("[data-filter]"),
  locateBtn: document.getElementById("locate-btn"),
  themeBtn: document.getElementById("theme-btn"),
  resultsCount: document.getElementById("results-count"),
  spacesList: document.getElementById("spaces-list"),
  statusBanner: document.getElementById("status-banner"),
};

let map;
let tileLayer;
let markersById = new Map();
let userMarker = null;

function loadFavorites() {
  try {
    const raw = localStorage.getItem(FAVORITES_KEY);
    return new Set(raw ? JSON.parse(raw) : []);
  } catch {
    return new Set();
  }
}

function saveFavorites() {
  try {
    localStorage.setItem(FAVORITES_KEY, JSON.stringify([...state.favoriteIds]));
  } catch {
    // Ignore storage errors in private browsing modes
  }
}

function showStatus(message, isError = false) {
  if (!message) {
    els.statusBanner.hidden = true;
    els.statusBanner.textContent = "";
    return;
  }
  els.statusBanner.hidden = false;
  els.statusBanner.textContent = message;
  els.statusBanner.classList.toggle("error", isError);
}

function initTheme() {
  const saved = localStorage.getItem(THEME_KEY);
  const prefersDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
  const theme = saved || (prefersDark ? "dark" : "light");
  applyTheme(theme);
}

function applyTheme(theme) {
  document.documentElement.setAttribute("data-theme", theme);
  localStorage.setItem(THEME_KEY, theme);
  els.themeBtn.textContent = theme === "dark" ? "Light Mode" : "Dark Mode";
  updateMapTiles(theme);
}

function updateMapTiles(theme) {
  if (!map) return;
  if (tileLayer) map.removeLayer(tileLayer);

  const url =
    theme === "dark"
      ? "https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png"
      : "https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png";

  tileLayer = L.tileLayer(url, {
    attribution:
      '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> &copy; <a href="https://carto.com/">CARTO</a>',
    maxZoom: 19,
  }).addTo(map);
}

function initMap() {
  map = L.map("map", { zoomControl: true }).setView(DEFAULT_CENTER, DEFAULT_ZOOM);
  const currentTheme = document.documentElement.getAttribute("data-theme") || "light";
  updateMapTiles(currentTheme);
}

function populateDistricts(spaces) {
  const districts = [...new Set(spaces.map((s) => s.district))].sort((a, b) =>
    a.localeCompare(b, "tr")
  );

  for (const district of districts) {
    const option = document.createElement("option");
    option.value = district;
    option.textContent = district;
    els.districtSelect.appendChild(option);
  }
}

function buildPopupHTML(space) {
  const mapsUrl = `https://www.google.com/maps/search/?api=1&query=${space.lat},${space.lng}`;
  const badges = [
    space.wifi ? "Wi-Fi" : null,
    space.outlets ? "Outlets" : null,
    space.quietZone ? "Quiet Zone" : null,
    space.open24h ? "24/7" : null,
  ]
    .filter(Boolean)
    .map((b) => `<span class="popup-badge">${b}</span>`)
    .join("");

  return `
    <div class="popup-content">
      <strong>${escapeHTML(space.name)}</strong>
      <p class="popup-meta">${escapeHTML(space.district)} · ${escapeHTML(space.type)}</p>
      <p class="popup-hours">${escapeHTML(space.hours)}</p>
      <div class="popup-badges">${badges}</div>
      <a href="${mapsUrl}" target="_blank" rel="noopener noreferrer" class="popup-link">
        Open in Google Maps &rarr;
      </a>
    </div>
  `;
}

function escapeHTML(str = "") {
  return String(str)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function renderMarkers(spaces) {
  for (const marker of markersById.values()) {
    map.removeLayer(marker);
  }
  markersById.clear();

  for (const space of spaces) {
    const marker = L.marker([space.lat, space.lng]).addTo(map);
    marker.bindPopup(buildPopupHTML(space));
    marker.on("click", () => {
      selectSpace(space.id, false);
    });
    markersById.set(space.id, marker);
  }
}

function renderList(spaces) {
  els.resultsCount.textContent = `${spaces.length} free study ${
    spaces.length === 1 ? "space" : "spaces"
  } found`;

  if (spaces.length === 0) {
    els.spacesList.innerHTML = `
      <div class="empty-state">
        <p>No study spaces match your filters.</p>
        <p class="muted">Try clearing some filters or contribute a new location on GitHub.</p>
      </div>
    `;
    return;
  }

  els.spacesList.innerHTML = spaces
    .map((space) => {
      const isFav = state.favoriteIds.has(space.id);
      const isSelected = state.selectedId === space.id;
      const distanceBadge =
        typeof space.distanceKm === "number"
          ? `<span class="distance-pill">${space.distanceKm.toFixed(1)} km</span>`
          : "";
      const mapsUrl = `https://www.google.com/maps/search/?api=1&query=${space.lat},${space.lng}`;

      return `
        <article class="space-card ${isSelected ? "selected" : ""}" data-id="${escapeHTML(space.id)}">
          <div class="card-header">
            <div>
              <h3>${escapeHTML(space.name)}</h3>
              <p class="card-subtitle">${escapeHTML(space.district)} · ${escapeHTML(space.type)}</p>
            </div>
            <button
              class="fav-btn ${isFav ? "active" : ""}"
              type="button"
              data-fav="${escapeHTML(space.id)}"
              aria-label="Toggle favorite"
              title="${isFav ? "Remove from saved" : "Save space"}"
            >
              ${isFav ? "★" : "☆"}
            </button>
          </div>

          <p class="card-hours">🕒 ${escapeHTML(space.hours)}</p>
          <p class="card-notes">${escapeHTML(space.notes || space.address)}</p>

          <div class="card-tags">
            ${distanceBadge}
            ${space.wifi ? '<span class="tag">Wi-Fi</span>' : ""}
            ${space.outlets ? '<span class="tag">Outlets</span>' : ""}
            ${space.quietZone ? '<span class="tag">Quiet</span>' : ""}
            ${space.open24h ? '<span class="tag highlight">24/7</span>' : ""}
          </div>

          <div class="card-actions">
            <button type="button" class="text-btn" data-focus="${escapeHTML(space.id)}">
              Show on Map
            </button>
            <a href="${mapsUrl}" target="_blank" rel="noopener noreferrer" class="text-btn">
              Directions &rarr;
            </a>
          </div>
        </article>
      `;
    })
    .join("");
}

function selectSpace(id, panToMarker = true) {
  state.selectedId = id;
  document.querySelectorAll(".space-card").forEach((card) => {
    card.classList.toggle("selected", card.dataset.id === id);
  });

  const selectedCard = document.querySelector(`.space-card[data-id="${CSS.escape(id)}"]`);
  if (selectedCard && !panToMarker) {
    selectedCard.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }

  const marker = markersById.get(id);
  if (marker && panToMarker) {
    const latLng = marker.getLatLng();
    map.flyTo(latLng, 15, { duration: 0.6 });
    marker.openPopup();
  }
}

function applyFiltersAndRender() {
  let results = filterSpaces(state.spaces, {
    ...state.filters,
    favoriteIds: state.favoriteIds,
  });

  if (state.userLocation) {
    results = results
      .map((space) => ({
        ...space,
        distanceKm: calculateDistanceKm(
          state.userLocation.lat,
          state.userLocation.lng,
          space.lat,
          space.lng
        ),
      }))
      .sort((a, b) => a.distanceKm - b.distanceKm);
  }

  state.filtered = results;
  renderList(results);
  renderMarkers(results);
}

function handleLocateUser() {
  if (!navigator.geolocation) {
    showStatus("Geolocation is not supported by your browser.", true);
    return;
  }

  showStatus("Finding your location...");
  navigator.geolocation.getCurrentPosition(
    (pos) => {
      const { latitude, longitude } = pos.coords;
      state.userLocation = { lat: latitude, lng: longitude };

      if (userMarker) map.removeLayer(userMarker);
      userMarker = L.circleMarker([latitude, longitude], {
        radius: 8,
        color: "#2563eb",
        fillColor: "#3b82f6",
        fillOpacity: 0.85,
      })
        .addTo(map)
        .bindPopup("You are here");

      map.flyTo([latitude, longitude], 13, { duration: 0.7 });
      showStatus("Sorted study spaces by distance from your location.");
      applyFiltersAndRender();
    },
    () => {
      showStatus("Unable to access location. Please allow location permissions.", true);
    }
  );
}

function bindEvents() {
  els.searchInput.addEventListener("input", (e) => {
    state.filters.query = e.target.value;
    applyFiltersAndRender();
  });

  els.districtSelect.addEventListener("change", (e) => {
    state.filters.district = e.target.value;
    applyFiltersAndRender();
  });

  els.filterChips.forEach((chip) => {
    chip.addEventListener("click", () => {
      const key = chip.dataset.filter;
      state.filters[key] = !state.filters[key];
      chip.classList.toggle("active", state.filters[key]);
      chip.setAttribute("aria-pressed", String(state.filters[key]));
      applyFiltersAndRender();
    });
  });

  els.spacesList.addEventListener("click", (e) => {
    const favBtn = e.target.closest("[data-fav]");
    if (favBtn) {
      e.stopPropagation();
      const id = favBtn.dataset.fav;
      if (state.favoriteIds.has(id)) {
        state.favoriteIds.delete(id);
      } else {
        state.favoriteIds.add(id);
      }
      saveFavorites();
      applyFiltersAndRender();
      return;
    }

    const focusBtn = e.target.closest("[data-focus]");
    if (focusBtn) {
      selectSpace(focusBtn.dataset.focus, true);
      return;
    }

    const card = e.target.closest(".space-card");
    if (card && !e.target.closest("a")) {
      selectSpace(card.dataset.id, true);
    }
  });

  els.locateBtn.addEventListener("click", handleLocateUser);

  els.themeBtn.addEventListener("click", () => {
    const current = document.documentElement.getAttribute("data-theme");
    applyTheme(current === "dark" ? "light" : "dark");
  });
}

async function init() {
  initTheme();
  initMap();
  bindEvents();

  try {
    const res = await fetch("./data/spaces.json");
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    state.spaces = await res.json();
    populateDistricts(state.spaces);
    applyFiltersAndRender();
  } catch (err) {
    showStatus(
      "Could not load data/spaces.json. If opening locally, run a local server (e.g. `python3 -m http.server 8000`).",
      true
    );
    console.error("Failed to load spaces.json:", err);
  }
}

init();
