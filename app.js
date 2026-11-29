const input = document.querySelector("#city-search");
const results = document.querySelector(".results");
const weatherSection = document.querySelector(".weather");
const weatherCard = document.querySelector(".weather-card");
const forecastSection = document.querySelector(".forecast");

let allCities = []; // stocke temporairement les résultats de l'API pour filtrage visuel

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

    weatherSection.dataset.sky = getSky(current.weathercode);
    weatherCard.innerHTML = `
      <div class="current">
        <div class="current-place">
          <h3>${escapeHtml(city.properties.label)}</h3>
          <button id="save-fav" type="button">☆ Ajouter aux favoris</button>
        </div>
        <p class="current-temp">${Math.round(current.temperature)}<sup>°C</sup></p>
        <p class="current-meta">${getWeatherCondition(current.weathercode)}</p>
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
      saveBtn.textContent = "★ Dans vos favoris";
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
    btn.textContent = "★ Dans vos favoris";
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
    removeBtn.textContent = "×";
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
  if (code === 0) return "☀️ Ensoleillé";
  if (code <= 3) return "⛅ Partiellement nuageux";
  if (code <= 48) return "🌫️ Brouillard";
  if (code <= 67) return "🌧️ Pluie";
  if (code <= 77) return "❄️ Neige";
  if (code <= 82) return "🌦️ Averses";
  if (code <= 99) return "⛈️ Orage";
  return "☁️ Nuageux";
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
      <div class="day-cond"><small>Matin</small>${day.conditionMatin}</div>
      <div class="day-cond"><small>Soir</small>${day.conditionSoir}</div>
      <div class="day-humidity" title="Humidité moyenne">💧 ${Math.round(day.humidity)}%</div>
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
