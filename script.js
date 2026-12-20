/* ======================================
   WEATHERLY - WEATHER APPLICATION
   API: Open-Meteo
====================================== */

const form = document.getElementById("form");
const cityInput = document.getElementById("city");
const searchBtn = document.getElementById("searchBtn");

const statusMessage = document.getElementById("status");
const currentWeather = document.getElementById("currentWeather");
const forecast = document.getElementById("forecast");

let searchRequest = 0;


/* ======================================
   WEATHER CONDITIONS
====================================== */

const weatherConditions = {
    0: ["Clear Sky", "☀️"],
    1: ["Mainly Clear", "🌤️"],
    2: ["Partly Cloudy", "⛅"],
    3: ["Overcast", "☁️"],
    45: ["Foggy", "🌫️"],
    48: ["Foggy", "🌫️"],
    51: ["Light Drizzle", "🌦️"],
    53: ["Drizzle", "🌦️"],
    55: ["Heavy Drizzle", "🌧️"],
    61: ["Light Rain", "🌧️"],
    63: ["Moderate Rain", "🌧️"],
    65: ["Heavy Rain", "🌧️"],
    71: ["Light Snow", "🌨️"],
    73: ["Snow", "❄️"],
    75: ["Heavy Snow", "❄️"],
    80: ["Rain Showers", "🌦️"],
    81: ["Moderate Showers", "🌧️"],
    82: ["Heavy Showers", "⛈️"],
    85: ["Snow Showers", "🌨️"],
    86: ["Heavy Snow", "❄️"],
    95: ["Thunderstorm", "⛈️"],
    96: ["Thunderstorm with Hail", "⛈️"],
    99: ["Severe Thunderstorm", "⛈️"]
};


function getCondition(code) {
    return weatherConditions[code] || ["Unknown", "🌡️"];
}


/* ======================================
   LIVE DATE AND TIME
====================================== */

function updateDateTime() {

    const now = new Date();

    document.getElementById("currentDate").textContent =
        now.toLocaleDateString("en-US", {
            weekday: "long",
            day: "numeric",
            month: "long",
            year: "numeric"
        });

    document.getElementById("currentTime").textContent =
        now.toLocaleTimeString("en-US", {
            hour: "2-digit",
            minute: "2-digit",
            second: "2-digit"
        });
}

updateDateTime();

setInterval(updateDateTime, 1000);


/* ======================================
   CITY SEARCH
====================================== */

async function findCity(cityName) {

    const url = new URL(
        "https://geocoding-api.open-meteo.com/v1/search"
    );

    url.search = new URLSearchParams({
        name: cityName,
        count: 10,
        language: "en",
        format: "json"
    });

    const response = await fetch(url);

    if (!response.ok) {
        throw new Error("City search service is unavailable.");
    }

    const data = await response.json();

    if (!data.results || data.results.length === 0) {
        throw new Error("City not found.");
    }

    const exactMatches = data.results.filter(city =>
        city.name.toLowerCase() === cityName.trim().toLowerCase()
    );

    const matches = exactMatches.length
        ? exactMatches
        : data.results;

    matches.sort((a, b) =>
        (b.population || 0) - (a.population || 0)
    );

    const city = matches[0];

    return {
        name: city.name,
        country: city.country || "",
        latitude: city.latitude,
        longitude: city.longitude
    };
}


/* ======================================
   FETCH WEATHER DATA
====================================== */

async function getWeather(latitude, longitude) {

    const url = new URL(
        "https://api.open-meteo.com/v1/forecast"
    );

    url.search = new URLSearchParams({

        latitude: latitude,
        longitude: longitude,

        current:
            "temperature_2m,apparent_temperature,relative_humidity_2m,weather_code,wind_speed_10m",

        daily:
            "temperature_2m_max,temperature_2m_min,weather_code",

        forecast_days: 5,

        timezone: "auto"
    });

    const response = await fetch(url, {
        cache: "no-store"
    });

    if (!response.ok) {
        throw new Error("Weather service is unavailable.");
    }

    const data = await response.json();

    if (!data.current || !data.daily) {
        throw new Error("Weather information is incomplete.");
    }

    return data;
}


/* ======================================
   CREATE HTML ELEMENT
====================================== */

function createElement(tag, className, text) {

    const element = document.createElement(tag);

    element.className = className;
    element.textContent = text;

    return element;
}


/* ======================================
   DISPLAY CURRENT WEATHER
====================================== */

