const input = document.querySelector("input");
const results = document.querySelector(".results");
const weatherCard = document.querySelector(".weather-card");
const weatherCard2 = document.querySelector(".weather-card2");

let allCities = []; // stocke temporairement les résultats de l'API pour filtrage visuel

// 1️⃣ Écoute de la saisie utilisateur
input.addEventListener("input", async () => {
  const value = input.value.trim().toLowerCase();
  results.innerHTML = ""; // on vide la liste

  if (value.length < 2) return;

  try {
    // Fetch API pour rechercher la ville
    const res = await fetch(
      `https://api-adresse.data.gouv.fr/search/?limit=5&q=${value}`
    );
    const data = await res.json();
    allCities = data.features; // stocke pour filtrage visuel

    renderFilteredCities(value);
  } catch (err) {
    results.innerHTML = "<li>Erreur de connexion à l'API</li>";
    console.error(err);
  }
});

// 2️⃣ Filtrage visuel des données
function renderFilteredCities(filter) {
  const filtered = allCities.filter((city) =>
    city.properties.label.toLowerCase().includes(filter)
  );

  if (filtered.length === 0) {
    results.innerHTML = "<li>Aucune ville trouvée</li>";
    return;
  }

  results.innerHTML = "";
  filtered.forEach((city) => {
    const li = document.createElement("li");
    li.textContent = city.properties.label;
    li.addEventListener("click", () => {
      loadWeather(city);
      results.innerHTML = ""; // vider la liste après sélection
      input.value = city.properties.label;
    });
    results.appendChild(li);
  });
}

// 3️⃣ Fonction pour charger la météo
async function loadWeather(city) {
  const [lon, lat] = city.geometry.coordinates;
  const cityName = document.querySelector(".city-name");
  weatherCard.innerHTML = "<p>Chargement...</p>";
  try {
    const res = await fetch(
      `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current_weather=true`
    );
    const data = await res.json();
    cityName.textContent = city.properties.label;
    fetchWeather(city);
    weatherCard.innerHTML = `
      <h3>${city.properties.label}</h3>
      <div class="weather-item">
      <div class="weather-item-label">Temperature</div>
      <div class="weather-item-value date"> ${data.current_weather.temperature}°C</div>
      </div>

          <div class="weather-item">
      <div class="weather-item-label">Vent</div>
      <div class="weather-item-value date"> Vent : ${data.current_weather.windspeed} km/h</div>
      </div>

          <div class="weather-item">
      <div class="weather-item-label">Elevation</div>
      <div class="weather-item-value date"> Elevation : ${data.elevation}</div>
      </div>

          <div class="weather-item">
      <div class="weather-item-label">Latitude</div>
      <div class="weather-item-value date"> latitude : ${data.latitude}</div>
      </div>

                <div class="weather-item">
      <div class="weather-item-label">Longitude</div>
      <div class="weather-item-value date"> latitude : longitude : ${data.longitude}</div>
      </div>
     
      <button id="save-fav">⭐ Ajouter aux favoris</button>
    `;

    document.getElementById("save-fav").addEventListener("click", () => {
      saveFavorite(city);
    });
  } catch (err) {
    weatherCard.innerHTML = "<p>Impossible de récupérer la météo</p>";
    weatherCard2.innerHTML = "<p>Impossible de récupérer la météo</p>";
    console.error(err);
  }
}

// 4️⃣ Gestion des favoris
function saveFavorite(city) {
  const favs = JSON.parse(localStorage.getItem("favorites")) || [];

  if (!favs.some((fav) => fav.properties.label === city.properties.label)) {
    favs.push(city);
    localStorage.setItem("favorites", JSON.stringify(favs));
    renderFavorites();
  } else {
    alert("Cette ville est déjà dans vos favoris ⭐");
  }
}

function renderFavorites() {
  const favList = document.querySelector(".favorites ul");
  const favs = JSON.parse(localStorage.getItem("favorites")) || [];

  favList.innerHTML = "";
  favs.forEach((city, index) => {
    const li = document.createElement("li");
    li.textContent = city.properties.label;

    const removeBtn = document.createElement("button");
    removeBtn.textContent = "❌";
    removeBtn.addEventListener("click", () => {
      favs.splice(index, 1);
      localStorage.setItem("favorites", JSON.stringify(favs));
      renderFavorites();
    });

    li.addEventListener("click", () => {
      loadWeather(city);
    });

    li.appendChild(removeBtn);
    favList.appendChild(li);
  });
}

// 5️⃣ Initialisation au chargement
document.addEventListener("DOMContentLoaded", renderFavorites);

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
    const morningCodes = data.hourly.weather_code.slice(
      dayIndex + 6,
      dayIndex + 12
    );
    const eveningCodes = data.hourly.weather_code.slice(
      dayIndex + 18,
      dayIndex + 24
    );

    const morningCode = Math.round(
      morningCodes.reduce((a, b) => a + b, 0) / morningCodes.length
    );
    const eveningCode = Math.round(
      eveningCodes.reduce((a, b) => a + b, 0) / eveningCodes.length
    );

    const dateObj = new Date(date);
    const dateFormatted = dateObj.toLocaleDateString("fr-FR", {
      weekday: "long",
      day: "numeric",
      month: "long",
    });

    weatherList.push({
      date: dateFormatted,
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

  weatherList.forEach((day) => {
    const card = document.createElement("div");
    card.className = "weather-card";

    card.innerHTML = `
                    <div class="weather-item">
                        <div class="weather-item-label">Date</div>
                        <div class="weather-item-value date">${day.date}</div>
                    </div>
                    <div class="weather-item">
                        <div class="weather-item-label">Humidité</div>
                        <div class="weather-item-value humidity">💧 ${day.humidity}%</div>
                    </div>
                    <div class="weather-item">
                        <div class="weather-item-label">Matin</div>
                        <div class="weather-item-value">${day.conditionMatin}</div>
                    </div>
                    <div class="weather-item">
                        <div class="weather-item-label">Soir</div>
                        <div class="weather-item-value">${day.conditionSoir}</div>
                    </div>
                    <div class="weather-item">
                        <div class="weather-item-label">Temp. Max</div>
                        <div class="weather-item-value temp-max">🔺 ${day.tempMax}°C</div>
                    </div>
                    <div class="weather-item">
                        <div class="weather-item-label">Temp. Min</div>
                        <div class="weather-item-value temp-min">🔻 ${day.tempMin}°C</div>
                    </div>
                `;

    container.appendChild(card);
  });
}

// Fonction pour récupérer les données météo
async function fetchWeather(city) {
  const [lon, lat] = city.geometry.coordinates;
  try {
    const response = await fetch(
      `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&daily=temperature_2m_max,temperature_2m_min,relative_humidity_2m_mean,weather_code&hourly=weather_code&timezone=Europe/Paris&forecast_days=7`
    );

    if (!response.ok) {
      throw new Error("Erreur lors de la récupération des données");
    }

    const data = await response.json();
    const weatherList = processWeatherData(data);

    document.getElementById("loading").style.display = "none";
    displayWeather(weatherList);
  } catch (error) {
    document.getElementById(
      "loading"
    ).innerHTML = `❌ Erreur : ${error.message}`;
  }
}

// Lancer la récupération des données au chargement de la page
