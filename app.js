const input = document.querySelector("#city-search");
const results = document.querySelector(".results");
const weatherSection = document.querySelector(".weather");
const weatherCard = document.querySelector(".weather-card");
const forecastSection = document.querySelector(".forecast");

let allCities = []; // stocke temporairement les résultats de l'API pour filtrage visuel

// Icônes au trait (tracés lucide), une seule famille pour toute l'app
const CLOUD = '<path d="M4 14.899A7 7 0 1 1 15.71 8h1.79a4.5 4.5 0 0 1 2.5 8.242"/>';
const ICONS = {
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2"/><path d="M12 20v2"/><path d="m4.93 4.93 1.41 1.41"/><path d="m17.66 17.66 1.41 1.41"/><path d="M2 12h2"/><path d="M20 12h2"/><path d="m6.34 17.66-1.41 1.41"/><path d="m19.07 4.93-1.41 1.41"/>',
  "cloud-sun": '<path d="M12 2v2"/><path d="m4.93 4.93 1.41 1.41"/><path d="M20 12h2"/><path d="m19.07 4.93-1.41 1.41"/><path d="M15.947 12.65a4 4 0 0 0-5.925-4.128"/><path d="M13 22H7a5 5 0 1 1 4.9-6H13a3 3 0 0 1 0 6Z"/>',
  cloud: '<path d="M17.5 19H9a7 7 0 1 1 6.71-9h1.79a4.5 4.5 0 1 1 0 9Z"/>',
  fog: CLOUD + '<path d="M16 17H7"/><path d="M17 21H9"/>',
  rain: CLOUD + '<path d="M16 14v6"/><path d="M8 14v6"/><path d="M12 16v6"/>',
  showers: CLOUD + '<path d="M8 19v1"/><path d="M8 14v1"/><path d="M16 19v1"/><path d="M16 14v1"/><path d="M12 21v1"/><path d="M12 16v1"/>',
  snow: '<path d="M2 12h20"/><path d="M12 2v20"/><path d="m20 16-4-4 4-4"/><path d="m4 8 4 4-4 4"/><path d="m16 4-4 4-4-4"/><path d="m8 20 4-4 4 4"/>',
  storm: '<path d="M6 16.326A7 7 0 1 1 15.71 8h1.79a4.5 4.5 0 0 1 .5 8.973"/><path d="m13 12-3 5h4l-3 5"/>',
  droplet: '<path d="M12 22a7 7 0 0 0 7-7c0-2-1-3.9-3-5.5s-3.5-4-4-6.5c-.5 2.5-2 4.9-4 6.5C6 11.1 5 13 5 15a7 7 0 0 0 7 7z"/>',
  star: '<path d="M11.525 2.295a.53.53 0 0 1 .95 0l2.31 4.679a2.123 2.123 0 0 0 1.595 1.16l5.166.756a.53.53 0 0 1 .294.904l-3.736 3.638a2.123 2.123 0 0 0-.611 1.878l.882 5.14a.53.53 0 0 1-.771.56l-4.618-2.428a2.122 2.122 0 0 0-1.973 0L6.396 21.01a.53.53 0 0 1-.77-.56l.881-5.139a2.122 2.122 0 0 0-.611-1.879L2.16 9.795a.53.53 0 0 1 .294-.906l5.165-.755a2.122 2.122 0 0 0 1.597-1.16z"/>',
  x: '<path d="M18 6 6 18"/><path d="m6 6 12 12"/>',
};

function icon(name, size = 16, stroke = 1.5) {
  return `<svg class="icon" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${stroke}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[name]}</svg>`;
}

const SAVED_LABEL = `${icon("star")}<span>Dans vos favoris</span>`;

// Petite protection contre l'injection HTML dans les textes venant des API
function escapeHtml(text) {
  return String(text).replace(/[&<>"']/g, (c) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;",
  })[c]);
}

// 1️⃣ Écoute de la saisie utilisateur
input.addEventListener("input", async () => {
  const value = input.value.trim().toLowerCase();
  results.innerHTML = ""; // on vide la liste

  if (value.length < 2) return;

  try {
    // Fetch API pour rechercher la ville
    const res = await fetch(
      `https://api-adresse.data.gouv.fr/search/?limit=5&q=${encodeURIComponent(value)}`
    );
    const data = await res.json();
    allCities = data.features; // stocke pour filtrage visuel

    renderFilteredCities(value);
  } catch (err) {
    results.innerHTML =
      '<li class="is-info">Recherche indisponible. Vérifiez votre connexion.</li>';
    console.error(err);
  }
});

