# Weather Dashboard

A simple, client-side weather dashboard that shows current conditions and a 5‑day forecast using the OpenWeatherMap APIs. Built with plain HTML/CSS/JS and Tailwind via CDN.

## Features
- Search weather by city name
- Use current location (Geolocation API)
- Current conditions with icon, humidity, wind
- Temperature unit toggle (°C/°F) for current temp
- Dynamic background based on weather
- 5‑day forecast (daily snapshot)
- Recent searches (stored in LocalStorage)

## Getting Started

### 1) Get an API Key
This app requires an OpenWeatherMap API key.
- Sign up at `https://openweathermap.org/api`
- Copy your API key

### 2) Add your API key
Open `app.js` and set your key:
```js
const API_KEY = "YOUR_API_KEY"; // replace with your key
```

### 3) Run locally
No build step needed. Simply open `index.html` in your browser.
- On Windows, you can double‑click `index.html` or run:
```bash
start index.html
```

## Project Structure
- `index.html` — UI layout and Tailwind setup (via CDN)
- `app.js` — App logic, API calls, DOM updates

## Troubleshooting
- "Invalid API Key" or empty results: confirm your key in `app.js`.
- City not found: check spelling or try a different city.
- Geolocation denied/unavailable: use the city search instead.
- Icons not loading: ensure network access to `openweathermap.org`.
