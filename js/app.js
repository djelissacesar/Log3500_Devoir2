
const weatherCodeMap = {
    0: { desc: "Clear Sky", icon: "sun", colorClass: "state-sunny" },
    1: { desc: "Mainly Clear", icon: "cloud-sun", colorClass: "state-partly-cloudy" },
    2: { desc: "Partly Cloudy", icon: "cloud-sun", colorClass: "state-partly-cloudy" },
    3: { desc: "Overcast", icon: "cloud", colorClass: "state-cloudy" },
    45: { desc: "Foggy", icon: "cloud-fog", colorClass: "state-foggy" },
    48: { desc: "Depositing Rime Fog", icon: "cloud-fog", colorClass: "state-foggy" },
    51: { desc: "Light Drizzle", icon: "cloud-drizzle", colorClass: "state-rainy" },
    53: { desc: "Moderate Drizzle", icon: "cloud-drizzle", colorClass: "state-rainy" },
    55: { desc: "Dense Drizzle", icon: "cloud-drizzle", colorClass: "state-rainy" },
    56: { desc: "Light Freezing Drizzle", icon: "cloud-snow", colorClass: "state-snowy" },
    57: { desc: "Dense Freezing Drizzle", icon: "cloud-snow", colorClass: "state-snowy" },
    61: { desc: "Slight Rain", icon: "cloud-rain", colorClass: "state-rainy" },
    63: { desc: "Moderate Rain", icon: "cloud-rain", colorClass: "state-rainy" },
    65: { desc: "Heavy Rain", icon: "cloud-rain", colorClass: "state-rainy" },
    66: { desc: "Light Freezing Rain", icon: "cloud-snow", colorClass: "state-snowy" },
    67: { desc: "Heavy Freezing Rain", icon: "cloud-snow", colorClass: "state-snowy" },
    71: { desc: "Slight Snow Fall", icon: "snowflake", colorClass: "state-snowy" },
    73: { desc: "Moderate Snow Fall", icon: "snowflake", colorClass: "state-snowy" },
    75: { desc: "Heavy Snow Fall", icon: "snowflake", colorClass: "state-snowy" },
    77: { desc: "Snow Grains", icon: "snowflake", colorClass: "state-snowy" },
    80: { desc: "Slight Rain Showers", icon: "cloud-rain", colorClass: "state-rainy" },
    81: { desc: "Moderate Rain Showers", icon: "cloud-rain", colorClass: "state-rainy" },
    82: { desc: "Violent Rain Showers", icon: "cloud-rain", colorClass: "state-rainy" },
    85: { desc: "Slight Snow Showers", icon: "snowflake", colorClass: "state-snowy" },
    86: { desc: "Heavy Snow Showers", icon: "snowflake", colorClass: "state-snowy" },
    95: { desc: "Thunderstorm", icon: "cloud-lightning", colorClass: "state-thunderstorm" },
    96: { desc: "Thunderstorm with Hail", icon: "cloud-lightning", colorClass: "state-thunderstorm" },
    99: { desc: "Thunderstorm with Heavy Hail", icon: "cloud-lightning", colorClass: "state-thunderstorm" }
};


const weatherForm = document.getElementById('weatherForm');
const cityInput = document.getElementById('city');
const errorMessage = document.getElementById('errorMessage');
const loadingOverlay = document.getElementById('loading');

const textVille = document.getElementById('ville');
const textPays = document.getElementById('pays');
const textTemperature = document.getElementById('temperature');
const textMeteo = document.getElementById('meteo');
const textVent = document.getElementById('vent');
const textUpdate = document.getElementById('update-text');

const iconLargeContainer = document.getElementById('weather-icon-large');
const conditionIconWrapper = document.getElementById('condition-icon-wrapper');


let lastUpdateTimestamp = null;
let updateIntervalId = null;
let errorTimeoutId = null;


window.addEventListener('DOMContentLoaded', () => {

    lucide.createIcons();
    
   
    fetchWeatherData("Jacmel");
});

weatherForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const cityQuery = cityInput.value.trim();
    
    if (cityQuery === "") {
        showError("Veuillez saisir le nom d'une ville");
        return;
    }
    
    fetchWeatherData(cityQuery);
});


