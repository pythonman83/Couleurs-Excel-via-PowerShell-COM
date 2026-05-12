'use strict';

/* ── Thème clair / sombre ───────────────────────────────────────────────── */
const htmlEl     = document.documentElement;
const toggleBtn  = document.getElementById('themeToggle');
const themeIcon  = document.getElementById('themeIcon');
const themeLabel = document.getElementById('themeLabel');
const STORAGE_KEY = 'mode83-ps-excel-theme';

function applyTheme(theme, save) {
  htmlEl.setAttribute('data-bs-theme', theme);
  if (save) localStorage.setItem(STORAGE_KEY, theme);
  const dark = theme === 'dark';
  themeIcon.className       = dark ? 'bi bi-sun-fill' : 'bi bi-moon-stars-fill';
  themeLabel.textContent    = dark ? 'Mode clair'     : 'Mode sombre';
  toggleBtn.setAttribute('aria-label',  dark ? 'Basculer en mode clair' : 'Basculer en mode sombre');
  toggleBtn.setAttribute('aria-pressed', String(dark));
}

/* Charge le thème sauvegardé ou la préférence système */
const saved = localStorage.getItem(STORAGE_KEY);
if (saved) {
  applyTheme(saved, false);
} else if (window.matchMedia('(prefers-color-scheme: dark)').matches) {
  applyTheme('dark', false);
}

toggleBtn.addEventListener('click', () => {
  applyTheme(htmlEl.getAttribute('data-bs-theme') === 'dark' ? 'light' : 'dark', true);
});

window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', e => {
  if (!localStorage.getItem(STORAGE_KEY)) applyTheme(e.matches ? 'dark' : 'light', false);
});

/* ── Copier dans le presse-papiers ──────────────────────────────────────── */
document.querySelectorAll('.copy-btn').forEach(btn => {
  btn.addEventListener('click', async function () {
    const pre = document.getElementById(this.dataset.target);
    if (!pre) return;
    const text = pre.innerText || pre.textContent;
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      /* fallback */
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.style.cssText = 'position:fixed;opacity:0;pointer-events:none';
      document.body.appendChild(ta);
      ta.select();
      try { document.execCommand('copy'); } catch (_) {}
      document.body.removeChild(ta);
    }
    const saved = this.innerHTML;
    this.innerHTML = '<i class="bi bi-check-lg" aria-hidden="true"></i> Copié !';
    this.classList.add('copied');
    this.setAttribute('aria-label', 'Code copié dans le presse-papiers');
    setTimeout(() => {
      this.innerHTML = saved;
      this.classList.remove('copied');
      this.setAttribute('aria-label', 'Copier le code');
    }, 2000);
  });
});

/* ── Retour en haut ─────────────────────────────────────────────────────── */
const backBtn = document.getElementById('backToTop');
window.addEventListener('scroll', () => {
  backBtn.classList.toggle('visible', window.scrollY > 400);
}, { passive: true });
backBtn.addEventListener('click', () => {
  window.scrollTo({ top: 0, behavior: 'smooth' });
  document.querySelector('.site-header h1').focus({ preventScroll: true });
});

/* ── Navigation active selon section visible ────────────────────────────── */
const navLinks = document.querySelectorAll('.nav-list a');
const sections = document.querySelectorAll('section[id]');
const ioOpts   = { rootMargin: '-20% 0px -60% 0px' };
const io = new IntersectionObserver(entries => {
  entries.forEach(e => {
    if (e.isIntersecting) {
      navLinks.forEach(a => {
        a.setAttribute('aria-current', a.getAttribute('href') === '#' + e.target.id ? 'page' : 'false');
      });
    }
  });
}, ioOpts);
sections.forEach(s => io.observe(s));

