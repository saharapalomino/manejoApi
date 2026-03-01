/**
 * ═══════════════════════════════════════════════════════════════
 * EJERCICIO 2 — APP DEL CLIMA
 * API: Open-Meteo (https://open-meteo.com)
 *
 * ¿Por qué Open-Meteo?
 *  ✅ 100% gratuita, sin API Key ni registro
 *  ✅ Sin tarjeta de crédito
 *  ✅ CORS habilitado — funciona directo desde el navegador
 *  ✅ Datos reales de servicios meteorológicos oficiales (NOAA, DWD)
 *  ✅ Hasta 10.000 llamadas/día gratis
 *
 * FLUJO DE DOS PASOS:
 *  1. Geocodificación → convierte "Bogotá" en { lat: 4.71, lon: -74.07 }
 *     GET https://geocoding-api.open-meteo.com/v1/search?name=bogota
 *  2. Clima → usa las coordenadas para pedir el tiempo actual
 *     GET https://api.open-meteo.com/v1/forecast?latitude=...&longitude=...
 *
 * CONCEPTOS APLICADOS:
 *  ✔ async / await          → dos fetch encadenados en secuencia
 *  ✔ try / catch / finally  → manejo robusto de errores
 *  ✔ Validación de input    → antes de hacer cualquier petición
 *  ✔ Estados de UI          → loading → success | error
 *  ✔ URLSearchParams        → construcción limpia de query strings
 * ═══════════════════════════════════════════════════════════════
 */

/* ────────────────────────────────────────────────────────────
   CONFIGURACIÓN
──────────────────────────────────────────────────────────── */
const WEATHER_CONFIG = {
  GEO_URL:      'https://geocoding-api.open-meteo.com/v1/search',
  FORECAST_URL: 'https://api.open-meteo.com/v1/forecast',
};

/* ────────────────────────────────────────────────────────────
   MAPA DE CÓDIGOS WMO → descripción e ícono emoji
   Open-Meteo usa códigos WMO estándar para describir el clima.
   Docs: https://open-meteo.com/en/docs#weathervariables
──────────────────────────────────────────────────────────── */
const WMO_CODES = {
  0:  { desc: 'Cielo despejado',        icon: '☀️' },
  1:  { desc: 'Principalmente despejado', icon: '🌤️' },
  2:  { desc: 'Parcialmente nublado',   icon: '⛅' },
  3:  { desc: 'Nublado',                icon: '☁️' },
  45: { desc: 'Neblina',                icon: '🌫️' },
  48: { desc: 'Escarcha',               icon: '🌫️' },
  51: { desc: 'Llovizna ligera',        icon: '🌦️' },
  53: { desc: 'Llovizna moderada',      icon: '🌦️' },
  55: { desc: 'Llovizna intensa',       icon: '🌧️' },
  61: { desc: 'Lluvia ligera',          icon: '🌧️' },
  63: { desc: 'Lluvia moderada',        icon: '🌧️' },
  65: { desc: 'Lluvia intensa',         icon: '🌧️' },
  71: { desc: 'Nieve ligera',           icon: '🌨️' },
  73: { desc: 'Nieve moderada',         icon: '❄️' },
  75: { desc: 'Nieve intensa',          icon: '❄️' },
  80: { desc: 'Chubascos ligeros',      icon: '🌦️' },
  81: { desc: 'Chubascos moderados',    icon: '🌧️' },
  82: { desc: 'Chubascos violentos',    icon: '⛈️' },
  95: { desc: 'Tormenta eléctrica',     icon: '⛈️' },
  99: { desc: 'Tormenta con granizo',   icon: '⛈️' },
};

