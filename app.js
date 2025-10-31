        const API_KEY = "e5103872dfd9472df7a1fd116bcf67b8"; 
        // ===============

        // DOM Elements
        const cityInput = document.getElementById('city-input');
        const searchButton = document.getElementById('search-button');
        const currentLocationButton = document.getElementById('current-location-button');
        const recentSearchesContainer = document.getElementById('recent-searches-container');
        const recentSearchesSelect = document.getElementById('recent-searches-select');
        
        const errorMessage = document.getElementById('error-message');
        const errorText = document.getElementById('error-text');
        const loadingSpinner = document.getElementById('loading-spinner');
        const weatherResults = document.getElementById('weather-results');
        
        const currentCity = document.getElementById('current-city');
        const currentDate = document.getElementById('current-date');
        const currentIcon = document.getElementById('current-icon');
        const currentDescription = document.getElementById('current-description');
        const currentTemp = document.getElementById('current-temp');
        const tempToggle = document.getElementById('temp-toggle');
        const currentHumidity = document.getElementById('current-humidity');
        const currentWind = document.getElementById('current-wind');
        const extremeAlert = document.getElementById('extreme-alert');
        
        const forecastContainer = document.getElementById('forecast-container');
        const forecastTitle = document.getElementById('forecast-title');
        
        const bodyElement = document.body;

        // App state
        const RECENT_CITIES_KEY = 'weatherAppRecentCities';
        let recentCities = JSON.parse(localStorage.getItem(RECENT_CITIES_KEY)) || [];
        let currentTempData = {
            celsius: null,
            fahrenheit: null,
            isCelsius: true
        };

        // === Event Listeners ===

        // Search button click
        searchButton.addEventListener('click', handleCitySearch);

        // Enter key in input
        cityInput.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') {
                handleCitySearch();
            }
        });

        // Current location button click
        currentLocationButton.addEventListener('click', getCurrentLocationWeather);

        // Recent searches dropdown change
        recentSearchesSelect.addEventListener('change', (e) => {
            const selectedCity = e.target.value;
            if (selectedCity) {
                getWeatherByCity(selectedCity);
            }
        });

        // Temperature toggle
        tempToggle.addEventListener('click', toggleTemperatureUnit);

        // === Core Functions ===

        /**
         * Handles the city search logic.
         */
        function handleCitySearch() {
            const cityName = cityInput.value.trim();
            if (!cityName) {
                showError("Please enter a city name.");
                return;
            }
            getWeatherByCity(cityName);
            cityInput.value = ""; // Clear input after search
        }

        /**
         * Fetches weather for the user's current location.
         */
        function getCurrentLocationWeather() {
            if (!navigator.geolocation) {
                showError("Geolocation is not supported by your browser.");
                return;
            }

            showLoading();
            navigator.geolocation.getCurrentPosition(
                (position) => {
                    const { latitude, longitude } = position.coords;
                    fetchWeather(latitude, longitude);
                },
                (error) => {
                    let message;
                    switch (error.code) {
                        case error.PERMISSION_DENIED:
                            message = "User denied the request for Geolocation.";
                            break;
                        case error.POSITION_UNAVAILABLE:
                            message = "Location information is unavailable.";
                            break;
                        case error.TIMEOUT:
                            message = "The request to get user location timed out.";
                            break;
                        default:
                            message = "An unknown error occurred.";
                            break;
                    }
                    showError(message);
                    hideLoading();
                }
            );
        }

        /**
         * Fetches weather by city name.
         * @param {string} city - The name of the city.
         */
        function getWeatherByCity(city) {
            if (API_KEY === "YOUR_API_KEY") {
                showError("Invalid API Key. Please add your OpenWeatherMap API key to the script.");
                return;
            }
            showLoading();
            
            const geoApiUrl = `https://api.openweathermap.org/geo/1.0/direct?q=${city}&limit=1&appid=${API_KEY}`;
            
            fetch(geoApiUrl)
                .then(response => {
                    if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);
                    return response.json();
                })
                .then(data => {
                    if (data.length === 0) {
                        throw new Error(`City not found: "${city}"`);
                    }
                    const { lat, lon, name } = data[0];
                    fetchWeather(lat, lon, name); // Pass name to preserve casing
                })
                .catch(error => {
                    console.error("Error fetching city coordinates:", error);
                    showError(error.message);
                    hideLoading();
                });
        }

        /**
         * Fetches current weather and 5-day forecast using coordinates.
         * @param {number} lat - Latitude.
         * @param {number} lon - Longitude.
         * @param {string} [cityName] - Optional city name to display.
         */
        function fetchWeather(lat, lon, cityName = null) {
            showLoading();
            
            const weatherApiUrl = `https://api.openweathermap.org/data/2.5/weather?lat=${lat}&lon=${lon}&appid=${API_KEY}&units=metric`;
            const forecastApiUrl = `https://api.openweathermap.org/data/2.5/forecast?lat=${lat}&lon=${lon}&appid=${API_KEY}&units=metric`;

            Promise.all([
                fetch(weatherApiUrl).then(res => res.json()),
                fetch(forecastApiUrl).then(res => res.json())
            ])
            .then(([currentData, forecastData]) => {
                if (currentData.cod !== 200) {
                    throw new Error(currentData.message || "Error fetching current weather.");
                }
                if (forecastData.cod !== "200") {
                    throw new Error(forecastData.message || "Error fetching forecast.");
                }

                // Use the name from current weather data, fallback to provided name
                const finalCityName = cityName || currentData.name;
                
                updateCurrentWeather(currentData);
                updateForecast(forecastData);
                addCityToRecent(finalCityName);

                hideLoading();
                hideError();
                weatherResults.classList.remove('hidden');
            })
            .catch(error => {
                console.error("Error fetching weather data:", error);
                showError(error.message);
                hideLoading();
            });
        }

        // === UI Update Functions ===

        /**
         * Updates the DOM with current weather data.
         * @param {object} data - Current weather data from API.
         */
        function updateCurrentWeather(data) {
            const { name, main, weather, wind, dt } = data;
            const tempCelsius = main.temp;

            // Store temps for toggling
            currentTempData.celsius = tempCelsius;
            currentTempData.fahrenheit = (tempCelsius * 9/5) + 32;
            currentTempData.isCelsius = true; // Default to Celsius

            // Update DOM
            currentCity.textContent = name;
            currentDate.textContent = new Date(dt * 1000).toLocaleDateString('en-US', {
                weekday: 'long',
                year: 'numeric',
                month: 'long',
                day: 'numeric'
            });

            currentIcon.src = `https://openweathermap.org/img/wn/${weather[0].icon}@2x.png`;
            currentIcon.alt = weather[0].description;
            currentDescription.textContent = weather[0].description;
            
            currentTemp.textContent = Math.round(tempCelsius);
            tempToggle.textContent = '°C';

            currentHumidity.textContent = `Humidity: ${main.humidity}%`;
            currentWind.textContent = `Wind: ${wind.speed.toFixed(1)} m/s`;

            // Check for extreme temp (e.g., > 40°C)
            if (tempCelsius > 40) {
                extremeAlert.classList.remove('hidden');
            } else {
                extremeAlert.classList.add('hidden');
            }

            // Check for rainy background
            const weatherCondition = weather[0].main.toLowerCase();
            
            // Set dynamic background and text color based on weather
            
            // Reset text color classes first
            bodyElement.classList.remove('bg-rainy');
            forecastTitle.classList.remove('text-white');

            switch (weatherCondition) {
                case 'rain':
                case 'drizzle':
                case 'thunderstorm':
                    bodyElement.style.backgroundImage = "url('https://placehold.co/1920x1080/6b7280/FFFFFF?text=Rainy+Day')";
                    bodyElement.classList.add('bg-rainy'); // Add class for white text
                    forecastTitle.classList.add('text-white');
                    break;
                case 'snow':
                    bodyElement.style.backgroundImage = "url('https://placehold.co/1920x1080/f0f9ff/333333?text=Snowy+Day')";
                    // Uses default dark text
                    break;
                case 'clear':
                    bodyElement.style.backgroundImage = "url('https://placehold.co/1920x1080/87ceeb/FFFFFF?text=Clear+Sky')";
                    // Uses default dark text (you might need a .dark-text class if your image is too light)
                    break;
                case 'clouds':
                    bodyElement.style.backgroundImage = "url('https://placehold.co/1920x1080/b0c4de/333333?text=Cloudy+Sky')";
                    // Uses default dark text
                    break;
                default: // 'mist', 'fog', 'haze', etc.
                    bodyElement.style.backgroundImage = "url('https://placehold.co/1920x1080/d3d3d3/333333?text=Misty+Day')";
                    // Uses default dark text
                    break;
            }
        }

        /**
         * Updates the 5-day forecast display.
         * @param {object} data - 5-day forecast data from API.
         */
        function updateForecast(data) {
            forecastContainer.innerHTML = ''; // Clear old forecast

            // Filter to get one forecast per day (around noon)
            const dailyForecasts = data.list.filter(item => 
                item.dt_txt.includes("12:00:00")
            );
            
            // If no noon forecasts, use the first one for each day
            if (dailyForecasts.length < 5) {
                const uniqueDays = {};
                for (const item of data.list) {
                    const date = item.dt_txt.split(' ')[0];
                    if (!uniqueDays[date]) {
                        uniqueDays[date] = item;
                    }
                }
                dailyForecasts.length = 0; // Clear array
                // Get next 5 days, skipping today if already present
                Object.values(uniqueDays).slice(1, 6).forEach(item => dailyForecasts.push(item));
            }


            dailyForecasts.forEach(day => {
                const card = createForecastCard(day);
                forecastContainer.appendChild(card);
            });
        }

        /**
         * Creates a single forecast card element.
         * @param {object} dayData - Forecast data for a single day.
         * @returns {HTMLElement} The forecast card element.
         */
        function createForecastCard(dayData) {
            const { dt, main, weather, wind } = dayData;
            
            const card = document.createElement('div');
            card.className = 'p-4 bg-white shadow-md rounded-lg border border-gray-200 text-gray-800';

            const date = new Date(dt * 1000);
            const dateString = date.toLocaleDateString('en-US', { weekday: 'short' });
            const shortDate = date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });

            card.innerHTML = `
                <p class="font-bold text-center text-lg">${dateString}</p>
                <p class="text-sm text-center text-gray-600 mb-2">${shortDate}</p>
                <img src="https://openweathermap.org/img/wn/${weather[0].icon}.png" alt="${weather[0].description}" class="w-16 h-16 mx-auto">
                <p class="text-2xl font-bold text-center my-2">${Math.round(main.temp)}°C</p>
                <div class="text-xs text-gray-700 space-y-1 mt-3">
                    <p class="flex items-center">
                        <svg class="w-4 h-4 mr-1.5" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 18a6 6 0 000-12 6 6 0 000 12z"></path><path d="M12 18s-3-2-3-6a3 3 0 016 0c0 4-3 6-3 6z"></path><path d="M12 12a1 1 0 100-2 1 1 0 000 2z"></path></svg>
                        ${main.humidity}%
                    </p>
                    <p class="flex items-center">
                        <svg class="w-4 h-4 mr-1.5" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 19l-7-7 7-7 7 7-7 7z"></path><path d="M12 12H5"></path></svg>
                        ${wind.speed.toFixed(1)} m/s
                    </p>
                </div>
            `;
            return card;
        }

        /**
         * Toggles the current temperature between Celsius and Fahrenheit.
         */
        function toggleTemperatureUnit() {
            if (currentTempData.isCelsius) {
                // Switch to Fahrenheit
                currentTemp.textContent = Math.round(currentTempData.fahrenheit);
                tempToggle.textContent = '°F';
                currentTempData.isCelsius = false;
            } else {
                // Switch to Celsius
                currentTemp.textContent = Math.round(currentTempData.celsius);
                tempToggle.textContent = '°C';
                currentTempData.isCelsius = true;
            }
        }

        // === Utility Functions ===

        /**
         * Adds a city to the recent cities list and local storage.
         * @param {string} city - The city name to add.
         */
        function addCityToRecent(city) {
            // Normalize city name for comparison (e.g., "london" vs "London")
            const normalizedCity = city.toLowerCase();
            
            // Remove if already exists to move it to the top
            recentCities = recentCities.filter(c => c.toLowerCase() !== normalizedCity);

            // Add new city to the beginning
            recentCities.unshift(city);

            // Limit to 5 recent cities
            if (recentCities.length > 5) {
                recentCities = recentCities.slice(0, 5);
            }

            // Save to local storage
            localStorage.setItem(RECENT_CITIES_KEY, JSON.stringify(recentCities));

            // Update dropdown
            updateRecentCitiesDropdown();
        }

        /**
         * Populates the recent cities dropdown from local storage.
         */
        function updateRecentCitiesDropdown() {
            if (recentCities.length > 0) {
                recentSearchesSelect.innerHTML = '<option value="">Select a recent city...</option>'; // Add a placeholder
                recentCities.forEach(city => {
                    const option = document.createElement('option');
                    option.value = city;
                    option.textContent = city;
                    recentSearchesSelect.appendChild(option);
                });
                recentSearchesContainer.classList.remove('hidden');
            } else {
                recentSearchesContainer.classList.add('hidden');
            }
        }

        /**
         * Shows the loading spinner and hides results.
         */
        function showLoading() {
            loadingSpinner.classList.remove('hidden');
            weatherResults.classList.add('hidden');
            hideError();
        }

        /**
         * Hides the loading spinner.
         */
        function hideLoading() {
            loadingSpinner.classList.add('hidden');
        }

        /**
         * Displays an error message.
         * @param {string} message - The error message to show.
         */
        function showError(message) {
            errorText.textContent = message;
            errorMessage.classList.remove('hidden');
        }

        /**
         * Hides the error message.
         */
        function hideError() {
            errorMessage.classList.add('hidden');
        }

        // === Initialization ===
        
        // Populate recent cities on page load
        updateRecentCitiesDropdown();

        // Check for API key on load
        if (API_KEY === "YOUR_API_KEY") {
            showError("Welcome! Please add your OpenWeatherMap API key to the <script> section in this HTML file to use the app.");
        }