/* ── Convertisseur RGB → BGR ────────────────────────────────────────────── */
const colorPicker = document.getElementById('colorPicker');
const hexInput    = document.getElementById('hexInput');
const convertBtn  = document.getElementById('convertBtn');
const swatch      = document.getElementById('colorSwatch');
const resRGB      = document.getElementById('resRGB');
const resBGR      = document.getElementById('resBGR');
const resDec      = document.getElementById('resDec');
const resPS       = document.getElementById('resPS');

function hex2(n) { return n.toString(16).padStart(2, '0').toUpperCase(); }

function parseHex(h) {
  h = h.replace(/^#/, '');
  if (h.length !== 6 || !/^[0-9A-Fa-f]{6}$/.test(h)) return null;
  return { r: parseInt(h.slice(0,2),16), g: parseInt(h.slice(2,4),16), b: parseInt(h.slice(4,6),16) };
}

function runConverter(hex) {
  const c = parseHex(hex);
  if (!c) return;
  const bgrDec = (c.b << 16) | (c.g << 8) | c.r;
  const bgrHex = '0x' + hex2(c.b) + hex2(c.g) + hex2(c.r);
  const rgbHex = '#' + hex2(c.r) + hex2(c.g) + hex2(c.b);
  swatch.style.backgroundColor = rgbHex;
  swatch.setAttribute('aria-label', 'Aperçu couleur ' + rgbHex);
  resRGB.textContent = rgbHex;
  resBGR.textContent = bgrHex;
  resDec.textContent = bgrDec.toString();
  resPS.textContent  = '$ws.Cells.Item(1,1).Interior.Color = ' + bgrHex + '  # ' + rgbHex;
}

colorPicker.addEventListener('input', () => {
  hexInput.value = colorPicker.value.toUpperCase();
  runConverter(colorPicker.value);
});

hexInput.addEventListener('input', () => {
  const v = hexInput.value.trim();
  if (/^#[0-9A-Fa-f]{6}$/.test(v)) {
    colorPicker.value = v;
    runConverter(v);
    hexInput.style.borderColor = '';
  }
});

convertBtn.addEventListener('click', () => {
  const v = hexInput.value.trim();
  if (/^#[0-9A-Fa-f]{6}$/.test(v)) {
    colorPicker.value = v;
    runConverter(v);
    hexInput.style.borderColor = '';
  } else {
    hexInput.focus();
    hexInput.style.borderColor = 'var(--warn-bdr)';
    hexInput.setAttribute('aria-invalid', 'true');
    setTimeout(() => {
      hexInput.style.borderColor = '';
      hexInput.removeAttribute('aria-invalid');
    }, 2500);
  }
});

/* Rendu initial */
runConverter('#FFD700');

/* ── Horloge temps réel (format français avec secondes) ─────────────── */
  (function () {
    const el = document.getElementById('liveClock');
    if (!el) return;
    function tick() {
      const now  = new Date();
      const date = now.toLocaleDateString('fr-FR', {
        weekday: 'long', day: '2-digit', month: 'long', year: 'numeric'
      });
      const cap = date.charAt(0).toUpperCase() + date.slice(1);
      const hh  = String(now.getHours()).padStart(2, '0');
      const mm  = String(now.getMinutes()).padStart(2, '0');
      const ss  = String(now.getSeconds()).padStart(2, '0');
      el.setAttribute('datetime', now.toISOString());
      el.innerHTML =
        cap + ' \u2014 ' + hh + ':' + mm +
        ':<span class="clock-sec" aria-hidden="true">' + ss + '</span>';
    }
    tick();
    setInterval(tick, 1000);
  }());

  /* ── Météo temps réel — OpenWeatherMap + Géolocalisation ────────────── */
  (function () {
    const el     = document.getElementById('liveWeather');
    const iconEl = document.getElementById('weatherIcon');
    if (!el) return;

    const API_KEY = 'a98b748d666d3943fe39fb54ad882d9e';
    const REFRESH = 10 * 60 * 1000; /* Actualisation toutes les 10 minutes */

    /* Correspondance codes icônes OWM → émojis */
    const WX_EMOJI = {
      '01d':'☀️',  '01n':'🌙',
      '02d':'⛅',  '02n':'⛅',
      '03d':'🌥️', '03n':'🌥️',
      '04d':'☁️',  '04n':'☁️',
      '09d':'🌧️', '09n':'🌧️',
      '10d':'🌦️', '10n':'🌦️',
      '11d':'⛈️',  '11n':'⛈️',
      '13d':'❄️',  '13n':'❄️',
      '50d':'🌫️', '50n':'🌫️'
    };

    /* ── Appel API OpenWeatherMap ────────────────────────────────────── */
    async function fetchWeather(lat, lon) {
      try {
        const url =
          'https://api.openweathermap.org/data/2.5/weather' +
          '?lat=' + lat + '&lon=' + lon +
          '&appid=' + API_KEY +
          '&units=metric&lang=fr';

        const res = await fetch(url);
        if (!res.ok) throw new Error('HTTP ' + res.status);
        const d = await res.json();

        const iconCode = d.weather[0].icon;
        const emoji    = WX_EMOJI[iconCode] || '🌡️';
        const temp     = Math.round(d.main.temp);
        const feels    = Math.round(d.main.feels_like);
        const desc     = d.weather[0].description;
        const descCap  = desc.charAt(0).toUpperCase() + desc.slice(1);
        const city     = d.name;
        const humidity = d.main.humidity;

        /* Mise à jour du DOM */
        el.classList.remove('wx-loading');
        el.innerHTML =
          '<span class="wx-emoji" aria-hidden="true">' + emoji + '</span> ' +
          '<span class="wx-city">' + city + '</span>' +
          ' · <span class="wx-temp">' + temp + '°C</span>' +
          ' <span class="wx-desc">(' + descCap +
          ' · ressenti ' + feels + '°C' +
          ' · 💧' + humidity + '%)</span>';

        el.setAttribute('aria-label',
          'Météo à ' + city + ' : ' + temp + ' degrés Celsius, ' +
          descCap + ', ressenti ' + feels + ' degrés, humidité ' + humidity + ' pourcent');

        /* Icône Bootstrap dynamique selon condition */
        if (iconEl) {
          const bsIcon =
            iconCode.startsWith('01') ? 'bi-sun-fill'           :
            iconCode.startsWith('02') ? 'bi-cloud-sun-fill'     :
            iconCode.startsWith('0' + '3') || iconCode.startsWith('04') ? 'bi-clouds-fill' :
            iconCode.startsWith('09') || iconCode.startsWith('10') ? 'bi-cloud-rain-heavy-fill' :
            iconCode.startsWith('11') ? 'bi-cloud-lightning-rain-fill' :
            iconCode.startsWith('13') ? 'bi-snow'               :
            iconCode.startsWith('50') ? 'bi-water'              : 'bi-thermometer-half';
          iconEl.className = 'bi ' + bsIcon;
        }

      } catch (err) {
        el.classList.remove('wx-loading');
        el.textContent = 'Météo indisponible';
        el.setAttribute('aria-label', 'Données météo indisponibles');
      }
    }

    /* ── Géolocalisation du navigateur ──────────────────────────────── */
    function geoSuccess(pos) {
      fetchWeather(pos.coords.latitude, pos.coords.longitude);
    }
    function geoError() {
      el.classList.remove('wx-loading');
      el.textContent = 'Position refusée';
      el.setAttribute('aria-label', 'Accès à la position refusé');
    }

    function requestLocation() {
      navigator.geolocation.getCurrentPosition(geoSuccess, geoError, {
        enableHighAccuracy: false,
        timeout           : 10000,
        maximumAge        : REFRESH
      });
    }

    /* ── Initialisation ─────────────────────────────────────────────── */
    if (!navigator.geolocation) {
      el.textContent = 'Géolocalisation non supportée';
      return;
    }

    el.classList.add('wx-loading');
    requestLocation();

    /* Actualisation automatique toutes les 10 minutes */
    setInterval(requestLocation, REFRESH);
  }());