/* ────────────────────────────────────────────────────────────
   REFERENCIAS AL DOM
──────────────────────────────────────────────────────────── */
const weatherDOM = {
  input:      document.getElementById('city-input'),
  btn:        document.getElementById('btn-search-weather'),
  validation: document.getElementById('weather-validation'),
  loader:     document.getElementById('weather-loader'),
  error:      document.getElementById('weather-error'),
  errMsg:     document.getElementById('weather-error-msg'),
  card:       document.getElementById('weather-card'),
  city:       document.getElementById('weather-city'),
  country:    document.getElementById('weather-country'),
  icon:       document.getElementById('weather-icon'),
  temp:       document.getElementById('weather-temp'),
  desc:       document.getElementById('weather-desc'),
  feels:      document.getElementById('weather-feels'),
  humidity:   document.getElementById('weather-humidity'),
  wind:       document.getElementById('weather-wind'),
  visibility: document.getElementById('weather-visibility'),
};

/* ────────────────────────────────────────────────────────────
   PASO 1 — fetchCoordinates(cityName)
   ▸ Llama a la API de geocodificación de Open-Meteo.
   ▸ Devuelve { name, country, latitude, longitude }.
   ▸ Lanza error si la ciudad no existe (results vacío).
──────────────────────────────────────────────────────────── */
async function fetchCoordinates(cityName) {
  const params = new URLSearchParams({
    name:     cityName,
    count:    1,          // solo el primer resultado
    language: 'es',
    format:   'json',
  });

  const response = await fetch(`${WEATHER_CONFIG.GEO_URL}?${params}`);

  if (!response.ok) {
    throw new Error(`Error en geocodificación: ${response.status}`);
  }

  const data = await response.json();

  // La API devuelve results vacío si no encuentra la ciudad
  if (!data.results || data.results.length === 0) {
    throw new Error(
      `Ciudad "${cityName}" no encontrada. Verifica el nombre e intenta de nuevo.`
    );
  }

  const { name, country, latitude, longitude } = data.results[0];
  return { name, country, latitude, longitude };
}

/* ────────────────────────────────────────────────────────────
   PASO 2 — fetchWeatherData(lat, lon)
   ▸ Llama a la API de pronóstico con las coordenadas.
   ▸ Pedimos variables específicas en current_weather y hourly.
   ▸ Devuelve el objeto completo de la respuesta.
──────────────────────────────────────────────────────────── */
async function fetchWeatherData(latitude, longitude) {
  const params = new URLSearchParams({
    latitude,
    longitude,
    current_weather:      true,
    hourly:               'relativehumidity_2m,apparent_temperature,visibility',
    timezone:             'auto',     // detecta la zona horaria automáticamente
    forecast_days:        1,
    wind_speed_unit:      'ms',       // m/s
  });

  const response = await fetch(`${WEATHER_CONFIG.FORECAST_URL}?${params}`);

  if (!response.ok) {
    throw new Error(`Error al obtener el clima: ${response.status}`);
  }

  return await response.json();
}

/* ────────────────────────────────────────────────────────────
   CAPA DE VISTA — renderWeather(location, weatherData)
   ▸ Combina los datos de ubicación con los del clima.
   ▸ Extrae los datos hourly del índice de la hora actual.
──────────────────────────────────────────────────────────── */
function renderWeather(location, weatherData) {
  const cw = weatherData.current_weather;

  // Los datos hourly vienen en arrays de 24 valores (uno por hora).
  // Buscamos el índice que corresponde a la hora actual.
  const hourlyTimes = weatherData.hourly.time;
  const now = new Date();
  // Formato de la API: "2024-01-15T14:00" → buscamos la hora actual
  const currentHourStr = now.toISOString().slice(0, 13) + ':00';
  const hourIndex = hourlyTimes.findIndex(t => t === currentHourStr);
  // Si no encontramos la hora exacta, usamos índice 0 como fallback
  const idx = hourIndex !== -1 ? hourIndex : 0;

  // Extraer variables del índice encontrado
  const humidity    = weatherData.hourly.relativehumidity_2m[idx];
  const feelsLike   = weatherData.hourly.apparent_temperature[idx];
  const visibility  = weatherData.hourly.visibility[idx];

  // Código WMO → descripción + emoji
  const wmo = WMO_CODES[cw.weathercode] || { desc: 'Clima desconocido', icon: '🌡️' };

  // Poblar el DOM
  weatherDOM.city.textContent       = location.name;
  weatherDOM.country.textContent    = `📍 ${location.country}`;
  weatherDOM.temp.textContent       = Math.round(cw.temperature);
  weatherDOM.desc.textContent       = wmo.desc;
  weatherDOM.feels.textContent      = `${Math.round(feelsLike)}°C`;
  weatherDOM.humidity.textContent   = `${humidity ?? '--'}%`;
  weatherDOM.wind.textContent       = `${cw.windspeed} m/s`;
  weatherDOM.visibility.textContent = visibility
    ? `${(visibility / 1000).toFixed(1)} km`
    : '-- km';

  // Usar el emoji como "ícono" (ocultamos el <img> y usamos un span)
  weatherDOM.icon.style.display = 'none'; // ocultar img de OpenWeather
  let emojiEl = document.getElementById('weather-emoji-icon');
  if (!emojiEl) {
    emojiEl = document.createElement('span');
    emojiEl.id = 'weather-emoji-icon';
    emojiEl.style.cssText = 'font-size:3.5rem; line-height:1;';
    weatherDOM.icon.parentNode.appendChild(emojiEl);
  }
  emojiEl.textContent = wmo.icon;

  weatherDOM.card.classList.remove('hidden');
}

