
// API Configuration
const API_KEY = 'd56ec30e9abf243e47d70b3e297dcf2f';
const GEO_API_URL = 'https://api.openweathermap.org/geo/1.0/direct';
const WEATHER_API_URL = 'https://api.openweathermap.org/data/2.5/weather';
const ONECALL_API_URL = 'https://api.openweathermap.org/data/3.0/onecall';

// DOM Elements
const cityInput = document.getElementById('cityInput');
const searchBtn = document.getElementById('searchBtn');
const errorMessage = document.getElementById('errorMessage');
const loader = document.getElementById('loader');
const weatherDisplay = document.getElementById('weatherDisplay');
const historySection = document.getElementById('historySection');
const historyList = document.getElementById('historyList');
const clearHistoryBtn = document.getElementById('clearHistory');
const themeToggle = document.getElementById('themeToggle');

// Weather DOM Elements
const cityNameEl = document.getElementById('cityName');
const dateTimeEl = document.getElementById('dateTime');
const weatherIconEl = document.getElementById('weatherIcon');
const temperatureEl = document.getElementById('temperature');
const weatherDescEl = document.getElementById('weatherDescription');
const feelsLikeEl = document.getElementById('feelsLike');
const humidityEl = document.getElementById('humidity');
const windSpeedEl = document.getElementById('windSpeed');
const visibilityEl = document.getElementById('visibility');
const pressureEl = document.getElementById('pressure');
const sunriseEl = document.getElementById('sunrise');
const sunsetEl = document.getElementById('sunset');
const uvIndexEl = document.getElementById('uvIndex');
const uvLevelEl = document.getElementById('uvLevel');

// Initialize App
document.addEventListener('DOMContentLoaded', () => {
    initTheme();
    loadSearchHistory();
    loadLastSearchedCity();
    
    // Event Listeners
    searchBtn.addEventListener('click', handleSearch);
    cityInput.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') handleSearch();
    });
    clearHistoryBtn.addEventListener('click', clearSearchHistory);
    themeToggle.addEventListener('click', toggleTheme);
});

// Theme Functions
function initTheme() {
    const savedTheme = localStorage.getItem('weatherAppTheme') || 'light';
    document.documentElement.setAttribute('data-theme', savedTheme);
}

function toggleTheme() {
    const currentTheme = document.documentElement.getAttribute('data-theme');
    const newTheme = currentTheme === 'dark' ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', newTheme);
    localStorage.setItem('weatherAppTheme', newTheme);
}

// Search Handler
async function handleSearch() {
    const city = cityInput.value.trim();
    
    // Validate input
    if (!city) {
        showError('Please enter a city name');
        return;
    }
    
    hideError();
    showLoader();
    hideWeatherDisplay();
    
    try {
        // Get coordinates from city name
        const coordinates = await getCoordinates(city);
        
        if (!coordinates) {
            throw new Error('City not found. Please check the spelling and try again.');
        }
        
        // Get weather data
        const weatherData = await getWeatherData(coordinates.lat, coordinates.lon);
        
        // Display weather
        displayWeather(weatherData, coordinates.name, coordinates.country);
        
        // Save to history
        saveToHistory(coordinates.name, coordinates.country, weatherData);
        
        // Save as last searched city
        localStorage.setItem('lastSearchedCity', city);
        
    } catch (error) {
        showError(error.message);
    } finally {
        hideLoader();
    }
}

// API Functions
async function getCoordinates(city) {
    try {
        const response = await fetch(
            ${GEO_API_URL}?q=${encodeURIComponent(city)}&limit=1&appid=${API_KEY}
        );
        
        if (!response.ok) {
            throw new Error('Network error. Please check your connection.');
        }
        
        const data = await response.json();
        
        if (data.length === 0) {
            return null;
        }
        
        return {
            lat: data[0].lat,
            lon: data[0].lon,
            name: data[0].name,
            country: data[0].country
        };
    } catch (error) {
        if (error.message.includes('Network')) {
            throw error;
        }
        throw new Error('Failed to get location data. Please try again.');
    }
}