// 2️⃣ Filtrage visuel des données
function renderFilteredCities(filter) {
  const filtered = allCities.filter((city) =>
    city.properties.label.toLowerCase().includes(filter)
  );

  if (filtered.length === 0) {
    results.innerHTML = '<li class="is-info">Aucune ville ne correspond.</li>';
    return;
  }

  results.innerHTML = "";
  filtered.forEach((city) => {
    const li = document.createElement("li");
    li.textContent = city.properties.label;
    li.tabIndex = 0;

    const select = () => {
      loadWeather(city);
      results.innerHTML = ""; // vider la liste après sélection
      input.value = city.properties.label;
    };
    li.addEventListener("click", select);
    li.addEventListener("keydown", (e) => {
      if (e.key === "Enter") select();
    });
    results.appendChild(li);
  });
}

// Associe un code météo à une ambiance pour colorer le panneau principal
function getSky(code) {
  if (code === 0 || code === 1) return "clear";
  if (code <= 3) return "cloudy";
  if (code <= 48) return "fog";
  if (code <= 67) return "rain";
  if (code <= 77) return "snow";
  if (code <= 82) return "rain";
  if (code <= 86) return "snow";
  return "storm";
}

// 3️⃣ Fonction pour charger la météo
async function loadWeather(city) {
  const [lon, lat] = city.geometry.coordinates;
  const cityName = document.querySelector(".city-name");
  weatherCard.innerHTML = '<p class="weather-empty">Chargement…</p>';
  try {
    const res = await fetch(
      `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current_weather=true`
    );
    const data = await res.json();
    const current = data.current_weather;

    cityName.textContent = `à ${city.properties.city || city.properties.label}`;
    fetchWeather(city);

    const condition = getWeatherCondition(current.weathercode);
    weatherSection.dataset.sky = getSky(current.weathercode);
    weatherCard.innerHTML = `
      <div class="current">
        <div class="current-place">
          <h3>${escapeHtml(city.properties.label)}</h3>
          <button id="save-fav" type="button">${icon("star")}<span>Ajouter aux favoris</span></button>
        </div>
        <p class="current-temp">${Math.round(current.temperature)}<sup>°C</sup></p>
        <p class="current-meta">${icon(condition.icon, 56, 1.25)}<span>${condition.label}</span></p>
        <dl class="current-facts">
          <div><dt>Vent</dt><dd>${current.windspeed} km/h</dd></div>
          <div><dt>Altitude</dt><dd>${Math.round(data.elevation)} m</dd></div>
          <div><dt>Coordonnées</dt><dd>${data.latitude.toFixed(2)}, ${data.longitude.toFixed(2)}</dd></div>
        </dl>
      </div>
    `;

    const saveBtn = document.getElementById("save-fav");
    const favs = JSON.parse(localStorage.getItem("favorites")) || [];
    if (favs.some((fav) => fav.properties.label === city.properties.label)) {
      saveBtn.innerHTML = SAVED_LABEL;
      saveBtn.disabled = true;
    }
    saveBtn.addEventListener("click", () => {
      saveFavorite(city);
    });
  } catch (err) {
    weatherSection.dataset.sky = "idle";
    weatherCard.innerHTML =
      '<p class="weather-empty">La météo de cette ville est indisponible. Réessayez dans un instant.</p>';
    console.error(err);
  }
}

// 4️⃣ Gestion des favoris
function saveFavorite(city) {
  const favs = JSON.parse(localStorage.getItem("favorites")) || [];
  const btn = document.getElementById("save-fav");

  if (!favs.some((fav) => fav.properties.label === city.properties.label)) {
    favs.push(city);
    localStorage.setItem("favorites", JSON.stringify(favs));
    renderFavorites();
  }
  if (btn) {
    btn.innerHTML = SAVED_LABEL;
    btn.disabled = true;
  }
}

function renderFavorites() {
  const favList = document.querySelector(".favorites ul");
  const favs = JSON.parse(localStorage.getItem("favorites")) || [];

  favList.innerHTML = "";
  favs.forEach((city, index) => {
    const li = document.createElement("li");
    li.tabIndex = 0;

    const label = document.createElement("span");
    label.textContent = city.properties.label;

    const removeBtn = document.createElement("button");
    removeBtn.type = "button";
    removeBtn.innerHTML = icon("x");
    removeBtn.setAttribute("aria-label", `Retirer ${city.properties.label} des favoris`);
    removeBtn.addEventListener("click", (e) => {
      e.stopPropagation(); // ne pas recharger la météo en supprimant
      favs.splice(index, 1);
      localStorage.setItem("favorites", JSON.stringify(favs));
      renderFavorites();
    });

    li.addEventListener("click", () => loadWeather(city));
    li.addEventListener("keydown", (e) => {
      if (e.key === "Enter" && e.target === li) loadWeather(city);
    });

    li.append(label, removeBtn);
    favList.appendChild(li);
  });
}

// 5️⃣ Initialisation au chargement
document.addEventListener("DOMContentLoaded", () => {
  renderFavorites();

  // Affiche directement la météo du premier favori, s'il y en a un
  const favs = JSON.parse(localStorage.getItem("favorites")) || [];
  if (favs.length > 0) {
    loadWeather(favs[0]);
  }
});