/* ────────────────────────────────────────────────────────────
   VALIDACIÓN
──────────────────────────────────────────────────────────── */
function validateCityInput(value) {
  if (!value.trim()) {
    showWeatherValidation('⚠ Por favor escribe el nombre de una ciudad.');
    return false;
  }
  if (value.trim().length < 2) {
    showWeatherValidation('⚠ El nombre debe tener al menos 2 caracteres.');
    return false;
  }
  hideWeatherValidation();
  return true;
}

/* ────────────────────────────────────────────────────────────
   HELPERS DE UI
──────────────────────────────────────────────────────────── */
function showWeatherValidation(msg) {
  weatherDOM.validation.textContent = msg;
  weatherDOM.validation.classList.remove('hidden');
}
function hideWeatherValidation() {
  weatherDOM.validation.classList.add('hidden');
}
function setWeatherUIState(state) {
  weatherDOM.loader.classList.add('hidden');
  weatherDOM.error.classList.add('hidden');
  weatherDOM.card.classList.add('hidden');
  if (state === 'loading') weatherDOM.loader.classList.remove('hidden');
  if (state === 'error')   weatherDOM.error.classList.remove('hidden');
  if (state === 'success') weatherDOM.card.classList.remove('hidden');
}

/* ────────────────────────────────────────────────────────────
   ORQUESTADOR — weatherApp.search()
   FLUJO:
   1. Validar input
   2. Mostrar loader
   3. fetchCoordinates → obtener lat/lon
   4. fetchWeatherData → obtener clima con lat/lon
   5. renderWeather → mostrar en pantalla
──────────────────────────────────────────────────────────── */
const weatherApp = {
  async search() {
    const city = weatherDOM.input.value;
    if (!validateCityInput(city)) return;

    setWeatherUIState('loading');
    weatherDOM.btn.disabled = true;

    try {
      // Paso 1: ciudad → coordenadas
      const location = await fetchCoordinates(city);

      // Paso 2: coordenadas → datos de clima
      const weatherData = await fetchWeatherData(location.latitude, location.longitude);

      // Paso 3: renderizar
      renderWeather(location, weatherData);
      setWeatherUIState('success');

    } catch (error) {
      console.error('[WeatherApp] Error:', error);
      weatherDOM.errMsg.textContent = error.message;
      setWeatherUIState('error');

    } finally {
      weatherDOM.btn.disabled = false;
    }
  }
};

/* ────────────────────────────────────────────────────────────
   EVENT LISTENERS
──────────────────────────────────────────────────────────── */
weatherDOM.btn.addEventListener('click', () => weatherApp.search());
weatherDOM.input.addEventListener('keydown', e => {
  if (e.key === 'Enter') weatherApp.search();
});
weatherDOM.input.addEventListener('input', () => {
  if (weatherDOM.input.value.trim()) hideWeatherValidation();
});