async function getWeatherData(lat, lon) {
    try {
        // Try One Call API 3.0 first
        let response = await fetch(
            ${ONECALL_API_URL}?lat=${lat}&lon=${lon}&exclude=minutely,alerts&units=metric&appid=${API_KEY}
        );
        
        // If One Call API fails (subscription required), fall back to basic weather API
        if (!response.ok) {
            return await getBasicWeatherData(lat, lon);
        }
        
        const data = await response.json();
        return {
            type: 'onecall',
            current: data.current,
            timezone_offset: data.timezone_offset
        };
    } catch (error) {
        // Fallback to basic weather API
        return await getBasicWeatherData(lat, lon);
    }
}

async function getBasicWeatherData(lat, lon) {
    try {
        const response = await fetch(
            ${WEATHER_API_URL}?lat=${lat}&lon=${lon}&units=metric&appid=${API_KEY}
        );
        
        if (!response.ok) {
            throw new Error('Weather data not available. Please try again later.');
        }
        
        const data = await response.json();
        return {
            type: 'basic',
            data: data
        };
    } catch (error) {
        throw new Error('Failed to fetch weather data. Please check your connection.');
    }
}

// Display Functions
function displayWeather(weatherData, cityName, country) {
    let temp, feelsLike, humidity, windSpeed, visibility, pressure;
    let description, iconCode, sunrise, sunset, uvi;
    let timezoneOffset;
    
    if (weatherData.type === 'onecall') {
        const current = weatherData.current;
        temp = Math.round(current.temp);
        feelsLike = Math.round(current.feels_like);
        humidity = current.humidity;
        windSpeed = current.wind_speed;
        visibility = current.visibility / 1000;
        pressure = current.pressure;
        description = current.weather[0].description;
        iconCode = current.weather[0].icon;
        sunrise = current.sunrise;
        sunset = current.sunset;
        uvi = current.uvi;
        timezoneOffset = weatherData.timezone_offset;
    } else {
        const data = weatherData.data;
        temp = Math.round(data.main.temp);
        feelsLike = Math.round(data.main.feels_like);
        humidity = data.main.humidity;
        windSpeed = data.wind.speed;
        visibility = data.visibility / 1000;
        pressure = data.main.pressure;
        description = data.weather[0].description;
        iconCode = data.weather[0].icon;
        sunrise = data.sys.sunrise;
        sunset = data.sys.sunset;
        uvi = null;
        timezoneOffset = data.timezone;
    }
    
    // Update DOM
    cityNameEl.textContent = ${cityName}, ${country};
    dateTimeEl.textContent = formatDateTime(timezoneOffset);
    weatherIconEl.src = https://openweathermap.org/img/wn/${iconCode}@4x.png;
    weatherIconEl.alt = description;
    temperatureEl.textContent = temp;
    weatherDescEl.textContent = description;
    feelsLikeEl.textContent = Feels like ${feelsLike}°C;
    humidityEl.textContent = ${humidity}%;
    windSpeedEl.textContent = ${windSpeed} m/s;
    visibilityEl.textContent = ${visibility.toFixed(1)} km;
    pressureEl.textContent = ${pressure} hPa;
    sunriseEl.textContent = formatTime(sunrise, timezoneOffset);
    sunsetEl.textContent = formatTime(sunset, timezoneOffset);
    
    if (uvi !== null) {
        uvIndexEl.textContent = uvi.toFixed(1);
        uvLevelEl.textContent = getUVLevel(uvi);
        uvLevelEl.className = uv-level ${getUVClass(uvi)};
    } else {
        uvIndexEl.textContent = 'N/A';
        uvLevelEl.textContent = 'Not Available';
        uvLevelEl.className = 'uv-level';
    }
    
    showWeatherDisplay();
}