// Fonction pour obtenir la condition météo en français
function getWeatherCondition(code) {
  if (code === 0) return { label: "Ensoleillé", icon: "sun" };
  if (code <= 2) return { label: "Éclaircies", icon: "cloud-sun" };
  if (code === 3) return { label: "Couvert", icon: "cloud" };
  if (code <= 48) return { label: "Brouillard", icon: "fog" };
  if (code <= 67) return { label: "Pluie", icon: "rain" };
  if (code <= 77) return { label: "Neige", icon: "snow" };
  if (code <= 82) return { label: "Averses", icon: "showers" };
  if (code <= 86) return { label: "Neige", icon: "snow" };
  if (code <= 99) return { label: "Orage", icon: "storm" };
  return { label: "Nuageux", icon: "cloud" };
}

function conditionHtml(condition) {
  return `<span class="cond">${icon(condition.icon)}${condition.label}</span>`;
}

// Fonction pour traiter les données météo
function processWeatherData(data) {
  const weatherList = [];

  data.daily.time.forEach((date, index) => {
    // Extraire les codes météo du matin (6h-12h) et du soir (18h-23h)
    const dayIndex = index * 24;
    const morningCodes = data.hourly.weather_code.slice(dayIndex + 6, dayIndex + 12);
    const eveningCodes = data.hourly.weather_code.slice(dayIndex + 18, dayIndex + 24);

    const morningCode = Math.round(
      morningCodes.reduce((a, b) => a + b, 0) / morningCodes.length
    );
    const eveningCode = Math.round(
      eveningCodes.reduce((a, b) => a + b, 0) / eveningCodes.length
    );

    const dateObj = new Date(date);
    weatherList.push({
      weekday: dateObj.toLocaleDateString("fr-FR", { weekday: "long" }),
      dayMonth: dateObj.toLocaleDateString("fr-FR", { day: "numeric", month: "long" }),
      humidity: data.daily.relative_humidity_2m_mean[index],
      conditionMatin: getWeatherCondition(morningCode),
      conditionSoir: getWeatherCondition(eveningCode),
      tempMax: data.daily.temperature_2m_max[index],
      tempMin: data.daily.temperature_2m_min[index],
    });
  });

  return weatherList;
}

// Fonction pour afficher les données
function displayWeather(weatherList) {
  const container = document.getElementById("weather-list");
  container.innerHTML = "";

  // Bornes de la semaine pour positionner les barres de température
  const weekMin = Math.min(...weatherList.map((d) => d.tempMin));
  const weekMax = Math.max(...weatherList.map((d) => d.tempMax));
  const span = weekMax - weekMin || 1;

  weatherList.forEach((day, i) => {
    const row = document.createElement("div");
    row.className = "day";

    const left = ((day.tempMin - weekMin) / span) * 100;
    const width = ((day.tempMax - day.tempMin) / span) * 100;

    row.innerHTML = `
      <div class="day-date">
        ${i === 0 ? "Aujourd'hui" : day.weekday}
        <small>${day.dayMonth}</small>
      </div>
      <div class="day-cond"><small>Matin</small>${conditionHtml(day.conditionMatin)}</div>
      <div class="day-cond"><small>Soir</small>${conditionHtml(day.conditionSoir)}</div>
      <div class="day-humidity" title="Humidité moyenne">${icon("droplet")}${Math.round(day.humidity)} %</div>
      <div class="range" aria-label="Minimum ${day.tempMin}°C, maximum ${day.tempMax}°C">
        <span class="temp-min">${Math.round(day.tempMin)}°</span>
        <span class="range-track"><span class="range-fill" style="left:${left}%;width:${Math.max(width, 2)}%"></span></span>
        <span class="temp-max">${Math.round(day.tempMax)}°</span>
      </div>
    `;

    container.appendChild(row);
  });
}

// Fonction pour récupérer les données météo
async function fetchWeather(city) {
  const [lon, lat] = city.geometry.coordinates;
  const loading = document.getElementById("loading");
  forecastSection.hidden = false;
  loading.style.display = "block";
  loading.textContent = "Chargement des prévisions…";
  document.getElementById("weather-list").innerHTML = "";

  try {
    const response = await fetch(
      `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&daily=temperature_2m_max,temperature_2m_min,relative_humidity_2m_mean,weather_code&hourly=weather_code&timezone=Europe/Paris&forecast_days=7`
    );

    if (!response.ok) {
      throw new Error("le service de prévisions ne répond pas");
    }

    const data = await response.json();
    const weatherList = processWeatherData(data);

    loading.style.display = "none";
    displayWeather(weatherList);
  } catch (error) {
    loading.textContent = `Prévisions indisponibles : ${error.message}. Réessayez dans un instant.`;
  }
}