async function fetchWeatherData(cityName) {
    showLoading(true);
    hideError();
    
    try {

        const geocodeUrl = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(cityName)}&count=1&language=fr&format=json`;
        
        let geocodeResponse;
        try {
            geocodeResponse = await fetch(geocodeUrl);
        } catch (fetchErr) {
      
            throw new TypeError("Connexion impossible. Veuillez vérifier votre accès à internet.");
        }
        
        if (!geocodeResponse.ok) {
            // Server responds with error: 5xx indicates inaccessible, others indicate not found
            if (geocodeResponse.status >= 500) {
                throw new TypeError("Connexion impossible. Veuillez vérifier votre accès à internet.");
            } else {
                throw new Error("Aucun résultat trouvé pour cette recherche. Veuillez vérifier l'orthographe.");
            }
        }
        
        const geocodeData = await geocodeResponse.json();
        
        if (!geocodeData.results || geocodeData.results.length === 0) {
            throw new Error("Aucun résultat trouvé pour cette recherche. Veuillez vérifier l'orthographe.");
        }
        
        const cityInfo = geocodeData.results[0];
        const lat = cityInfo.latitude;
        const lon = cityInfo.longitude;
        const resolvedCity = cityInfo.name;
        const resolvedCountry = cityInfo.country || "";
        
        // Step 2: Fetch current weather metrics using coordinates
        const weatherUrl = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current_weather=true&windspeed_unit=kmh`;
        
        let weatherResponse;
        try {
            weatherResponse = await fetch(weatherUrl);
        } catch (fetchErr) {
            throw new TypeError("Connexion impossible. Veuillez vérifier votre accès à internet.");
        }
        
        if (!weatherResponse.ok) {
            if (weatherResponse.status >= 500) {
                throw new TypeError("Connexion impossible. Veuillez vérifier votre accès à internet.");
            } else {
                throw new Error("Aucun résultat trouvé pour cette recherche. Veuillez vérifier l'orthographe.");
            }
        }
        
        const weatherData = await weatherResponse.json();
        const current = weatherData.current_weather;
        
        if (!current) {
            throw new Error("Aucun résultat trouvé pour cette recherche. Veuillez vérifier l'orthographe.");
        }
        
        // Step 3: Populate the DOM with retrieved metrics
        updateUI(resolvedCity, resolvedCountry, current);
        
    } catch (err) {
        console.error(err);
        if (err.message === "Aucun résultat trouvé pour cette recherche. Veuillez vérifier l'orthographe.") {
            showError(err.message, false);
        } else {
            showError("Connexion impossible. Veuillez vérifier votre accès à internet.", true);
        }
    } finally {
        showLoading(false);
    }
}

// Function to update the DOM elements with new weather information
function updateUI(city, country, weather) {
    // Format temperature to 1 decimal place or integer
    const tempRounded = Math.round(weather.temperature * 10) / 10;
    const windSpeedRounded = Math.round(weather.windspeed * 10) / 10;
    
    textVille.textContent = city;
    textPays.textContent = country;
    textTemperature.textContent = tempRounded;
    textVent.textContent = `${windSpeedRounded} km/h`;
    
    // Map condition code to description and icon
    const code = weather.weathercode;
    const condition = weatherCodeMap[code] || { desc: "Unknown Condition", icon: "help-circle", colorClass: "state-cloudy" };
    
    textMeteo.textContent = condition.desc;
    
    // Update large central weather icon
    iconLargeContainer.innerHTML = `<i data-lucide="${condition.icon}" class="weather-large-icon ${condition.colorClass}"></i>`;
    
    // Update details section condition icon
    conditionIconWrapper.innerHTML = `<i data-lucide="${condition.icon}" class="detail-icon condition-color"></i>`;
    
    // Refresh SVG icons
    lucide.createIcons();
    
    // Track update time and run interval updater
    lastUpdateTimestamp = new Date();
    updateTimeDisplay();
    
    if (updateIntervalId) {
        clearInterval(updateIntervalId);
    }
    
    updateIntervalId = setInterval(updateTimeDisplay, 15000); // refresh every 15s
    
    // Clean search input
    cityInput.value = "";
}

// Function to update the time display footer
function updateTimeDisplay() {
    if (!lastUpdateTimestamp) return;
    
    const now = new Date();
    const diffMs = now - lastUpdateTimestamp;
    const diffSec = Math.floor(diffMs / 1000);
    const diffMin = Math.floor(diffSec / 60);
    
    if (diffSec < 45) {
        textUpdate.textContent = "Updated just now";
    } else if (diffMin < 60) {
        textUpdate.textContent = `Updated ${diffMin} ${diffMin > 1 ? 'mins' : 'min'} ago`;
    } else {
        const hours = lastUpdateTimestamp.getHours().toString().padStart(2, '0');
        const minutes = lastUpdateTimestamp.getMinutes().toString().padStart(2, '0');
        textUpdate.textContent = `Updated at ${hours}:${minutes}`;
    }
}

// Helper to show/hide the loading overlay
function showLoading(isLoading) {
    if (isLoading) {
        loadingOverlay.style.display = 'flex';
    } else {
        loadingOverlay.style.display = 'none';
    }
}

// Helper functions for error reporting with Lucide icon support
function showError(message, isNetworkError = false) {
    if (errorTimeoutId) {
        clearTimeout(errorTimeoutId);
    }
    
    const iconName = isNetworkError ? 'wifi-off' : 'alert-circle';
    errorMessage.innerHTML = `<i data-lucide="${iconName}" class="error-icon"></i><span>${message}</span>`;
    errorMessage.style.display = 'flex';
    
    // Refresh SVG icons to render the new error icon
    lucide.createIcons();
    
    // Auto-hide the error alert after 4 seconds
    errorTimeoutId = setTimeout(hideError, 4000);
}

function hideError() {
    if (errorTimeoutId) {
        clearTimeout(errorTimeoutId);
        errorTimeoutId = null;
    }
    errorMessage.style.display = 'none';
    errorMessage.innerHTML = "";
}