// Helper Functions
function formatDateTime(timezoneOffset) {
    const now = new Date();
    const utc = now.getTime() + (now.getTimezoneOffset() * 60000);
    const cityTime = new Date(utc + (timezoneOffset * 1000));
    
    const options = {
        weekday: 'long',
        year: 'numeric',
        month: 'long',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
        hour12: true
    };
    
    return cityTime.toLocaleDateString('en-US', options);
}

function formatTime(timestamp, timezoneOffset) {
    const date = new Date((timestamp + timezoneOffset) * 1000);
    const utcDate = new Date(date.getTime() + date.getTimezoneOffset() * 60000);
    
    return utcDate.toLocaleTimeString('en-US', {
        hour: '2-digit',
        minute: '2-digit',
        hour12: true
    });
}

function getUVLevel(uvi) {
    if (uvi <= 2) return 'Low';
    if (uvi <= 5) return 'Moderate';
    if (uvi <= 7) return 'High';
    if (uvi <= 10) return 'Very High';
    return 'Extreme';
}

function getUVClass(uvi) {
    if (uvi <= 2) return 'low';
    if (uvi <= 5) return 'moderate';
    if (uvi <= 7) return 'high';
    if (uvi <= 10) return 'very-high';
    return 'extreme';
}

// LocalStorage Functions
function saveToHistory(city, country, weatherData) {
    let history = JSON.parse(localStorage.getItem('weatherSearchHistory')) || [];
    
    // Get temperature from weather data
    let temp;
    if (weatherData.type === 'onecall') {
        temp = Math.round(weatherData.current.temp);
    } else {
        temp = Math.round(weatherData.data.main.temp);
    }
    
    // Remove if already exists
    history = history.filter(item => item.city.toLowerCase() !== city.toLowerCase());
    
    // Add to beginning
    history.unshift({
        city: city,
        country: country,
        temp: temp,
        timestamp: Date.now()
    });
    
    // Keep only last 10 searches
    history = history.slice(0, 10);
    
    localStorage.setItem('weatherSearchHistory', JSON.stringify(history));
    loadSearchHistory();
}

function loadSearchHistory() {
    const history = JSON.parse(localStorage.getItem('weatherSearchHistory')) || [];
    
    if (history.length === 0) {
        historyList.innerHTML = '<p class="no-history">No recent searches</p>';
        return;
    }
    
    historyList.innerHTML = history.map(item => `
        <div class="history-item" data-city="${item.city}">
            <span class="city">${item.city}, ${item.country}</span>
            <span class="temp">${item.temp}°C</span>
            <button class="remove-btn" data-city="${item.city}" onclick="event.stopPropagation(); removeFromHistory('${item.city}')">✕</button>
        </div>
    `).join('');
    
    // Add click listeners to history items
    document.querySelectorAll('.history-item').forEach(item => {
        item.addEventListener('click', (e) => {
            if (!e.target.classList.contains('remove-btn')) {
                cityInput.value = item.dataset.city;
                handleSearch();
            }
        });
    });
}

function removeFromHistory(city) {
    let history = JSON.parse(localStorage.getItem('weatherSearchHistory')) || [];
    history = history.filter(item => item.city !== city);
    localStorage.setItem('weatherSearchHistory', JSON.stringify(history));
    loadSearchHistory();
}

function clearSearchHistory() {
    localStorage.removeItem('weatherSearchHistory');
    loadSearchHistory();
}

function loadLastSearchedCity() {
    const lastCity = localStorage.getItem('lastSearchedCity');
    if (lastCity) {
        cityInput.value = lastCity;
        handleSearch();
    }
}

// UI Helper Functions
function showError(message) {
    errorMessage.textContent = message;
    errorMessage.classList.add('show');
}

function hideError() {
    errorMessage.classList.remove('show');
}

function showLoader() {
    loader.classList.remove('hidden');
}

function hideLoader() {
    loader.classList.add('hidden');
}

function showWeatherDisplay() {
    weatherDisplay.classList.remove('hidden');
}

function hideWeatherDisplay() {
    weatherDisplay.classList.add('hidden');
}

// Make removeFromHistory available globally
window.removeFromHistory = removeFromHistory;