function displayCurrentWeather(city, data) {

    const current = data.current;

    const condition = getCondition(
        current.weather_code
    );

    const card = document.createElement("div");

    card.className = "weather-details";

    const location = createElement(
        "h3",
        "weather-location",
        `${city.name}, ${city.country}`
    );

    const icon = createElement(
        "div",
        "weather-icon",
        condition[1]
    );

    const temperature = createElement(
        "h2",
        "temperature",
        `${Math.round(current.temperature_2m)}°C`
    );

    const description = createElement(
        "p",
        "weather-description",
        condition[0]
    );

    card.append(
        location,
        icon,
        temperature,
        description
    );

    const details = document.createElement("div");

    details.className = "weather-info";

    const items = [

        {
            icon: "🌡️",
            label: "Feels Like",
            value: `${Math.round(current.apparent_temperature)}°C`
        },

        {
            icon: "💧",
            label: "Humidity",
            value: `${current.relative_humidity_2m}%`
        },

        {
            icon: "💨",
            label: "Wind Speed",
            value: `${current.wind_speed_10m} km/h`
        }

    ];

    items.forEach(item => {

        const box = document.createElement("div");

        box.className = "weather-info-item";

        box.append(
            createElement("span", "info-icon", item.icon),
            createElement("p", "info-label", item.label),
            createElement("h3", "info-value", item.value)
        );

        details.appendChild(box);

    });

    card.appendChild(details);

    currentWeather.replaceChildren(card);
}


/* ======================================
   DISPLAY FIVE DAY FORECAST
====================================== */

function displayForecast(data) {

    forecast.replaceChildren();

    const daily = data.daily;

    for (let i = 0; i < daily.time.length; i++) {

        const condition = getCondition(
            daily.weather_code[i]
        );

        const date = new Date(
            `${daily.time[i]}T12:00:00`
        );

        const day = date.toLocaleDateString(
            "en-US",
            { weekday: "short" }
        );

        const card = document.createElement("div");

        card.className = "forecast-card";

        card.append(

            createElement(
                "h3",
                "forecast-day",
                day
            ),

            createElement(
                "div",
                "forecast-icon",
                condition[1]
            ),

            createElement(
                "p",
                "forecast-description",
                condition[0]
            ),

            createElement(
                "p",
                "forecast-max",
                `High: ${Math.round(daily.temperature_2m_max[i])}°C`
            ),

            createElement(
                "p",
                "forecast-min",
                `Low: ${Math.round(daily.temperature_2m_min[i])}°C`
            )

        );

        forecast.appendChild(card);
    }
}


/* ======================================
   LOADING ANIMATION
====================================== */

function showLoading() {

    currentWeather.innerHTML = `
        <div class="loading-state">
            <div class="loader"></div>
            <p>Getting the latest weather updates...</p>
        </div>
    `;

    forecast.innerHTML = `
        <div class="loading-forecast">
            <div class="loader"></div>
            <p>Preparing your five-day forecast...</p>
        </div>
    `;
}


/* ======================================
   ERROR DISPLAY
====================================== */

function showError(message) {

    statusMessage.className = "status error";

    statusMessage.textContent = message;

    currentWeather.innerHTML = `
        <div class="error-state">
            <span>⚠️</span>
            <h3>Weather Unavailable</h3>
            <p>We couldn't retrieve weather information.</p>
            <p>Please check your search and try again.</p>
        </div>
    `;

    forecast.innerHTML = `
        <div class="empty-forecast">
            <p>Your forecast will appear after a successful search.</p>
        </div>
    `;
}


/* ======================================
   MAIN SEARCH FUNCTION
====================================== */

async function searchWeather(cityName) {

    const currentRequest = ++searchRequest;

    searchBtn.disabled = true;
    searchBtn.textContent = "Loading...";

    statusMessage.className = "status";

    statusMessage.textContent =
        `Searching weather for ${cityName}...`;

    showLoading();

    try {

        // Find city coordinates

        const city = await findCity(cityName);

        if (currentRequest !== searchRequest) return;

        // Fetch weather

        const weather = await getWeather(
            city.latitude,
            city.longitude
        );

        if (currentRequest !== searchRequest) return;

        // Display current weather

        displayCurrentWeather(city, weather);

        // Display forecast

        displayForecast(weather);

        // Save last searched city

        localStorage.setItem("lastCity", city.name);

        statusMessage.className = "status success";

        statusMessage.textContent =
            `Weather successfully updated for ${city.name}, ${city.country}.`;

    }

    catch (error) {

        if (currentRequest !== searchRequest) return;

        console.error("Weather Error:", error);

        if (error.message === "City not found.") {

            showError(
                "We couldn't find that city. Please check the spelling."
            );

        } else {

            showError(
                "Unable to connect to the weather service. Please try again."
            );

        }

    }

    finally {

        if (currentRequest === searchRequest) {

            searchBtn.disabled = false;

            searchBtn.textContent = "Search Weather →";
        }

    }
}


/* ======================================
   SEARCH FORM EVENT
====================================== */

form.addEventListener("submit", function(event) {

    event.preventDefault();

    const cityName = cityInput.value.trim();

    if (!cityName) {

        statusMessage.className = "status error";

        statusMessage.textContent =
            "Please enter a city name.";

        return;
    }

    searchWeather(cityName);
});


/* ======================================
   RESTORE LAST SEARCHED CITY
====================================== */

window.addEventListener("DOMContentLoaded", function() {

    const lastCity = localStorage.getItem("lastCity");

    if (lastCity) {

        cityInput.value = lastCity;

        searchWeather(lastCity);
    }

});
