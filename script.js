/* ==========================================================================
   AI × TRADING — vanilla JS presentation engine
   Sections:
   01. Helpers
   02. Data: tools, slides, speaker notes
   03. Slide bodies
   04. Scenes (demos)
   05. Navigation, overlays, keyboard, presenter, boot
   ========================================================================== */
(() => {
  'use strict';

  /* ------------------------------------------------------------------------
     01. Helpers
     ------------------------------------------------------------------------ */
  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => Array.from(root.querySelectorAll(selector));
  const fa = (value) => Number(value).toLocaleString('fa-IR');
  const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
  const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
  const MOTION_KEY = 'ai-trading-motion';
  let motionOverride = null;
  try {
    const storedMotion = localStorage.getItem(MOTION_KEY);
    if (storedMotion === 'on' || storedMotion === 'off') motionOverride = storedMotion;
  } catch (_) { /* private mode */ }
  const stage = $('#presentation');
  const overlayRoot = $('#overlay-root');
  const toastEl = $('#toast');
  let TOTAL = 0;
  const coarsePointer = window.matchMedia('(hover: none) and (pointer: coarse)');

  function isMobileView() {
    return window.innerWidth < 768
      || coarsePointer.matches
      || (window.innerWidth <= 1024 && window.innerHeight <= 800);
  }
  function applyMotionClass() {
    document.documentElement.classList.toggle('motion-on', motionOverride === 'on');
    document.documentElement.classList.toggle('motion-off', motionOverride === 'off');
  }

  /* ---------- Theme system (CSS variables → THEME object) ---------- */
  const THEME_KEY = 'ai-trading-theme';
  const THEME_NAMES = ['emerald-blue', 'midnight-pink'];
  const THEME_LABELS = {
    'emerald-blue': { title: 'Emerald × Blue', sub: 'پالت پیش‌فرض: سبز زمردی و آبی' },
    'midnight-pink': { title: 'Midnight × Pink', sub: 'سرمه‌ای عمیق، صورتی و آبی روشن' }
  };
  const THEME_VAR_NAMES = [
    '--accent', '--accent-2', '--cyan', '--violet', '--amber', '--up', '--down', '--loss',
    '--accent-ink', '--accent-2-ink', '--amber-ink', '--down-ink', '--cyan-ink', '--up-ink',
    '--accent-rgb', '--accent-2-rgb', '--cyan-rgb', '--violet-rgb', '--amber-rgb',
    '--up-rgb', '--down-rgb', '--line-rgb', '--grid-rgb', '--muted-rgb',
    '--bg-rgb', '--bg-deep-rgb', '--surface-rgb', '--surface-2-rgb', '--surface-3-rgb',
    '--ink-soft-rgb', '--ink', '--ink-soft', '--muted', '--bg', '--bg-deep', '--surface', '--surface-2', '--surface-3', '--on-accent'
  ];
  const THEME = { vars: {} };

  const THEME_FALLBACK = {
    'emerald-blue': {
      '--accent': '#00d68f', '--accent-2': '#398bff', '--cyan': '#57e6ff', '--violet': '#8a8cff',
      '--amber': '#ffc857', '--up': '#00d68f', '--down': '#ff5c7a', '--loss': 'var(--down)',
      '--accent-ink': '#7ef5cd', '--accent-2-ink': '#9dc8ff', '--amber-ink': '#ffe0a0',
      '--down-ink': '#ff9eb1', '--cyan-ink': '#9ef5ff', '--up-ink': '#c4ffe9',
      '--accent-rgb': '0, 214, 143', '--accent-2-rgb': '57, 139, 255', '--cyan-rgb': '87, 230, 255',
      '--violet-rgb': '138, 140, 255', '--amber-rgb': '255, 200, 87', '--up-rgb': '0, 214, 143',
      '--down-rgb': '255, 92, 122', '--line-rgb': '142, 184, 255', '--grid-rgb': '122, 170, 255',
      '--muted-rgb': '129, 148, 174', '--bg-rgb': '5, 7, 13', '--bg-deep-rgb': '3, 5, 10',
      '--surface-rgb': '9, 18, 33', '--surface-2-rgb': '13, 23, 40', '--surface-3-rgb': '16, 29, 49',
      '--ink-soft-rgb': '185, 200, 220', '--ink': '#f2f7ff', '--ink-soft': '#b9c8dc', '--muted': '#8194ae',
      '--bg': '#05070d', '--bg-deep': '#03050a', '--surface': '#0a1220', '--surface-2': '#0d1728',
      '--surface-3': '#101d31', '--on-accent': '#031016'
    },
    'midnight-pink': {
      '--accent': '#FF4FA3', '--accent-2': '#6C8CFF', '--cyan': '#8FA8FF', '--violet': '#B07CFF',
      '--amber': '#FFC857', '--up': '#2DE2A6', '--down': '#FF7A59', '--loss': 'var(--down)',
      '--accent-ink': '#FFA8D1', '--accent-2-ink': '#B7C6FF', '--amber-ink': '#FFE0A0',
      '--down-ink': '#FFB49E', '--cyan-ink': '#C7D4FF', '--up-ink': '#BDFFEA',
      '--accent-rgb': '255, 79, 163', '--accent-2-rgb': '108, 140, 255', '--cyan-rgb': '143, 168, 255',
      '--violet-rgb': '176, 124, 255', '--amber-rgb': '255, 200, 87', '--up-rgb': '45, 226, 166',
      '--down-rgb': '255, 122, 89', '--line-rgb': '142, 160, 255', '--grid-rgb': '108, 140, 255',
      '--muted-rgb': '154, 165, 208', '--bg-rgb': '10, 16, 48', '--bg-deep-rgb': '7, 11, 36',
      '--surface-rgb': '19, 27, 69', '--surface-2-rgb': '24, 33, 84', '--surface-3-rgb': '29, 39, 97',
      '--ink-soft-rgb': '207, 214, 246', '--ink': '#F5F7FF', '--ink-soft': '#CFD6F6', '--muted': '#9AA5D0',
      '--bg': '#0A1030', '--bg-deep': '#070b24', '--surface': '#131B45', '--surface-2': '#182154',
      '--surface-3': '#1d2761', '--on-accent': '#0A1030'
    }
  };
  function syncTheme() {
    const cs = getComputedStyle(document.documentElement);
    const fallback = THEME_FALLBACK[currentThemeName()] || THEME_FALLBACK['emerald-blue'];
    const vars = {};
    THEME_VAR_NAMES.forEach((name) => {
      const value = (cs.getPropertyValue(name) || '').trim() || fallback[name] || '';
      vars[name] = value;
      const key = name.replace(/^--/, '').replace(/-([a-z0-9])/g, (_, ch) => ch.toUpperCase());
      THEME[key] = value;
    });
    THEME.vars = vars;
  }
  function resolveCanvasColor(value) {
    if (typeof value !== 'string' || value.indexOf('var(--') === -1) return value;
    return value.replace(/var\((--[a-zA-Z0-9-]+)\)/g, (match, name) => (THEME.vars && THEME.vars[name]) || match);
  }
  (function patchCanvasColors() {
    if (typeof window.CanvasRenderingContext2D === 'function') {
      ['fillStyle', 'strokeStyle', 'shadowColor'].forEach((prop) => {
        const desc = Object.getOwnPropertyDescriptor(CanvasRenderingContext2D.prototype, prop);
        if (!desc || !desc.set) return;
        Object.defineProperty(CanvasRenderingContext2D.prototype, prop, {
          configurable: true,
          enumerable: desc.enumerable,
          get() { return desc.get.call(this); },
          set(next) { desc.set.call(this, resolveCanvasColor(next)); }
        });
      });
    }
    if (window.CanvasGradient && CanvasGradient.prototype.addColorStop) {
      const original = CanvasGradient.prototype.addColorStop;
      CanvasGradient.prototype.addColorStop = function addColorStop(offset, color) {
        return original.call(this, offset, resolveCanvasColor(color));
      };
    }
  })();
  function hexToRgb(hex) {
    const clean = String(hex || '').replace('#', '');
    const full = clean.length === 3 ? clean.split('').map((ch) => ch + ch).join('') : clean;
    const num = parseInt(full, 16);
    if (!Number.isFinite(num)) return '0, 0, 0';
    return `${(num >> 16) & 255}, ${(num >> 8) & 255}, ${num & 255}`;
  }
  function tint(hex, alpha) {
    return `rgba(${hexToRgb(hex)}, ${alpha})`;
  }
  function currentThemeName() {
    return document.documentElement.dataset.theme === 'midnight-pink' ? 'midnight-pink' : 'emerald-blue';
  }
  function themedImage(path) {
    if (!path) return path;
    return currentThemeName() === 'midnight-pink'
      ? path.replace('assets/images/', 'assets/images/pink/')
      : path;
  }
  function storedThemeName() {
    try {
      const value = localStorage.getItem(THEME_KEY);
      return THEME_NAMES.indexOf(value) !== -1 ? value : null;
    } catch (_) { return null; }
  }
  function saveThemeName(name) {
    try { localStorage.setItem(THEME_KEY, name); } catch (_) { /* private mode */ }
  }
  function updateFavicon() {
    const link = document.getElementById('favicon');
    if (!link) return;
    const bg = THEME.bg || '#0A1030';
    const accent = THEME.accent || 'var(--accent)';
    const accent2 = THEME.accent2 || 'var(--accent-2)';
    const svg = `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 64 64'><rect width='64' height='64' rx='16' fill='${bg}'/><path d='M32 8 52 20v24L32 56 12 44V20L32 8Z' fill='none' stroke='${accent}' stroke-width='3'/><path d='M22 40V25l10 7 10-7v15' fill='none' stroke='${accent2}' stroke-width='4' stroke-linecap='round' stroke-linejoin='round'/></svg>`;
    link.href = `data:image/svg+xml,${encodeURIComponent(svg)}`;
  }
  function updateMetaThemeColor() {
    const meta = document.getElementById('theme-color-meta');
    if (meta) meta.setAttribute('content', THEME.bg || '#0A1030');
  }
  function updateThemedArt() {
    if (typeof stage === 'undefined' || !stage) return;
    SLIDES.forEach((slide) => {
      const slideEl = stage.querySelector(`.slide[data-slug="${slide.slug}"]`);
      const img = slideEl ? slideEl.querySelector('.slide__art-img') : null;
      if (img) img.src = themedImage(slide.image);
    });
  }
  let themeTransitionTimer = 0;
  function setTheme(name, { animate = true, silent = false } = {}) {
    const next = name === 'midnight-pink' ? 'midnight-pink' : 'emerald-blue';
    const root = document.documentElement;
    if (animate) {
      root.classList.add('theme-transition');
      window.clearTimeout(themeTransitionTimer);
      themeTransitionTimer = window.setTimeout(() => root.classList.remove('theme-transition'), 440);
    }
    root.dataset.theme = next;
    syncTheme();
    updateMetaThemeColor();
    updateFavicon();
    updateThemedArt();
    if (!silent) window.dispatchEvent(new Event('themechange'));
  }

  /* ---------- Mobile / touch helpers ---------- */
  const pinterestQuery = window.matchMedia('(max-width: 768px), (hover: none)');
  function isPinterestMobile() { return pinterestQuery.matches; }
  let lastMobileFrame = 0;
  function mobileFrameAllowed(timestamp) {
    if (!isMobileView()) return true;
    if (timestamp - lastMobileFrame < 32) return false;
    lastMobileFrame = timestamp;
    return true;
  }

  function mulberry32(seed) {
    let a = seed >>> 0;
    return function random() {
      a |= 0;
      a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function makeCandles({ count = 48, seed = 20261219, start = 100, drift = 0.32, volatility = 1.7 } = {}) {
    const random = mulberry32(seed);
    const candles = [];
    let price = start;
    for (let i = 0; i < count; i += 1) {
      const open = price;
      const wave = Math.sin(i / 5) * volatility * 0.5;
      const move = (random() - 0.46) * volatility + drift + wave * 0.2;
      const close = Math.max(2, open + move);
      const high = Math.max(open, close) + random() * volatility * 0.75;
      const low = Math.min(open, close) - random() * volatility * 0.75;
      const volume = 0.25 + random() * 0.75;
      candles.push({ open, high, low, close, volume });
      price = close;
    }
    return candles;
  }

  function formatPrice(value) {
    return Number(value).toFixed(2);
  }

  function fitCanvas(canvas, maxDpr = 2) {
    if (!canvas) return null;
    const parent = canvas.parentElement;
    const rect = parent.getBoundingClientRect();
    const dprCap = isMobileView() ? Math.min(maxDpr, 1.5) : maxDpr;
    const dpr = Math.min(window.devicePixelRatio || 1, dprCap);
    const width = Math.max(1, Math.round(rect.width));
    const height = Math.max(1, Math.round(rect.height));
    if (canvas.width !== Math.round(width * dpr) || canvas.height !== Math.round(height * dpr)) {
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
    }
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    return { ctx, width, height, dpr };
  }

  function drawGrid(ctx, width, height, { cols = 8, rows = 5, color = 'rgba(var(--grid-rgb), 0.08)' } = {}) {
    ctx.save();
    ctx.strokeStyle = color;
    ctx.lineWidth = 1;
    for (let i = 1; i < cols; i += 1) {
      const x = (width / cols) * i;
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, height);
      ctx.stroke();
    }
    for (let i = 1; i < rows; i += 1) {
      const y = (height / rows) * i;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(width, y);
      ctx.stroke();
    }
    ctx.restore();
  }

  function roundRect(ctx, x, y, w, h, r) {
    const radius = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + radius, y);
    ctx.arcTo(x + w, y, x + w, y + h, radius);
    ctx.arcTo(x + w, y + h, x, y + h, radius);
    ctx.arcTo(x, y + h, x, y, radius);
    ctx.arcTo(x, y, x + w, y, radius);
    ctx.closePath();
  }

  function showToast(message, duration = 1800) {
    if (!toastEl) return;
    toastEl.textContent = message;
    toastEl.classList.add('is-visible');
    window.clearTimeout(showToast._timer);
    showToast._timer = window.setTimeout(() => toastEl.classList.remove('is-visible'), duration);
  }

  function prefersReduced() {
    if (motionOverride === 'on') return false;
    if (motionOverride === 'off') return true;
    return motionQuery.matches;
  }
  const REVEAL_DURATION = 1200;
  function createReveal() {
    let value = 0;
    let startedAt = 0;
    let active = false;
    let done = false;
    return {
      get value() { return value; },
      get active() { return active; },
      reset() {
        value = prefersReduced() ? 1 : 0;
        startedAt = 0;
        active = !prefersReduced();
        done = prefersReduced();
      },
      finish() {
        value = 1;
        startedAt = 0;
        active = false;
        done = true;
      },
      tick(timestamp) {
        if (!active || done) return value;
        if (!startedAt) startedAt = timestamp;
        const t = clamp((timestamp - startedAt) / REVEAL_DURATION, 0, 1);
        value = 1 - Math.pow(1 - t, 3);
        if (t >= 1) {
          value = 1;
          active = false;
          done = true;
        }
        return value;
      }
    };
  }
  function releaseCanvas(canvas) {
    if (!canvas) return;
    canvas.width = 0;
    canvas.height = 0;
  }

  function observeResize(elements, callback) {
    if (typeof window.ResizeObserver === 'function') {
      let frame = 0;
      const observer = new ResizeObserver(() => {
        window.cancelAnimationFrame(frame);
        frame = window.requestAnimationFrame(() => {
          frame = 0;
          callback();
        });
      });
      elements.forEach((el) => { if (el) observer.observe(el); });
      return {
        disconnect() {
          window.cancelAnimationFrame(frame);
          frame = 0;
          observer.disconnect();
        }
      };
    }
    window.addEventListener('resize', callback);
    return {
      disconnect() { window.removeEventListener('resize', callback); }
    };
  }

  /* ------------------------------------------------------------------------
     02. Data: tools, slides, speaker notes
     ------------------------------------------------------------------------ */
  const TOOLS = [
    {
      slide: 10, slug: 'trade-ideas', name: 'Trade Ideas', accent: 'var(--accent)',
      category: 'اسکنر و ایده‌یابی', filter: 'scanner', filterLabel: 'اسکنر',
      focus: 'اسکن زنده و ایده‌یابی سهام آمریکا', tableFocus: 'اسکن زنده سهام',
      skill: 'بدون کد', automation: 4,
      execution: 'Brokerage Plus', fitShort: 'روزتریدرها',
      bars: [
        ['قدرت اسکن و پوشش بازار', 0.9],
        ['شفافیت و توضیح‌پذیری', 0.78],
        ['خودکارسازی', 0.74],
        ['اجرای سفارش', 0.7]
      ],
      pros: [
        'اسکنر زنده با هشدارهای لحظه‌ای',
        'Holly AI با ورود و حد ضرر برای هر سیگنال',
        'اتصال به بروکرها و حالت شبیه‌ساز'
      ],
      limits: [
        'تمرکز اصلی روی بازار سهام آمریکا',
        'سیگنال‌ها تضمین سود نیستند',
        'امکانات کامل در پلن‌های بالاتر'
      ],
      fit: 'روزتریدرها و معامله‌گران کوتاه‌مدت که به اسکنر لحظه‌ای نیاز دارند.',
      site: 'https://www.trade-ideas.com/',
      tagline: 'اسکنر در لحظه‌ی بازار، همراه با سیگنال‌های هوش مصنوعی و ابزار بک‌تست.',
      review: 'بررسی‌شده در ۱۹ دسامبر ۲۰۲۶'
    },
    {
      slide: 11, slug: 'trendspider', name: 'TrendSpider', accent: 'var(--accent-2)',
      category: 'تحلیل تکنیکال خودکار', filter: 'technical', filterLabel: 'تحلیل تکنیکال',
      focus: 'نمودار تکنیکال خودکار و دستیار مکالمه‌ای', tableFocus: 'تحلیل تکنیکال خودکار',
      skill: 'بدون کد', automation: 4,
      execution: 'بررسی شود', fitShort: 'تحلیلگران تکنیکال',
      bars: [
        ['تحلیل تکنیکال خودکار', 0.92],
        ['هشدار و خودکارسازی', 0.82],
        ['بک‌تست و تست استراتژی', 0.72],
        ['اجرای سفارش', 0.55]
      ],
      pros: [
        'رسم خودکار خط روند، حمایت و مقاومت',
        'چند تایم‌فریم و هشدارهای قابل تنظیم',
        'Sidekick برای پرسش و تحلیل مکالمه‌ای'
      ],
      limits: [
        'یادگیری تنظیمات و مفاهیم تکنیکال زمان می‌برد',
        'سیگنال‌ها نیازمند تأیید و مدیریت ریسک‌اند',
        'جزئیات پلن‌ها و اجرا را در سایت رسمی بررسی کنید'
      ],
      fit: 'تحلیلگران تکنیکال و معامله‌گرانی که به چارت‌های حرفه‌ای و هشدار نیاز دارند.',
      site: 'https://trendspider.com/',
      tagline: 'نمودار تکنیکال خودکار، خطوط هوشمند و دستیار مکالمه‌ای Sidekick.',
      review: 'سایت رسمی در روز بازبینی در دسترس نبود؛ Sidekick از نتایج جست‌وجوی رسمی تأیید شد'
    },
    {
      slide: 12, slug: 'tickeron', name: 'Tickeron', accent: 'var(--violet)',
      category: 'تشخیص الگو و سیگنال', filter: 'signal', filterLabel: 'سیگنال',
      focus: 'تشخیص الگو و سیگنال‌های یادگیری ماشین', tableFocus: 'تشخیص الگو و سیگنال',
      skill: 'بدون کد', automation: 3,
      execution: 'بررسی شود', fitShort: 'سیگنال‌محورها',
      bars: [
        ['تشخیص الگو', 0.9],
        ['سیگنال و پیش‌بینی روند', 0.82],
        ['خودکارسازی', 0.7],
        ['اجرای سفارش', 0.55]
      ],
      pros: [
        'موتور جست‌وجوی الگو با بک‌تست تاریخی',
        'ربات‌های هوش مصنوعی و هشدارهای روزانه',
        'ابزارهای آموزش و تحلیل علت حرکت سهام'
      ],
      limits: [
        'تمرکز اعلام‌شده روی بازار آمریکا',
        'عملکرد گذشته و «اعتماد» به معنی سود قطعی نیست',
        'دسترسی کامل و ربات‌ها به اشتراک وابسته است'
      ],
      fit: 'سرمایه‌گذاران و معامله‌گرانی که به الگوها و سیگنال‌های آماده علاقه دارند.',
      site: 'https://tickeron.com/',
      tagline: 'تشخیص الگو و سیگنال‌های یادگیری ماشین برای سهام و ETFهای آمریکا.',
      review: 'بررسی‌شده در ۱۹ دسامبر ۲۰۲۶'
    },
    {
      slide: 13, slug: 'kavout', name: 'Kavout', accent: 'var(--amber)',
      category: 'رتبه‌بندی کمّی', filter: 'signal', filterLabel: 'سیگنال',
      focus: 'رتبه‌بندی کمّی و پژوهش با ایجنت‌های AI', tableFocus: 'رتبه‌بندی کمّی',
      skill: 'بدون کد / ایجنت', automation: 3,
      execution: 'بررسی شود', fitShort: 'سرمایه‌گذاران پژوهشی',
      bars: [
        ['رتبه‌بندی کمّی', 0.88],
        ['تحلیل و پژوهش', 0.86],
        ['خودکارسازی', 0.68],
        ['اجرای سفارش', 0.45]
      ],
      pros: [
        'رتبه‌بندی AI Stock Rank و سیگنال‌های هوشمند',
        'ایجنت‌های InvestGPT برای پرسش و تحلیل',
        'ابزار پرتفوی و هشدارهای قیمتی'
      ],
      limits: [
        'امتیاز بالا به معنای سود قطعی نیست',
        'عمق داده و امکانات به پلن وابسته است',
        'معامله‌ی نهایی همچنان از بروکر خودتان انجام می‌شود'
      ],
      fit: 'سرمایه‌گذاران و تحلیلگرانی که پژوهش و رتبه‌بندی کمّی می‌خواهند.',
      site: 'https://www.kavout.com/',
      tagline: 'امتیازدهی کمّی سهام و ایجنت‌های تحقیقی برای تصمیم آگاهانه‌تر.',
      review: 'بررسی‌شده در ۱۹ دسامبر ۲۰۲۶'
    },
    {
      slide: 14, slug: 'capitalise-ai', name: 'Capitalise.ai', accent: 'var(--cyan)',
      category: 'استراتژی بدون کد', filter: 'nocode', filterLabel: 'بدون کد',
      focus: 'ساخت استراتژی با زبان طبیعی', tableFocus: 'استراتژی بدون کد',
      skill: 'بدون کد', automation: 4,
      execution: 'بررسی شود', fitShort: 'بدون‌کدها',
      bars: [
        ['سادگی بدون کد', 0.94],
        ['خودکارسازی', 0.84],
        ['بک‌تست', 0.7],
        ['اجرای سفارش', 0.55]
      ],
      pros: [
        'تبدیل زبان طبیعی به منطق شرط و اقدام',
        'بک‌تست و هشدارهای زمان‌واقعی',
        'مناسب کسانی که کدنویسی نمی‌کنند'
      ],
      limits: [
        'زبان و پشتیبانی بازارها را در سایت رسمی بررسی کنید',
        'برای منطق‌های خیلی پیچیده محدودتر است',
        'سایت رسمی در روز بازبینی از مرورگر ما در دسترس نبود'
      ],
      fit: 'معامله‌گران بدون کد که می‌خواهند ایده‌شان را خودکار و آزمایش کنند.',
      site: 'https://capitalise.ai/',
      tagline: 'ساخت، تست و خودکارسازی استراتژی با جمله‌های انگلیسی روزمره؛ بدون کدنویسی.',
      review: 'اطلاعات از توضیح رسمی در نتایج جست‌وجو؛ سایت اصلی در روز بازبینی در دسترس نبود'
    },
    {
      slide: 15, slug: 'quantconnect', name: 'QuantConnect', accent: 'var(--accent-2)',
      category: 'الگوریتم‌نویسی و بک‌تست', filter: 'code', filterLabel: 'کدنویسی',
      focus: 'پژوهش، بک‌تست و اجرای الگوریتم', tableFocus: 'کدنویسی و بک‌تست',
      skill: 'کدنویسی', automation: 5,
      execution: 'اجرا و اتصال', fitShort: 'کوانت‌ها و کدنویس‌ها',
      bars: [
        ['انعطاف و توسعه', 0.95],
        ['بک‌تست و داده', 0.92],
        ['خودکارسازی', 0.85],
        ['اجرای سفارش', 0.8]
      ],
      pros: [
        'کدنویسی واقعی با Python و C# و موتور متن‌باز LEAN',
        'بک‌تست چنددارایی، داده و بهینه‌سازی پارامتر',
        'اجرای زنده و اتصال به بروکرها و سرویس‌ها'
      ],
      limits: [
        'نیاز به دانش برنامه‌نویسی و بازار',
        'کیفیت بک‌تست به داده و فرض‌های مدل وابسته است',
        'عملکرد گذشته تضمین آینده نیست'
      ],
      fit: 'کوانت‌ها، برنامه‌نویسان و معامله‌گران الگوریتمی با تجربه.',
      site: 'https://www.quantconnect.com/',
      tagline: 'پلتفرم کوانت برای پژوهش، بک‌تست، بهینه‌سازی و اجرای الگوریتم‌ها با Python و C#.',
      review: 'بررسی‌شده در ۱۹ دسامبر ۲۰۲۶'
    }
  ];

  const SLIDES = [
    {
      id: 1, slug: 'cover', kicker: 'ارائه‌ی تعاملی / AI × MARKETS', title: 'هوش مصنوعی در ترید',
      titleHtml: 'هوش مصنوعی<br><em>در ترید</em>', navTitle: 'هوش مصنوعی در ترید', accent: 'var(--accent)',
      image: 'assets/images/01-cover.svg', time: 60, body: null,
      notes: 'به ارائه خوش آمدید. موضوع ما هوش مصنوعی در ترید است؛ نه به‌عنوان جادو، بلکه به‌عنوان لایه‌ی هوشمندی که سرعت و دید می‌دهد. در این ارائه با هم از پایه شروع می‌کنیم، ابزارها را می‌شناسیم و مرزهای اعتماد را روشن می‌کنیم. تصاویر و نمودارهایی که می‌بینید مفهومی‌اند و داده‌ی زنده نیستند؛ پس عددها را نمونه فرضی بخوانید. در پایان باید بتوانید شش ابزار را از هم تشخیص دهید، ببینید هر کدام چه کاری انجام می‌دهند و چه محدودیتی دارند. مثال ساده: یک اسکنر می‌تواند هزار سهم را زیر و رو کند تا شما روی پنج مورد تمرکز کنید؛ ولی تصمیم نهایی همچنان مال شماست. پس هدف این نیست که نام ابزارها را حفظ کنید؛ هدف این است که بفهمید کدام ابزار به کدام سؤال شما جواب می‌دهد. اگر جایی از ارائه سؤال داشتید، همان‌جا بپرسید. خیلی خوب، از پایه شروع می‌کنیم و اول می‌بینیم ترید اصلاً چیست.'
    },
    {
      id: 2, slug: 'trading-basics', kicker: '۰۱ / پایه‌ها', title: 'ترید چیست؟',
      titleHtml: 'ترید <em>چیست؟</em>', navTitle: 'ترید چیست؟', accent: 'var(--accent-2)',
      image: 'assets/images/02-trading-basics.svg', time: 75, body: null,
      notes: 'ترید یعنی خرید و فروش یک دارایی با هدف استفاده از تغییر قیمت. سود و ضرر هر دو بخشی از بازی‌اند؛ هیچ معامله‌ای قطعی نیست و حتی بهترین تحلیل هم می‌تواند اشتباه کند. اینجا یک کندل داریم: چهار عدد باز شدن، بیشترین، کمترین و بسته شدن قیمت که داستان یک بازه را می‌گویند. روی نمودار حرکت کنید تا ببینید و بعد فرض کنید صد دلار سرمایه دارید و قیمت ده درصد بالا یا پایین می‌رود؛ سود و زیان را همان لحظه ببینید. نکته‌ی مهم این است که هوش مصنوعی معمولاً «احتمال» می‌دهد، نه «قطعیت»؛ پس خروجی را باید کنار سناریوی بد هم خواند. مثال ساده: اگر بگوییم احتمال باران هفتاد درصد است، هنوز ممکن است باران نبارد. پس قبل از هر تصمیم، سناریوی بد را هم در نظر بگیرید و روی یک عدد تنها حساب نکنید. حالا برویم ببینیم چنین احتمالی چطور ساخته می‌شود و شبکه‌ی عصبی چه نقشی دارد.'
    },
    {
      id: 3, slug: 'neural-network', kicker: '۰۲ / زیر پوست AI', title: 'شبکه‌ی عصبی چطور کار می‌کند؟',
      titleHtml: 'شبکه‌ی عصبی<br><em>چطور کار می‌کند؟</em>', navTitle: 'شبکه‌ی عصبی', accent: 'var(--accent)',
      image: 'assets/images/03-neural-network.svg', time: 65, body: null,
      notes: 'شبکه‌ی عصبی را مثل یک کارگاه تصور کنید: اول داده وارد می‌شود، بعد نشانه‌هایی مثل روند و نوسان بیرون کشیده می‌شوند، بعد لایه‌ها این نشانه‌ها را ترکیب می‌کنند و در آخر یک احتمال یا امتیاز می‌گیریم. هیچ جادویی در کار نیست؛ کیفیت داده و آموزش مدل تعیین می‌کند خروجی چقدر قابل اعتماد باشد. مهم‌تر از پیچیدگی مدل، کیفیت داده و آزمایش خارج از نمونه است. مثال ساده: پیش‌بینی باران با درصد احتمال معنا دارد، نه با قطعیت. اینجا با دکمه‌ها یا پخش خودکار مرحله‌ها را ببینید؛ در پایان نمودار تحلیل‌شده‌ی نمونه ظاهر می‌شود. یادتان باشد همه‌ی ابزارها معامله اجرا نمی‌کنند؛ بعضی فقط تحلیل یا سیگنال می‌دهند و تصمیم نهایی با انسان است. پس اگر مدلی گفت «صعودی»، باید بپرسید بر اساس چه داده‌ای، در چه بازه‌ای و با چه احتمالی. حالا که مکانیزم را دیدیم، برویم سراغ اینکه AI عملاً بازار را چگونه تحلیل می‌کند.'
    },
    {
      id: 4, slug: 'market-analysis', kicker: '۰۳ / تحلیل بازار', title: 'AI چگونه بازار را تحلیل می‌کند؟',
      titleHtml: 'AI چگونه بازار را<br><em>تحلیل می‌کند؟</em>', navTitle: 'AI چگونه بازار را تحلیل می‌کند؟', accent: 'var(--accent)',
      image: 'assets/images/04-market-analysis.svg', time: 75, body: null,
      notes: 'حالا می‌رسیم به سؤال اصلی: هوش مصنوعی چطور بازار را تحلیل می‌کند؟ ماشین مقدار زیادی اطلاعات را کنار هم می‌گذارد؛ قیمت ارزها، حجم معاملات، نمودارها، اخبار اقتصادی و رفتار معامله‌گران. الگوریتم‌های یادگیری ماشین این داده‌ها را بررسی می‌کنند تا الگوها و رابطه‌هایی را پیدا کنند که برای چشم انسان سخت‌تر دیده می‌شوند. خروجی معمولاً یک احتمال است: احتمال اینکه قیمت بالا برود یا پایین بیاید؛ و بعد پیشنهادی مثل خرید، فروش یا نگه‌داشتن. در دمو، روی هر منبع داده کلیک کنید و آن را خاموش و روشن ببینید؛ بلافاصله ببینید الگوی پیدا‌شده، نوار احتمال و میزان عدم‌قطعیت چطور عوض می‌شوند. مثلاً وقتی اخبار اقتصادی حذف شود، مدل تصویر ناقص‌تری دارد و عددها باید با احتیاط بیشتری خوانده شوند. تأکید کنم این‌ها نمونه‌اند و توصیه‌ی خرید و فروش نیستند. حالا که دیدیم تحلیل چطور انجام می‌شود، برویم یک معامله‌ی فرضی را قدم‌به‌قدم ببینیم.'
    },
    {
      id: 5, slug: 'use-cases', kicker: '۰۴ / کاربردها', title: 'چهار کاربرد اصلی',
      titleHtml: 'چهار کاربرد <em>اصلی</em>', navTitle: 'چهار کاربرد اصلی', accent: 'var(--accent-2)',
      image: 'assets/images/05-use-cases.svg', time: 60, body: null,
      notes: 'حالا که مکانیزم را دیدیم، چهار کاربرد اصلی را مرور کنیم. اول تحلیل و الگویابی که کمک می‌کند نمودار و روند را سریع‌تر بخوانیم و نشانه‌های مهم را ببینیم. دوم اسکن و فیلتر که از میان انبوه نمادها موارد مرتبط با شرایط ما را جدا می‌کند. سوم سیگنال و رتبه‌بندی که ایده‌ها را با امتیاز یا احتمال اولویت‌بندی می‌کند تا وقتتان را روی همه‌چیز نگذارید. چهارم مدیریت ریسک و حد ضرر که جلوی تصمیم‌های هیجانی را می‌گیرد و مشخص می‌کند اگر اشتباه کردیم کجا خارج شویم. کارت‌ها را لمس کنید یا ماوس را ببرید تا عمقشان را ببینید. مثال: اسکنر مثل جست‌وجوی پیشرفته است؛ نتیجه را سریع‌تر پیدا می‌کنید، ولی هنوز باید خودتان بررسی کنید. هدف، سریع‌تر دیدن است، نه حذف فکر کردن. پس این چهار کاربرد جای هم را نمی‌گیرند؛ کنار هم یک جریان کار می‌سازند. حالا برویم یک معامله‌ی فرضی واقعی‌تر را با هم قدم‌به‌قدم ببینیم.'
    },
    {
      id: 6, slug: 'ai-trade', kicker: '۰۵ / یک معامله‌ی واقعی', title: 'یک معامله‌ی واقعی با کمک هوش مصنوعی',
      titleHtml: 'یک معامله‌ی واقعی<br><em>با کمک AI</em>', navTitle: 'یک معامله‌ی واقعی با AI', accent: 'var(--accent)',
      image: 'assets/images/06-ai-trade.svg', time: 80, body: null,
      notes: 'برویم سراغ یک مثال فرضی و ملموس: خرید بیت‌کوین با کمک هوش مصنوعی. اینجا هیچ عددی واقعی نیست و همه‌چیز برای آموزش ساخته شده. قدم اول، بررسی داده است: AI نمودار قیمت، حجم معاملات، اطلاعات بازار و داده‌های قبلی را کنار هم می‌گذارد تا روند را تخمین بزند. اگر نشانه‌ها صعودی باشند، ممکن است خرید را پیشنهاد بدهد. بعد مرحله‌ی پیشنهاد است: محدوده‌ی ورود، حد سود و حد ضرر؛ یعنی از کجا وارد شویم، کجا سود بگیریم و اگر اشتباه کردیم کجا خارج شویم. اما تصمیم نهایی با انسان است؛ معامله‌گر شرایط بازار و میزان ریسک خودش را می‌سنجد و تصمیم می‌گیرد. در دمو با دکمه‌ی مرحله‌ی بعد جلو بروید و لایه‌ها را روی نمودار ببینید. در پایان دو دکمه دارید: یکی قیمت به حد سود رسید و دیگری حد ضرر فعال شد. هر دو را امتحان کنید تا ببینید پیش‌بینی همیشه درست نیست و ضرر هم ممکن است. حالا برویم ببینیم چطور می‌شود یک استراتژی را قبل از اجرا آزمایش کرد.'
    },
    {
      id: 7, slug: 'backtesting', kicker: '۰۶ / آزمون گذشته', title: 'بک‌تست (Backtesting) چیست؟',
      titleHtml: 'بک‌تست <em>(Backtesting)</em> چیست؟', navTitle: 'بک‌تست چیست؟', accent: 'var(--accent-2)',
      image: 'assets/images/07-backtesting.svg', time: 90, body: null,
      notes: 'بک‌تست روشی است برای آزمایش یک استراتژی معاملاتی روی داده‌های تاریخی بازار. یعنی استراتژی را روی گذشته اجرا می‌کنیم تا ببینیم اگر آن موقع بود، چه اتفاقی می‌افتاد. با بک‌تست می‌توانیم سود و زیان، تعداد معاملات موفق و ناموفق، بیشترین افت سرمایه و عملکرد کلی استراتژی را بررسی کنیم. در دمو، دکمه‌ی اجرا را بزنید؛ استراتژی روی کندل‌های گذشته اجرا می‌شود، منحنی سرمایه کشیده می‌شود و شمارنده‌ها بالا می‌آیند. با اسلایدر پارامتر استراتژی را عوض کنید و ببینید نتیجه‌اش چطور تغییر می‌کند. نکته‌ی بسیار مهم این است که سوددهی در گذشته به معنای موفقیت در آینده نیست، چون شرایط بازار تغییر می‌کند. در نمودار، بعد از خط امروز، منحنی به چند مسیر نامطمئن تقسیم می‌شود؛ پیامش این است: گذشته مساوی آینده نیست. بک‌تست ابزار خوبی است، ولی باید مراقب بیش‌برازش هم بود؛ در اسلایدهای بعد بیشتر درباره‌اش حرف می‌زنیم. حالا برویم سراغ مهم‌ترین بخش: مدیریت ریسک و سرمایه.'
    },
    {
      id: 8, slug: 'risk-capital', kicker: '۰۷ / مدیریت ریسک', title: 'مدیریت ریسک و سرمایه',
      titleHtml: 'مدیریت ریسک<br><em>و سرمایه</em>', navTitle: 'مدیریت ریسک و سرمایه', accent: 'var(--amber)',
      image: 'assets/images/08-risk-capital.svg', time: 80, body: null,
      notes: 'مدیریت ریسک یکی از مهم‌ترین بخش‌های معامله‌گری مالی است. حتی هوش مصنوعی پیشرفته هم نمی‌تواند سود را تضمین کند. معامله‌گران از ابزارهایی مثل حد ضرر، تقسیم سرمایه بین معاملات یا دارایی‌های مختلف و تعیین درصد ریسک برای هر معامله استفاده می‌کنند. در این دمو یک ماشین‌حساب آموزشی داریم: سرمایه‌ی فرضی، درصد ریسک در هر معامله و فاصله‌ی حد ضرر را با اسلایدر تغییر دهید و ببینید حجم پوزیشن و حداکثر زیان مورد انتظار چطور عوض می‌شوند. هر چه درصد ریسک بیشتر باشد، حجم معامله بزرگ‌تر و زیان ممکن هم بیشتر می‌شود. کنار آن دو نمودار مقایسه‌ای می‌بینید: سرمایه‌گذاری روی یک دارایی در برابر تقسیم سرمایه بین چند دارایی؛ تقسیم سرمایه معمولاً نوسان کمتری ایجاد می‌کند، هرچند سود بالقوه را هم تغییر می‌دهد. این ابزار مثال آموزشی است و توصیه‌ی مالی نیست. یادتان باشد هدف مدیریت ریسک، زنده ماندن در بازی است، نه حذف کامل ضرر. پس قبل از فکر کردن به سود، اول بپرسید چقدر حاضرید از دست بدهید. حالا برویم سراغ نقشه‌ی ابزارهای واقعی.'
    },
    {
      id: 9, slug: 'ecosystem', kicker: '۰۸ / نقشه‌ی ابزارها', title: 'اکوسیستم ابزارها',
      titleHtml: 'یک نقشه،<br><em>شش ابزار</em>', navTitle: 'اکوسیستم ابزارها', accent: 'var(--accent)',
      image: 'assets/images/09-ecosystem.svg', time: 55, body: null,
      notes: 'این نقشه‌ی ابزارهاست؛ شش انتخاب رایج را در شش دسته‌ی متفاوت چیده‌ایم. روی هر گره کلیک کنید تا مستقیم به اسلاید همان ابزار برویم. رنگ‌ها دسته‌ها را نشان می‌دهند و ترتیبشان رتبه‌بندی نیست؛ فقط برای مقایسه است. ممکن است ابزارهای دیگری هم بشناسید؛ مهم این است که بدانید هر کدام اول کدام درد را حل می‌کند. مثال: اگر کارتان اسکن لحظه‌ای سهام است، جای شما با تحلیل خودکار نمودار فرق دارد. وقتی روی گره می‌روید، اسم انگلیسی، چهار نوار کیفی، نقاط قوت و محدودیت‌ها و یک دموی مفهومی را می‌بینید. توجه کنید نوارهای کیفی ارزیابی این ارائه بر اساس اطلاعات عمومی‌اند، نه امتیاز رسمی شرکت. اطلاعات را قبل از استفاده در سایت رسمی بررسی کنید. قبل از انتخاب، سه سؤال بپرسید: چه داده‌ای می‌خواهم، چقدر وقت دارم و چقدر می‌خواهم خودم تصمیم بگیرم و خروجی‌اش را با نیاز خودم بسنجم. برویم سراغ اولین ابزار.'
    },
    {
      id: 10, slug: 'trade-ideas', kicker: '۰۹ / ابزار ۰۱', title: 'Trade Ideas',
      titleHtml: 'Trade Ideas', navTitle: 'Trade Ideas', accent: 'var(--accent)',
      image: 'assets/images/10-trade-ideas.svg', time: 55, body: null,
      notes: 'اول Trade Ideas؛ یک اسکنر زنده برای بازار سهام آمریکا که هشدارها را همان لحظه که شرط شما برقرار می‌شود نشان می‌دهد. در صفحه‌ی رسمی آن، Holly AI سیگنال‌هایی با ورود و حد ضرر ارائه می‌دهد و ابزارهایی مثل OddsMaker و Brokerage Plus دیده می‌شود. دموی اینجا فقط پنج ردیف نمونه است تا منطق فیلتر را ببینید؛ داده‌ها واقعی نیستند. مزیت اصلی، سرعت پیدا کردن فرصت است، نه تضمین سود. محدودیت هم این است که خروجی زیاد می‌تواند شما را هیجانی کند و بعضی امکانات به پلن وابسته است. مثال: جای اینکه ده‌ها نمودار را دستی بگردید، فهرست کوتاه می‌گیرید و بعد خودتان بررسی می‌کنید. یادتان باشد اسکنر فقط می‌گوید «این نماد الان شرایط تو را دارد»؛ نمی‌گوید «بخر». اگر روزتریدر هستید و سرعت اسکن برایتان مهم است، این دسته را جدی بگیرید. حالا برویم سراغ ابزاری که روی نمودار تمرکز دارد و خطوط را خودکار رسم می‌کند.'
    },
    {
      id: 11, slug: 'trendspider', kicker: '۱۰ / ابزار ۰۲', title: 'TrendSpider',
      titleHtml: 'TrendSpider', navTitle: 'TrendSpider', accent: 'var(--accent-2)',
      image: 'assets/images/11-trendspider.svg', time: 55, body: null,
      notes: 'TrendSpider روی تحلیل تکنیکال خودکار و ابزارهای نموداری تمرکز دارد. در دمو، دکمه‌ها را بزنید تا خط روند و سطوح حمایت و مقاومت روی کندل‌های نمونه رسم شوند؛ چند ثانیه صبر کنید تا کندل‌ها از اول کشیده شوند. این ابزارها برای کاهش کار تکراری خوب‌اند، ولی جای درک ساختار بازار را نمی‌گیرند. دستیار مکالمه‌ای Sidekick هم از مسیر جست‌وجوی رسمی تأیید شد، هرچند سایت اصلی در روز بازبینی در دسترس نبود؛ پس قیمت و پلن‌ها را حتماً در سایت رسمی بررسی کنید. مثال: خط روند خودکار مثل خط‌کش هوشمند است؛ سرعت می‌دهد، ولی باید بفهمید چرا آن خط رسم شده. هیچ خط خودکاری به‌تنهایی سیگنال خرید نیست؛ تأیید روی چند تایم‌فریم و مدیریت ریسک را فراموش نکنید. اگر با نمودار تکنیکال کار می‌کنید، این دسته را جدی بگیرید. حالا برویم سراغ تشخیص الگو و سیگنال و ببینیم مدل چه می‌گوید. قبل از اعتماد، خروجی را با نمودار خودتان بسنجید.'
    },
    {
      id: 12, slug: 'tickeron', kicker: '۱۱ / ابزار ۰۳', title: 'Tickeron',
      titleHtml: 'Tickeron', navTitle: 'Tickeron', accent: 'var(--violet)',
      image: 'assets/images/12-tickeron.svg', time: 55, body: null,
      notes: 'Tickeron روی تشخیص الگو، پیش‌بینی روند و ربات‌های هوش مصنوعی برای سهام و ETFهای آمریکا تمرکز دارد. در دموی مفهومی، یک الگوی قیمتی و مقایسه‌ی آن با سیگنال AI را می‌بینید؛ اعداد نمونه‌اند و واقعی نیستند. نکته‌ی خوب این است که سایت رسمی، موتور جست‌وجوی الگو با بک‌تست و همچنین ربات‌های AI را معرفی می‌کند. اما «اعتماد» مدل به معنای سود قطعی نیست و عملکرد گذشته هم تضمین آینده نیست. مثال: تشخیص الگوی سر و شانه می‌تواند هشدار باشد، نه دستور فروش. الگوها در بازارهای مختلف یکسان عمل نمی‌کنند و نیاز به تأیید دارند. اگر به سیگنال‌های آماده و آموزش علاقه دارید، Tickeron را بررسی کنید، ولی قبل از هر تصمیم، کیفیت داده و شرایط بازار را خودتان بسنجید. حالا برویم سراغ رتبه‌بندی کمّی و امتیازدهی سهام و ببینیم امتیاز چه می‌گوید و چه نمی‌گوید. این بخش برای انتخاب آگاهانه‌تر است، نه جای تصمیم.'
    },
    {
      id: 13, slug: 'kavout', kicker: '۱۲ / ابزار ۰۴', title: 'Kavout',
      titleHtml: 'Kavout', navTitle: 'Kavout', accent: 'var(--amber)',
      image: 'assets/images/13-kavout.svg', time: 55, body: null,
      notes: 'Kavout روی رتبه‌بندی کمّی و پژوهش با ایجنت‌های AI تمرکز دارد. در دمو، فهرست امتیازها را می‌بینید و با دکمه‌ی رتبه‌بندی مجدد، ترتیبشان عوض می‌شود؛ این داده‌ها نمونه‌ی فرضی‌اند. صفحه‌ی رسمی آن از AI Stock Picker، سیگنال‌های هوشمند و InvestGPT حرف می‌زند. مزیتش این است که چند ابزار پژوهش را یک‌جا می‌بینید، ولی امتیاز بالا به معنای سود قطعی نیست. مثال: نمره‌ی بالای یک سهم مثل نمره‌ی خوب یک دانش‌آموز است؛ نشانه‌ی تلاش است، نه تضمین نتیجه. اگر امتیاز یک سهم بالا بود، اول بپرسید این امتیاز از چه داده‌هایی ساخته شده و در چه بازه‌ای معنا دارد و چه محدودیتی دارد. مناسب کسانی است که وقت پژوهش کمّی دارند و می‌خواهند تصمیمشان را مستندتر کنند. پس امتیاز را به‌عنوان یک ورودی برای بررسی ببینید، نه پاسخ نهایی. حالا برویم سراغ ساخت استراتژی بدون کد و ببینیم زبان طبیعی چطور به قاعده تبدیل می‌شود.'
    },
    {
      id: 14, slug: 'capitalise-ai', kicker: '۱۳ / ابزار ۰۵', title: 'Capitalise.ai',
      titleHtml: 'Capitalise.ai', navTitle: 'Capitalise.ai', accent: 'var(--cyan)',
      image: 'assets/images/14-capitalise-ai.svg', time: 55, body: null,
      notes: 'Capitalise.ai برای کسانی است که نمی‌خواهند کد بنویسند. ایده را به انگلیسی روزمره می‌نویسید و پلتفرم آن را به شرط و اقدام تبدیل می‌کند. در دمو، جمله را ویرایش کنید یا همان نمونه را نگه دارید و دکمه‌ی تبدیل را بزنید؛ بعد فلوچارت شرط‌ها و اقدام‌ها را می‌بینید. سایت رسمی هم روی ساخت، تست و خودکارسازی سناریو بدون کد تأکید دارد. محدودیت مهم این است که منطق‌های خیلی پیچیده را باید ساده کرد و پشتیبانی بازارها و زبان را در سایت رسمی بررسی کرد. مثال: «اگر RSI زیر سی باشد، خرید کن» جمله‌ی کوتاهی است که به یک قاعده‌ی قابل آزمون تبدیل می‌شود. قبل از اجرای واقعی، حتماً بک‌تست و مدیریت ریسک را اضافه کنید. اگر برنامه‌نویس نیستید ولی می‌خواهید ایده‌تان را خودکار کنید، این دسته را ببینید. حالا برویم سراغ ابزار کدنویسی برای کسانی که کنترل کامل‌تری می‌خواهند و منطق را دقیق‌تر می‌سازند.'
    },
    {
      id: 15, slug: 'quantconnect', kicker: '۱۴ / ابزار ۰۶', title: 'QuantConnect',
      titleHtml: 'QuantConnect', navTitle: 'QuantConnect', accent: 'var(--accent-2)',
      image: 'assets/images/15-quantconnect.svg', time: 55, body: null,
      notes: 'QuantConnect برای کسانی است که می‌خواهند با کد کار کنند. موتور LEAN، بک‌تست، بهینه‌سازی و اجرای زنده را در یک پلتفرم جمع می‌کند و از Python و C# پشتیبانی می‌کند. در دمو، تب‌ها را عوض کنید و بک‌تست را دوباره اجرا کنید؛ منحنی نمونه است. مزیت اصلی، کنترل و انعطاف است، ولی هزینه‌اش دانش برنامه‌نویسی و زمان یادگیری است. مثال: یک استراتژی ساده را می‌نویسید، روی داده‌ی گذشته آزمایش می‌کنید و بعد با احتیاط جلو می‌روید. یادتان باشد بک‌تست خوب به داده و فرض‌های درست وابسته است و عملکرد گذشته تضمین آینده نیست. اگر اهل کد و آزمایش هستید، QuantConnect را جدی بگیرید. حالا همه را کنار هم مقایسه کنیم و ببینیم هر ابزار برای چه کسی مناسب‌تر است. پس قبل از اتکا به هر منحنی، واریانس، هزینه و داده‌ی خارج از نمونه را بررسی کنید. این کار کمک می‌کند بک‌تست زیبا را با واقعیت اشتباه نگیریم.'
    },
    {
      id: 16, slug: 'comparison', kicker: '۱۵ / مقایسه', title: 'مقایسه‌ی ابزارها',
      titleHtml: 'کدام ابزار،<br><em>برای کدام کار؟</em>', navTitle: 'مقایسه‌ی ابزارها', accent: 'var(--accent-2)',
      image: 'assets/images/16-comparison.svg', time: 55, body: null,
      notes: 'این جدول برای مقایسه‌ی سریع است، نه رتبه‌بندی رسمی. با دکمه‌های فیلتر هر دسته را جدا کنید و اگر خواستید بر اساس خودکارسازی مرتب کنید. اسم‌ها و نام‌های انگلیسی را دست‌نخورده گذاشته‌ایم تا ارجاعشان راحت باشد. ستون اجرای سفارش را با احتیاط پر کرده‌ایم؛ چون به پلن، بروکر و اتصال‌ها بستگی دارد و باید در سایت رسمی بررسی شود. ستون‌های کیفی این جدول ارزیابی این ارائه بر اساس اطلاعات عمومی‌اند. مثال: اگر بدون کد هستید، ستون مهارت را ببینید؛ اگر کدنویس هستید، QuantConnect گزینه‌ی جدی است. روی هر ردیف کلیک کنید تا به جزئیات همان ابزار بروید. دقت کنید هیچ ستونی «بهترین» را تعیین نمی‌کند؛ ابزار خوب به مسئله‌ی شما بستگی دارد. پیشنهاد می‌کنم اول سه ابزار را با یک نیاز واقعی خودتان مقایسه کنید، نه با تبلیغات. حالا برویم سراغ محدودیت‌های مهم و ببینیم اعتماد ما به این ابزارها از کجا می‌آید.'
    },
    {
      id: 17, slug: 'risk-trust', kicker: '۱۶ / مرزهای اعتماد', title: 'مزیت‌ها و محدودیت‌ها',
      titleHtml: 'مزیت‌ها و<br><em>محدودیت‌ها</em>', navTitle: 'مزیت‌ها و محدودیت‌ها', accent: 'var(--amber)',
      image: 'assets/images/17-risk.svg', time: 65, body: null,
      notes: 'اینجا مهم‌ترین بخش است: بیش‌برازش. مدلی که پیچیده‌تر می‌شود، معمولاً روی داده‌ی گذشته بهتر و بهتر می‌شود، اما روی آینده ممکن است شکننده‌تر شود. اسلایدر را حرکت دهید و ببینید ترازو به سمت محدودیت‌ها می‌رود و منحنی آینده افت می‌کند؛ این اعداد نمونه‌اند و فقط مفهوم را نشان می‌دهند. هر چه نمودار گذشته زیباتر شد، باید سخت‌تر به آینده شک کرد. مثال: دانش‌آموزی که فقط پاسخ‌های یک آزمون را حفظ کرده، در همان آزمون عالی است ولی در آزمون بعدی ممکن است بلنگد. پس به کیفیت داده، تعداد پارامترها و آزمون خارج از نمونه توجه کنید. AI احتمال می‌دهد، نه قطعیت؛ تصمیم و مسئولیت نهایی با انسان است. حتی یک مدل خوب هم وقتی بازار عوض می‌شود ممکن است ضعیف عمل کند، پس پایش مداوم لازم است. حالا نگاهی به آینده و مسیرهای پیش‌رو بیندازیم و بررسی کنیم کدام مهارت‌ها اهمیت بیشتری پیدا می‌کنند.'
    },
    {
      id: 18, slug: 'future', kicker: '۱۷ / چشم‌انداز', title: 'آینده‌ی ترید با AI',
      titleHtml: 'آینده‌ی ترید<br><em>با AI</em>', navTitle: 'آینده‌ی ترید با AI', accent: 'var(--accent)',
      image: 'assets/images/18-future.svg', time: 65, body: null,
      notes: 'آینده را نباید قطعی دید، ولی چند مسیر روشن‌تر به نظر می‌رسد. اول تحلیل سریع‌تر: مدل‌ها حجم زیادی داده را در چند لحظه می‌سنجند و تصویری سریع‌تر از بازار می‌سازند. دوم تشخیص الگوهای پیچیده که در نگاه انسانی به‌سختی دیده می‌شوند. سوم خودکارسازی معاملات: استراتژی‌ها می‌توانند بر اساس شرط‌ها اجرا شوند، اما باید با حد ضرر و کنترل ریسک همراه باشند. چهارم مدیریت بهتر ریسک که با کمک داده و محاسبه، حجم و حد ضرر را دقیق‌تر می‌کند. در مقابل، سه نکته را نباید فراموش کرد: تأکید بر نظارت انسانی، امنیت اطلاعات و کنترل ریسک. مثال: یک دستیار خوب مثل همکار پژوهشی است؛ سریع‌تر می‌بیند، ولی تصمیم نهایی را نمی‌گیرد. پس هر قابلیت جدید باید در سایت رسمی بررسی شود و هیچ‌کدام تضمین سود نیست. این‌ها احتمال‌اند، نه پیش‌بینی قطعی. حالا برویم جمع‌بندی کنیم و چند نکته‌ی آخر بگوییم.'
    },
    {
      id: 19, slug: 'closing', kicker: '۱۸ / جمع‌بندی', title: 'جمع‌بندی',
      titleHtml: 'جمع‌بندی', navTitle: 'جمع‌بندی', accent: 'var(--accent)',
      image: 'assets/images/19-closing.svg', time: 45, body: null,
      notes: 'جمع‌بندی کوتاه: AI سرعت و دید می‌دهد؛ تصمیم و مسئولیت مال شماست. هر ابزاری که دیدید یک نقطه‌ی قوت دارد و یک محدودیت. قبل از پرداخت پول، سایت رسمی، پلن و بازارهای پشتیبانی‌شده را بررسی کنید و هیچ‌گاه به وعده‌ی سود تضمینی تکیه نکنید. این ارائه آموزشی است و توصیه‌ی مالی نیست. مثال آخر: اگر یک ابزار سیگنال داد، اول از خودتان بپرسید «ریسک این معامله چقدر است و اگر اشتباه کنم چه می‌شود؟» اگر پاسخ روشنی داشتید، ابزار کمکتان کرده است. مهم نیست چند ابزار بشناسید؛ مهم این است که بدانید هر کدام را برای چه کاری و با چه محدودیتی به کار ببرید. پس ابزار قوی، معامله‌گر آگاه‌تر می‌سازد، نه معامله‌گر تنبل‌تر. ممنون که همراه شدید؛ اگر خواستید، دوباره از اسلایدها مرور کنید و منابع رسمی را باز کنید. حالا نوبت شماست که انتخاب کنید و مسئولیت تصمیم را بپذیرید.'
    }
  ];

  const slideIndexBySlug = (slug) => SLIDES.findIndex((slide) => slide.slug === slug);
  const slideNumberBySlug = (slug) => slideIndexBySlug(slug) + 1;
  /* Slide numbers are always derived from array order (never hard-coded). */
  SLIDES.forEach((slide, index) => { slide.id = index + 1; });
  TOTAL = SLIDES.length;
  TOOLS.forEach((tool) => {
    const found = slideIndexBySlug(tool.slug);
    if (found >= 0) tool.slide = found + 1;
  });

  /* ------------------------------------------------------------------------
     Shared inline art helpers
     ------------------------------------------------------------------------ */
  const arrowIcon = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 17 17 7M9 7h8v8"/></svg>`;
  const externalIcon = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 17 17 7M9 7h8v8"/></svg>`;

  function robotArt() {
    return `
      <svg class="cover-robot" viewBox="0 0 420 580" fill="none" aria-hidden="true">
        <defs>
          <linearGradient id="robot-head" x1="80" y1="60" x2="350" y2="430" gradientUnits="userSpaceOnUse">
            <stop stop-color="var(--ink)"/><stop offset=".35" stop-color="var(--ink-soft)"/>
            <stop offset=".68" stop-color="var(--surface-3)"/><stop offset="1" stop-color="var(--bg-deep)"/>
          </linearGradient>
          <linearGradient id="robot-face" x1="110" y1="100" x2="260" y2="330" gradientUnits="userSpaceOnUse">
            <stop stop-color="var(--ink)" stop-opacity=".96"/><stop offset=".45" stop-color="var(--ink-soft)" stop-opacity=".8"/>
            <stop offset="1" stop-color="var(--surface-3)" stop-opacity=".55"/>
          </linearGradient>
          <linearGradient id="robot-body" x1="80" y1="360" x2="390" y2="580" gradientUnits="userSpaceOnUse">
            <stop stop-color="var(--surface)"/><stop offset=".48" stop-color="var(--surface-2)"/><stop offset="1" stop-color="var(--bg-deep)"/>
          </linearGradient>
          <radialGradient id="robot-ear-glow" cx=".5" cy=".5" r=".5">
            <stop stop-color="var(--cyan-ink)" stop-opacity=".9"/><stop offset=".38" stop-color="var(--accent-2)" stop-opacity=".6"/><stop offset="1" stop-color="var(--accent-2)" stop-opacity="0"/>
          </radialGradient>
          <filter id="robot-glow" x="-40%" y="-40%" width="180%" height="180%">
            <feGaussianBlur stdDeviation="6" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge>
          </filter>
        </defs>
        <g transform="translate(420 0) scale(-1 1)">
          <path d="M80 580 C78 486 136 420 230 404 L276 396 L300 352 L252 348 L253 310 C334 286 374 218 370 142 C365 82 326 46 264 43 C202 40 148 66 121 117 C108 142 96 174 86 199 L66 224 L88 238 L85 274 C85 292 95 304 112 317 L136 334 L124 430 L82 470 Z" fill="url(#robot-head)" stroke="rgba(var(--line-rgb),.26)" stroke-width="2"/>
          <path d="M188 90 C146 102 121 148 115 200 L88 226 L119 241 L118 282 L157 314 L206 330 L222 180 Z" fill="url(#robot-face)" opacity=".88"/>
          <path d="M154 198 L196 190 L198 207 L158 214 Z" fill="var(--bg-deep)"/>
          <path d="M158 201 L191 195" stroke="var(--cyan-ink)" stroke-width="5" stroke-linecap="round" filter="url(#robot-glow)"/>
          <path d="M132 302 L178 310" stroke="rgba(var(--bg-deep-rgb),.75)" stroke-width="3" stroke-linecap="round"/>
          <circle cx="302" cy="214" r="70" fill="rgba(var(--surface-rgb),.9)" stroke="rgba(var(--cyan-rgb),.22)" stroke-width="2"/>
          <circle cx="302" cy="214" r="52" fill="url(#robot-ear-glow)" opacity=".8"/>
          <circle cx="302" cy="214" r="46" fill="var(--surface)" stroke="var(--cyan-ink)" stroke-width="6" filter="url(#robot-glow)"/>
          <circle cx="302" cy="214" r="26" fill="var(--surface)" stroke="rgba(var(--line-rgb),.7)" stroke-width="3"/>
          <circle cx="302" cy="214" r="8" fill="var(--cyan-ink)" filter="url(#robot-glow)"/>
          <path d="M233 93 C262 72 300 65 335 78" stroke="rgba(var(--accent-2-rgb),.75)" stroke-width="4" stroke-linecap="round"/>
          <path d="M242 108 C270 90 300 85 326 92" stroke="rgba(var(--accent-rgb),.55)" stroke-width="3" stroke-linecap="round"/>
          <path d="M197 357 L206 429 L245 436 L258 357" fill="var(--surface)" stroke="rgba(var(--cyan-rgb),.25)" stroke-width="2"/>
          <path d="M219 372 L220 422" stroke="var(--cyan-ink)" stroke-width="4" stroke-linecap="round" opacity=".8"/>
          <path d="M236 366 L232 416" stroke="var(--accent)" stroke-width="3" stroke-linecap="round" opacity=".55"/>
          <path d="M90 580 C93 500 148 445 228 430 L272 420 L272 580 Z" fill="url(#robot-body)" stroke="rgba(var(--line-rgb),.18)" stroke-width="2"/>
          <path d="M118 520 C170 484 244 474 296 502" stroke="rgba(var(--cyan-rgb),.3)" stroke-width="3" stroke-linecap="round"/>
          <path d="M126 542 C180 512 244 505 300 526" stroke="rgba(var(--accent-rgb),.25)" stroke-width="2" stroke-linecap="round"/>
          <circle cx="162" cy="532" r="7" fill="var(--cyan-ink)" filter="url(#robot-glow)"/>
        </g>
      </svg>`;
  }

  function coverOrbitArt() {
    return `
      <svg class="cover-orbit" viewBox="0 0 320 320" fill="none" aria-hidden="true">
        <defs>
          <radialGradient id="globe-glow" cx=".4" cy=".35" r=".7">
            <stop stop-color="var(--accent-2)" stop-opacity=".34"/><stop offset=".65" stop-color="var(--surface)" stop-opacity=".16"/><stop offset="1" stop-color="var(--bg)" stop-opacity="0"/>
          </radialGradient>
          <linearGradient id="orbit-line" x1="0" y1="0" x2="1" y2="1">
            <stop stop-color="var(--cyan)"/><stop offset="1" stop-color="var(--accent)"/>
          </linearGradient>
        </defs>
        <circle cx="160" cy="160" r="142" fill="url(#globe-glow)"/>
        <circle cx="160" cy="160" r="102" stroke="rgba(var(--cyan-rgb),.38)" stroke-width="1.6"/>
        <ellipse cx="160" cy="160" rx="102" ry="38" stroke="rgba(var(--accent-2-rgb),.34)" stroke-width="1.2"/>
        <ellipse cx="160" cy="160" rx="102" ry="38" stroke="rgba(var(--accent-2-rgb),.28)" stroke-width="1.2" transform="rotate(60 160 160)"/>
        <ellipse cx="160" cy="160" rx="102" ry="38" stroke="rgba(var(--accent-2-rgb),.28)" stroke-width="1.2" transform="rotate(120 160 160)"/>
        <path d="M160 58 C202 86 222 122 224 160 C222 198 202 234 160 262 C118 234 98 198 96 160 C98 122 118 86 160 58Z" stroke="rgba(var(--accent-rgb),.35)" stroke-width="1.2"/>
        <path d="M160 58 V262 M96 160 H224" stroke="rgba(var(--cyan-rgb),.16)" stroke-width="1"/>
        <g stroke="url(#orbit-line)" stroke-width="1.5" opacity=".8">
          <path d="M64 108 Q140 38 256 82"/><path d="M42 190 Q128 286 272 204"/><path d="M86 252 Q184 198 278 246"/>
        </g>
        <g fill="var(--cyan-ink)">
          <circle cx="68" cy="112" r="4"/><circle cx="252" cy="84" r="4"/><circle cx="272" cy="206" r="4"/>
          <circle cx="88" cy="250" r="4"/><circle cx="160" cy="58" r="3.4" fill="var(--accent)"/>
          <circle cx="224" cy="160" r="3.4" fill="var(--accent)"/><circle cx="160" cy="262" r="3.4" fill="var(--accent-2)"/>
        </g>
        <g fill="none" stroke="rgba(var(--cyan-rgb),.22)" stroke-width="1">
          <circle cx="160" cy="160" r="121" stroke-dasharray="3 8"/><circle cx="160" cy="160" r="132" stroke-dasharray="2 12"/>
        </g>
      </svg>`;
  }

  /* ------------------------------------------------------------------------
     03. Slide bodies
     ------------------------------------------------------------------------ */
  const SLIDE_BODIES = {};

  SLIDE_BODIES['cover'] = () => `
    <section class="slide slide--cover" data-slide="${slideNumberBySlug('cover')}" data-slug="cover" aria-label="اسلاید ${fa(slideNumberBySlug('cover'))}: هوش مصنوعی در ترید">
      <div class="slide__bg"></div>
      <div class="slide__glow slide__glow--blue"></div>
      <img class="slide__art-img" src="${themedImage('assets/images/01-cover.svg')}" alt="" aria-hidden="true" onerror="this.classList.add('is-missing')">
      <div class="slide__content">
        <div class="cover-grid">
          <div class="cover-copy">
            <div class="kicker cover-kicker will-reveal">ارائه‌ی تعاملی • ۱۹ اسلاید • فارسی و راست‌به‌چپ</div>
            <h1 class="cover-title" aria-label="هوش مصنوعی در ترید">
              <span class="line"><span class="word will-reveal" style="--reveal-delay:80ms">هوش</span> <span class="word will-reveal" style="--reveal-delay:150ms">مصنوعی</span></span>
              <span class="line"><span class="word word--plain will-reveal" style="--reveal-delay:230ms">در</span> <span class="word will-reveal" style="--reveal-delay:300ms">ترید</span></span>
            </h1>
            <p class="cover-lead will-reveal" style="--reveal-delay:390ms">از کندل تا الگوریتم؛ ابزارها را بشناسیم، کاربردها را ببینیم و مرزهای اعتماد را جدی بگیریم.</p>
            <div class="cover-meta will-reveal" style="--reveal-delay:470ms">
              <span class="chip"><strong>۶</strong> ابزار واقعی</span>
              <span class="chip"><strong>۱۹</strong> اسلاید تعاملی</span>
              <span class="chip"><strong>۱</strong> پیام اصلی</span>
            </div>
            <div class="cover-hint will-reveal" style="--reveal-delay:540ms">
              <span>برای شروع</span><kbd dir="ltr">←</kbd><span>را بزنید یا روی «بعدی» کلیک کنید.</span>
            </div>
          </div>
          <div class="cover-visual will-reveal" style="--reveal-delay:240ms" aria-hidden="true">
            <div class="cover-art">
              <canvas id="cover-candle-canvas"></canvas>
              ${coverOrbitArt()}
              ${robotArt()}
              <div class="cover-float cover-float--top">
                <span class="cover-float__label">نمودار نمونه</span>
                <span class="cover-float__value">+۱۲٫۴٪</span>
              </div>
              <div class="cover-float cover-float--bottom">
                <span class="cover-float__label">سیگنال نمونه</span>
                <span class="cover-float__value">+۱٫۸٪</span>
              </div>
            </div>
            <div class="cover-source"><span class="fake-badge">داده‌ی نمونه فرضی</span><span>تصویر کدساخته؛ نه اسکرین‌شات نرم‌افزار</span></div>
          </div>
        </div>
      </div>
    </section>`;

  SLIDE_BODIES['trading-basics'] = () => `
    <section class="slide slide--basics" data-slide="${slideNumberBySlug('trading-basics')}" data-slug="trading-basics" aria-label="اسلاید ${fa(slideNumberBySlug('trading-basics'))}: ترید چیست؟">
      <div class="slide__bg"></div>
      <div class="slide__glow slide__glow--green"></div>
      <img class="slide__art-img" src="${themedImage('assets/images/02-trading-basics.svg')}" alt="" aria-hidden="true" onerror="this.classList.add('is-missing')">
      <div class="slide__content">
        <div class="slide-head">
          <div class="kicker">۰۱ / پایه‌ها</div>
          <h2 class="title">ترید <em>چیست؟</em></h2>
          <p class="lead lead--tight">خرید و فروش برای استفاده از تغییر قیمت؛ سود و زیان هر دو ممکن است. AI معمولاً احتمال می‌دهد، نه قطعیت.</p>
        </div>
        <div class="candle-layout">
          <div class="sim-card panel will-reveal" style="--reveal-delay:140ms">
            <div class="sim-card__top">
              <h3 class="sim-card__title">شبیه‌ساز ساده</h3>
              <span class="fake-badge">سرمایه‌ی فرضی</span>
            </div>
            <div class="sim-balance">
              <div class="sim-value" id="sim-value" dir="ltr">$100</div>
              <div class="sim-pnl" id="sim-pnl">۰٪</div>
            </div>
            <p class="sim-note">یک دارایی فرضی صد دلاری را تصور کن. اگر قیمت ده درصد بالا یا پایین برود، چه اتفاقی می‌افتد؟</p>
            <div class="sim-buttons">
              <button class="sim-btn" id="sim-up" type="button">قیمت می‌رود ۱۱۰<small>+۱۰٪</small></button>
              <button class="sim-btn sim-btn--down" id="sim-down" type="button">قیمت می‌رود ۹۰<small>−۱۰٪</small></button>
            </div>
            <button class="btn btn--ghost btn--small sim-reset" id="sim-reset" type="button">بازنشانی به ۱۰۰ دلار</button>
          </div>
          <div class="candle-panel art-panel will-reveal" style="--reveal-delay:220ms">
            <div class="canvas-card candle-canvas-wrap">
              <canvas id="candle-canvas" aria-label="نمودار کندل تعاملی نمونه"></canvas>
              <div class="canvas-card__caption">برای دیدن قیمت شروع، پایان، بالا و پایین، روی کندل حرکت کن.</div>
              <div class="tooltip-card" id="candle-tooltip" role="status">
                <h4>کندل نمونه</h4>
                <div class="tooltip-grid">
                  <span>باز شدن <strong id="tt-open">—</strong></span>
                  <span>بسته شدن <strong id="tt-close">—</strong></span>
                  <span>بالاترین <strong id="tt-high">—</strong></span>
                  <span>پایین‌ترین <strong id="tt-low">—</strong></span>
                </div>
              </div>
            </div>
            <div class="candle-legend">
              <span class="legend-dot">کندل صعودی</span>
              <span class="legend-dot legend-dot--loss">کندل نزولی</span>
              <span>ارقام صرفاً برای آموزش‌اند.</span>
            </div>
          </div>
        </div>
      </div>
    </section>`;

  SLIDE_BODIES['neural-network'] = () => `
    <section class="slide slide--neural" data-slide="${slideNumberBySlug('neural-network')}" data-slug="neural-network" aria-label="اسلاید ${fa(slideNumberBySlug('neural-network'))}: شبکه‌ی عصبی چطور کار می‌کند؟">
      <div class="slide__bg"></div>
      <div class="slide__glow slide__glow--blue"></div>
      <img class="slide__art-img" src="${themedImage('assets/images/03-neural-network.svg')}" alt="" aria-hidden="true" onerror="this.classList.add('is-missing')">
      <div class="slide__content">
        <div class="slide-head">
          <div class="kicker">۰۲ / زیر پوست AI</div>
          <h2 class="title">شبکه‌ی عصبی <em>چطور کار می‌کند؟</em></h2>
          <p class="lead lead--tight">سه مرحله‌ی ساده: داده → مدل → تصمیم. خروجی معمولاً احتمال است؛ نه دستور قطعی.</p>
        </div>
        <div class="neural-layout">
          <div class="neural-copy">
            <div class="step-list" role="tablist" aria-label="مراحل شبکه‌ی عصبی">
              <button class="step-btn is-active" type="button" data-neural-step="0" role="tab" aria-selected="true">
                <span class="step-btn__num">۱</span><span class="step-btn__label"><strong>داده‌های خام</strong><small>قیمت، حجم و رویدادها</small></span>
              </button>
              <button class="step-btn" type="button" data-neural-step="1" role="tab" aria-selected="false">
                <span class="step-btn__num">۲</span><span class="step-btn__label"><strong>استخراج ویژگی</strong><small>روند، نوسان، الگو</small></span>
              </button>
              <button class="step-btn" type="button" data-neural-step="2" role="tab" aria-selected="false">
                <span class="step-btn__num">۳</span><span class="step-btn__label"><strong>لایه‌های پنهان</strong><small>ترکیب نشانه‌ها</small></span>
              </button>
              <button class="step-btn" type="button" data-neural-step="3" role="tab" aria-selected="false">
                <span class="step-btn__num">۴</span><span class="step-btn__label"><strong>خروجی احتمال</strong><small>عدد، نه قطعیت</small></span>
              </button>
              <button class="step-btn" type="button" data-neural-step="4" role="tab" aria-selected="false">
                <span class="step-btn__num">۵</span><span class="step-btn__label"><strong>تصمیم انسان</strong><small>اجرا با ابزار یا دستی</small></span>
              </button>
            </div>
            <div class="neural-controls">
              <button class="btn btn--primary btn--small" id="neural-next" type="button">مرحله‌ی بعد <span dir="ltr">←</span></button>
              <button class="btn btn--ghost btn--small" id="neural-auto" type="button">پخش خودکار</button>
            </div>
            <div class="neural-status" id="neural-status" role="status"></div>
          </div>
          <div class="neural-panel panel will-reveal" style="--reveal-delay:180ms">
            <div class="canvas-card neural-canvas-wrap">
              <canvas id="neural-canvas" aria-label="نمایش شبکه‌ی عصبی نمونه"></canvas>
            </div>
            <div class="neural-legend">
              <span><i></i>داده</span><span><i class="is-green"></i>مدل</span><span><i class="is-amber"></i>تصمیم</span>
              <span>نمودار انتهایی: نمونه‌ی تحلیل‌شده، نه پیش‌بینی واقعی</span>
            </div>
          </div>
        </div>
      </div>
    </section>`;

  SLIDE_BODIES['market-analysis'] = () => `
    <section class="slide slide--analysis" data-slide="${slideNumberBySlug('market-analysis')}" data-slug="market-analysis" aria-label="اسلاید ${fa(slideNumberBySlug('market-analysis'))}: AI چگونه بازار را تحلیل می‌کند؟">
      <div class="slide__bg"></div>
      <div class="slide__glow slide__glow--blue"></div>
      <img class="slide__art-img" src="${themedImage('assets/images/04-market-analysis.svg')}" alt="" aria-hidden="true" onerror="this.classList.add('is-missing')">
      <div class="slide__content">
        <div class="slide-head">
          <div class="kicker">۰۳ / تحلیل بازار</div>
          <h2 class="title title--sm">AI چگونه بازار را <em>تحلیل می‌کند؟</em></h2>
          <p class="lead lead--tight">ماشین حجم زیادی داده را کنار هم می‌گذارد و دنبال الگوهای پنهان می‌گردد؛ خروجی یک احتمال است، نه قطعیت. هر منبع داده را خاموش و روشن کن.</p>
        </div>
        <div class="analysis-layout">
          <div class="analysis-sources panel will-reveal" style="--reveal-delay:100ms">
            <p class="tool-info__title">پنج منبع داده <span class="badge badge--ghost">لمس کن: روشن / خاموش</span></p>
            <div class="source-toggles" role="group" aria-label="منابع داده‌ی نمونه">
              <button class="source-toggle is-on" type="button" data-source="price" aria-pressed="true"><span class="source-toggle__name"><i class="source-toggle__dot"></i>قیمت ارزها</span><span class="source-toggle__state">روشن</span></button>
              <button class="source-toggle is-on" type="button" data-source="volume" aria-pressed="true"><span class="source-toggle__name"><i class="source-toggle__dot"></i>حجم معاملات</span><span class="source-toggle__state">روشن</span></button>
              <button class="source-toggle is-on" type="button" data-source="chart" aria-pressed="true"><span class="source-toggle__name"><i class="source-toggle__dot"></i>نمودارها</span><span class="source-toggle__state">روشن</span></button>
              <button class="source-toggle is-on" type="button" data-source="news" aria-pressed="true"><span class="source-toggle__name"><i class="source-toggle__dot"></i>اخبار اقتصادی</span><span class="source-toggle__state">روشن</span></button>
              <button class="source-toggle is-on" type="button" data-source="behavior" aria-pressed="true"><span class="source-toggle__name"><i class="source-toggle__dot"></i>رفتار معامله‌گران</span><span class="source-toggle__state">روشن</span></button>
            </div>
          </div>
          <div class="analysis-core panel will-reveal" style="--reveal-delay:180ms">
            <div class="analysis-engine"><strong>یادگیری ماشین</strong><span>الگوریتم + داده</span><small id="analysis-active-count">۵ منبع فعال</small></div>
            <span class="analysis-arrow" aria-hidden="true">←</span>
            <p>داده‌ها بررسی می‌شوند تا الگوها و رابطه‌های سخت‌قابل‌دیدن پیدا شوند.</p>
          </div>
          <div class="analysis-output panel will-reveal" style="--reveal-delay:260ms">
            <div class="analysis-output__head"><span>خروجی مدل (نمونه)</span><span class="fake-badge">نمونه، نه توصیه</span></div>
            <div class="analysis-pattern" id="analysis-pattern" aria-live="polite">—</div>
            <div class="analysis-gauge">
              <div class="analysis-gauge__ends"><span>نزولی</span><span>صعودی</span></div>
              <div class="analysis-gauge__track"><i class="analysis-gauge__fill" id="analysis-gauge-fill"></i></div>
              <div class="analysis-gauge__values"><strong id="analysis-bear">—</strong><span>احتمال صعود / نزول (نمونه)</span><strong id="analysis-bull">—</strong></div>
            </div>
            <div class="analysis-reco" id="analysis-reco" data-reco="hold">
              <span class="analysis-reco__label">پیشنهاد نمونه</span>
              <strong id="analysis-reco-value">نگه‌داشتن</strong>
            </div>
            <div class="analysis-uncertainty" id="analysis-uncertainty">عدم‌قطعیت: —</div>
          </div>
        </div>
      </div>
    </section>`;

  SLIDE_BODIES['ai-trade'] = () => {
    const steps = [
      ['بررسی داده', 'قیمت، حجم، اطلاعات بازار و داده‌های قبلی'],
      ['تخمین روند', 'نشانه‌های صعودی یا نزولی با احتمال'],
      ['پیشنهاد', 'خرید آزمایشی در صورت نشانه‌های صعودی'],
      ['ورود / حد سود / حد ضرر', 'سه سطح مشخص روی نمودار فرضی'],
      ['تصمیم انسان', 'شرایط و ریسک را بسنج و انتخاب کن']
    ].map(([title, sub], index) => `
      <button class="step-btn ${index === 0 ? 'is-active' : ''}" type="button" data-trade-step="${index}" role="tab" aria-selected="${index === 0 ? 'true' : 'false'}">
        <span class="step-btn__num">${fa(index + 1)}</span>
        <span class="step-btn__label"><strong>${title}</strong><small>${sub}</small></span>
      </button>`).join('');
    return `
    <section class="slide slide--aitrade" data-slide="${slideNumberBySlug('ai-trade')}" data-slug="ai-trade" aria-label="اسلاید ${fa(slideNumberBySlug('ai-trade'))}: یک معامله‌ی واقعی با کمک هوش مصنوعی">
      <div class="slide__bg"></div>
      <div class="slide__glow slide__glow--green"></div>
      <img class="slide__art-img" src="${themedImage('assets/images/06-ai-trade.svg')}" alt="" aria-hidden="true" onerror="this.classList.add('is-missing')">
      <div class="slide__content">
        <div class="slide-head">
          <div class="kicker">۰۵ / معامله‌ی نمونه</div>
          <h2 class="title title--sm">یک معامله‌ی واقعی <em>با کمک AI</em></h2>
          <p class="lead lead--tight">سناریوی فرضی بیت‌کوین؛ پنج مرحله را ببین و در پایان تصمیم انسان را انتخاب کن. قیمت‌ها شبیه‌سازی‌شده‌اند.</p>
        </div>
        <div class="trade-layout">
          <div class="trade-copy">
            <div class="trade-steps" role="tablist" aria-label="مراحل معامله‌ی نمونه">${steps}</div>
            <div class="neural-controls">
              <button class="btn btn--primary btn--small" id="trade-next" type="button">مرحله‌ی بعد <span dir="ltr">←</span></button>
              <button class="btn btn--ghost btn--small" id="trade-reset" type="button">شروع از اول</button>
            </div>
            <div class="tool-callout tool-callout--warn" style="margin-top:14px"><strong>یادآوری:</strong> پیش‌بینی AI همیشه درست نیست؛ زیان هم ممکن است.</div>
          </div>
          <div class="trade-panel panel will-reveal" style="--reveal-delay:180ms">
            <div class="canvas-card trade-canvas-wrap">
              <canvas id="ai-trade-canvas" aria-label="نمودار کندل BTC فرضی با سطوح ورود، حد سود و حد ضرر"></canvas>
              <div class="canvas-card__top"><span class="fake-badge">BTC فرضی • داده‌ی نمونه</span></div>
              <div class="canvas-card__caption" id="trade-caption">مرحله‌ی ۱: بررسی داده‌ها</div>
            </div>
            <div class="trade-outcome">
              <button class="btn btn--small trade-hit" type="button" id="trade-hit" disabled>قیمت به حد سود رسید</button>
              <button class="btn btn--small trade-hit trade-hit--down" type="button" id="trade-stop" disabled>حد ضرر فعال شد</button>
            </div>
            <div class="trade-result" id="trade-result" role="status">پنج مرحله را جلو ببر؛ در پایان یکی از دو حالت را انتخاب کن.</div>
          </div>
        </div>
      </div>
    </section>`;
  };

  SLIDE_BODIES['backtesting'] = () => `
    <section class="slide slide--backtest" data-slide="${slideNumberBySlug('backtesting')}" data-slug="backtesting" aria-label="اسلاید ${fa(slideNumberBySlug('backtesting'))}: بک‌تست چیست؟">
      <div class="slide__bg"></div>
      <div class="slide__glow slide__glow--violet"></div>
      <img class="slide__art-img" src="${themedImage('assets/images/07-backtesting.svg')}" alt="" aria-hidden="true" onerror="this.classList.add('is-missing')">
      <div class="slide__content">
        <div class="slide-head">
          <div class="kicker">۰۶ / آزمون گذشته</div>
          <h2 class="title title--sm">بک‌تست <em>(Backtesting)</em> چیست؟</h2>
          <p class="lead lead--tight">اجرای استراتژی روی داده‌ی گذشته برای دیدن سود و زیان، برد و باخت و افت سرمایه؛ اما گذشته تضمین آینده نیست.</p>
          <div class="chip-row" style="margin-top:14px">
            <span class="chip"><strong>۱</strong> اجرا روی گذشته</span>
            <span class="chip"><strong>۴</strong> شاخص کلیدی</span>
            <span class="chip"><strong>۱</strong> هشدار: گذشته ≠ آینده</span>
          </div>
        </div>
        <div class="bt-layout">
          <div class="bt-panel panel will-reveal" style="--reveal-delay:120ms">
            <div class="demo-head">
              <div><h3>آزمایش استراتژی نمونه</h3><p>«اجرا» را بزن؛ کندل‌ها، منحنی سرمایه و شمارنده‌ها با هم حرکت می‌کنند.</p></div>
              <span class="fake-badge">داده‌ی نمونه</span>
            </div>
            <div class="bt-counters">
              <div class="bt-counter"><span>بازده کل (نمونه)</span><strong id="bt-profit">—</strong></div>
              <div class="bt-counter"><span>معاملات برنده / بازنده</span><strong id="bt-trades">—</strong></div>
              <div class="bt-counter"><span>بیشترین افت سرمایه</span><strong id="bt-dd">—</strong></div>
              <div class="bt-counter"><span>نتیجه‌ی کلی</span><strong id="bt-verdict">—</strong></div>
            </div>
            <div class="bt-controls">
              <button class="btn btn--primary btn--small" id="bt-run" type="button">اجرای بک‌تست</button>
              <label for="bt-param">
                <span class="bt-controls__row"><span>پارامتر استراتژی (دوره‌ی نمونه)</span><output id="bt-param-val" for="bt-param">۵</output></span>
                <input class="range" id="bt-param" type="range" min="2" max="10" step="1" value="5" aria-label="پارامتر استراتژی نمونه">
              </label>
            </div>
            <div class="bt-links">
              <button class="demo-btn" type="button" data-goto-slug="quantconnect">بک‌تست با QuantConnect ←</button>
              <button class="demo-btn" type="button" data-goto-slug="risk-trust">بیش‌برازش و مرور محدودیت‌ها ←</button>
            </div>
          </div>
          <div class="bt-canvas-panel panel will-reveal" style="--reveal-delay:220ms">
            <div class="canvas-card bt-canvas-wrap">
              <canvas id="bt-canvas" aria-label="نمودار بک‌تست نمونه روی داده‌ی گذشته و مسیرهای نامطمئن آینده"></canvas>
              <div class="canvas-card__top"><span class="fake-badge">داده‌ی نمونه فرضی</span></div>
              <div class="canvas-card__caption">خط «امروز» مرز گذشته و آینده‌ی نامعلوم است.</div>
            </div>
          </div>
        </div>
      </div>
    </section>`;

  SLIDE_BODIES['risk-capital'] = () => `
    <section class="slide slide--riskcap" data-slide="${slideNumberBySlug('risk-capital')}" data-slug="risk-capital" aria-label="اسلاید ${fa(slideNumberBySlug('risk-capital'))}: مدیریت ریسک و سرمایه">
      <div class="slide__bg"></div>
      <div class="slide__glow slide__glow--green"></div>
      <img class="slide__art-img" src="${themedImage('assets/images/08-risk-capital.svg')}" alt="" aria-hidden="true" onerror="this.classList.add('is-missing')">
      <div class="slide__content">
        <div class="slide-head">
          <div class="kicker kicker--amber">۰۷ / مدیریت ریسک</div>
          <h2 class="title title--sm">مدیریت ریسک <em>و سرمایه</em></h2>
          <p class="lead lead--tight">حتی AI پیشرفته هم سود را تضمین نمی‌کند؛ حد ضرر، تقسیم سرمایه و سقف ریسک هر معامله ستون‌های بقا هستند.</p>
        </div>
        <div class="riskcap-layout">
          <div class="riskcap-calc panel will-reveal" style="--reveal-delay:120ms">
            <div class="demo-head">
              <div><h3>ماشین‌حساب آموزشی</h3><p>سه عدد را تغییر بده؛ اندازه‌ی موقعیت و بیشترین زیان ممکن را ببین.</p></div>
              <span class="fake-badge">مثال آموزشی، نه توصیه‌ی مالی</span>
            </div>
            <div class="riskcap-fields">
              <label class="riskcap-field" for="rc-capital">
                <span class="riskcap-field__top"><span>سرمایه‌ی فرضی</span><output id="rc-capital-val" for="rc-capital">۱۰٬۰۰۰</output></span>
                <input class="range" id="rc-capital" type="range" min="1000" max="100000" step="1000" value="10000" aria-label="سرمایه‌ی فرضی">
              </label>
              <label class="riskcap-field" for="rc-risk">
                <span class="riskcap-field__top"><span>ریسک هر معامله</span><output id="rc-risk-val" for="rc-risk">۱٪</output></span>
                <input class="range" id="rc-risk" type="range" min="0.5" max="5" step="0.5" value="1" aria-label="درصد ریسک هر معامله">
              </label>
              <label class="riskcap-field" for="rc-stop">
                <span class="riskcap-field__top"><span>فاصله‌ی حد ضرر</span><output id="rc-stop-val" for="rc-stop">۵٪</output></span>
                <input class="range" id="rc-stop" type="range" min="1" max="15" step="1" value="5" aria-label="فاصله‌ی حد ضرر">
              </label>
            </div>
            <div class="riskcap-results">
              <div class="riskcap-result"><span>حجم موقعیت (تقریبی)</span><strong id="rc-size">—</strong></div>
              <div class="riskcap-result riskcap-result--loss"><span>بیشترین زیان مجاز</span><strong id="rc-loss">—</strong></div>
            </div>
            <p class="riskcap-note">فرمول ساده: (سرمایه × درصد ریسک) ÷ درصد حد ضرر. اعداد فقط برای آموزش‌اند.</p>
          </div>
          <div class="riskcap-compare panel will-reveal" style="--reveal-delay:220ms">
            <div class="demo-head">
              <div><h3>یک دارایی در برابر چند دارایی</h3><p>دو مسیر نمونه با نوسان متفاوت؛ تقسیم سرمایه معمولاً نوسان کل را کم می‌کند.</p></div>
              <span class="fake-badge">نمونه فرضی</span>
            </div>
            <div class="riskcap-charts">
              <div class="riskcap-chart">
                <span class="riskcap-chart__label">یک دارایی</span>
                <svg viewBox="0 0 320 120" fill="none" aria-hidden="true" preserveAspectRatio="none">
                  <path class="riskcap-curve riskcap-curve--single" d="M8 70 C32 24 52 104 78 66 S112 22 138 84 S172 112 198 56 S232 20 258 88 S290 102 312 48"/>
                </svg>
              </div>
              <div class="riskcap-chart">
                <span class="riskcap-chart__label">تقسیم بین چند دارایی</span>
                <svg viewBox="0 0 320 120" fill="none" aria-hidden="true" preserveAspectRatio="none">
                  <path class="riskcap-curve riskcap-curve--split" d="M8 88 C44 80 72 76 104 68 S164 62 206 52 S264 44 312 34"/>
                </svg>
              </div>
            </div>
            <div class="chart-legend"><span><i class="is-loss"></i>یک دارایی</span><span><i></i>تقسیم‌شده</span></div>
            <div class="tool-callout"><strong>نکته:</strong> حد ضرر یعنی قبل از ورود مشخص کنی کجا خارج می‌شوی.</div>
          </div>
        </div>
      </div>
    </section>`;

  SLIDE_BODIES['use-cases'] = () => `
    <section class="slide slide--usecases" data-slide="${slideNumberBySlug('use-cases')}" data-slug="use-cases" aria-label="اسلاید ${fa(slideNumberBySlug('use-cases'))}: چهار کاربرد اصلی">
      <div class="slide__bg"></div>
      <div class="slide__glow slide__glow--violet"></div>
      <img class="slide__art-img" src="${themedImage('assets/images/05-use-cases.svg')}" alt="" aria-hidden="true" onerror="this.classList.add('is-missing')">
      <div class="slide__content">
        <div class="slide-head">
          <div class="kicker">۰۴ / کاربردها</div>
          <h2 class="title">چهار کاربرد <em>اصلی</em></h2>
          <p class="lead lead--tight">AI جای تصمیم تو را نمی‌گیرد؛ سرعت و دید می‌دهد. این چهار کار، بیشترین کاربرد روزمره را دارند.</p>
        </div>
        <div class="usecase-grid">
          <article class="usecase-card tilt-card" tabindex="0">
            <div class="usecase-top">
              <span class="usecase-icon"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 18V6M4 18h16M7 15l3.2-4 2.6 2.2L17 7l3 3"/><circle cx="17" cy="7" r="1.4" fill="currentColor" stroke="none"/></svg></span>
              <span class="usecase-number">01 / ANALYSIS</span>
            </div>
            <h3>تحلیل و الگویابی</h3>
            <p>نمودار، روند و نشانه‌ها را سریع‌تر ببین؛ اما خروجی را با شک و مدیریت ریسک بخوان.</p>
            <div class="micro-art" aria-hidden="true">
              <svg viewBox="0 0 190 110" fill="none">
                <path d="M12 88h166M18 76l30-22 24 14 28-34 26 17 40-28" stroke="rgba(var(--cyan-rgb),.75)" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
                <circle class="pulse-dot" cx="126" cy="34" r="5" fill="var(--accent)"/>
                <path d="M126 34 164 18" stroke="rgba(var(--accent-rgb),.5)" stroke-width="1.5" stroke-dasharray="3 5"/>
              </svg>
            </div>
          </article>
          <article class="usecase-card tilt-card" tabindex="0">
            <div class="usecase-top">
              <span class="usecase-icon"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="6.2"/><path d="m16 16 4 4M8.5 11h5M11 8.5v5"/></svg></span>
              <span class="usecase-number">02 / SCANNER</span>
            </div>
            <h3>اسکن و فیلتر</h3>
            <p>از میان هزاران نماد، فقط مواردی را ببین که شرط تو را دارند؛ نتیجه را قبل از تصمیم بررسی کن.</p>
            <div class="micro-art" aria-hidden="true">
              <svg viewBox="0 0 190 110" fill="none">
                <circle cx="94" cy="58" r="38" stroke="rgba(var(--accent-2-rgb),.45)" stroke-width="1.5"/>
                <circle cx="94" cy="58" r="24" stroke="rgba(var(--accent-2-rgb),.25)" stroke-width="1.2"/>
                <g class="sweep"><path d="M94 58 132 26" stroke="var(--cyan)" stroke-width="2" stroke-linecap="round"/></g>
                <circle class="pulse-dot" cx="76" cy="44" r="4" fill="var(--accent)"/><circle cx="112" cy="70" r="3" fill="var(--accent-2)"/>
              </svg>
            </div>
          </article>
          <article class="usecase-card tilt-card" tabindex="0">
            <div class="usecase-top">
              <span class="usecase-icon"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 16V9a6 6 0 0 1 12 0v7l2 2H4l2-2ZM10 21h4"/></svg></span>
              <span class="usecase-number">03 / SIGNAL</span>
            </div>
            <h3>سیگنال و رتبه‌بندی</h3>
            <p>ایده‌ها را با امتیاز یا احتمال اولویت‌بندی کن؛ «امتیاز بالا» به معنای سود قطعی نیست.</p>
            <div class="micro-art" aria-hidden="true">
              <svg viewBox="0 0 190 110" fill="none">
                <path d="M70 82h50l-6-10V54a19 19 0 0 0-38 0v18l-6 10Z" stroke="rgba(var(--violet-rgb),.8)" stroke-width="2"/>
                <path d="M86 90h18" stroke="rgba(var(--violet-rgb),.65)" stroke-width="2" stroke-linecap="round"/>
                <circle class="bell-wave" cx="95" cy="50" r="26" stroke="rgba(var(--accent-rgb),.45)" stroke-width="1.5"/>
                <g class="signal-bars">
                  <rect x="128" y="38" width="7" height="38" rx="3.5" fill="rgba(var(--accent-2-rgb),.7)"/>
                  <rect x="140" y="50" width="7" height="26" rx="3.5" fill="rgba(var(--accent-rgb),.7)"/>
                  <rect x="152" y="28" width="7" height="48" rx="3.5" fill="rgba(var(--amber-rgb),.75)"/>
                </g>
              </svg>
            </div>
          </article>
          <article class="usecase-card tilt-card" tabindex="0">
            <div class="usecase-top">
              <span class="usecase-icon"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3 4.5 7v5.2c0 4.2 2.9 7.3 7.5 8.8 4.6-1.5 7.5-4.6 7.5-8.8V7L12 3Z"/><path d="m8.8 12 2.2 2.2 4.2-4.6"/></svg></span>
              <span class="usecase-number">04 / RISK</span>
            </div>
            <h3>ریسک و حد ضرر</h3>
            <p>قبل از ورود مشخص کن اگر اشتباه کردی کجا خارج می‌شوی؛ AI جای این تصمیم را نمی‌گیرد.</p>
            <div class="micro-art" aria-hidden="true">
              <svg viewBox="0 0 190 110" fill="none">
                <path d="M20 76h150" stroke="rgba(var(--amber-rgb),.4)" stroke-width="2" stroke-linecap="round"/>
                <path d="M28 76v-20M65 76v-28M102 76v-18" stroke="rgba(var(--accent-2-rgb),.35)" stroke-width="8" stroke-linecap="round"/>
                <rect x="26" y="52" width="30" height="24" rx="5" fill="rgba(var(--accent-rgb),.22)" stroke="rgba(var(--accent-rgb),.5)"/>
                <g class="risk-knob"><circle cx="96" cy="62" r="9" fill="var(--amber)"/><path d="M96 62V44" stroke="var(--amber)" stroke-width="2" stroke-linecap="round"/></g>
                <path d="M132 76V40" stroke="rgba(var(--down-rgb),.55)" stroke-width="2" stroke-dasharray="4 5"/>
              </svg>
            </div>
          </article>
        </div>
      </div>
    </section>`;

  SLIDE_BODIES['ecosystem'] = () => {
    const nodes = TOOLS.map((tool, index) => {
      const angle = (-90 + index * 60) * Math.PI / 180;
      const left = 50 + 36 * Math.cos(angle);
      const top = 50 + 36 * Math.sin(angle);
      return `
        <button class="orbit-node" type="button" data-goto="${tool.slide}" style="left:${left.toFixed(1)}%;top:${top.toFixed(1)}%;--accent:${tool.accent}" aria-label="رفتن به اسلاید ${fa(tool.slide)}: ${tool.name}">
          <span class="orbit-node__name"><span class="orbit-node__dot"></span>${tool.name}</span>
          <span class="orbit-node__cat">${tool.category}</span>
        </button>`;
    }).join('');
    const legend = TOOLS.map((tool) => `
      <button class="orbit-legend-item" type="button" data-goto="${tool.slide}" style="--accent:${tool.accent}">
        <i></i><strong>${tool.name}</strong><span>${tool.category}</span>
      </button>`).join('');
    return `
    <section class="slide slide--orbit" data-slide="${slideNumberBySlug('ecosystem')}" data-slug="ecosystem" aria-label="اسلاید ${fa(slideNumberBySlug('ecosystem'))}: اکوسیستم ابزارها">
      <div class="slide__bg"></div>
      <div class="slide__glow slide__glow--green"></div>
      <img class="slide__art-img" src="${themedImage('assets/images/09-ecosystem.svg')}" alt="" aria-hidden="true" onerror="this.classList.add('is-missing')">
      <div class="slide__content">
        <div class="slide-head">
          <div class="kicker">۰۸ / نقشه‌ی ابزارها</div>
          <h2 class="title">یک نقشه، <em>شش ابزار</em></h2>
          <p class="lead lead--tight">روی هر گره کلیک کن تا مستقیم به اسلاید همان ابزار بروی. رنگ‌ها دسته‌ها را نشان می‌دهند؛ ترتیب، رتبه‌بندی نیست.</p>
        </div>
        <div class="orbit-layout">
          <div class="orbit-copy">
            <p class="tool-info__title">شش دسته‌ی اصلی <span class="badge badge--ghost">انتخاب آموزشی</span></p>
            <div class="orbit-legend">${legend}</div>
            <div class="tool-callout" style="margin-top:16px"><strong>یادت باشد:</strong> ابزار خوب به مسئله‌ی تو بستگی دارد، نه به تبلیغات.</div>
          </div>
          <div class="orbit-panel panel will-reveal" style="--reveal-delay:160ms">
            <div class="orbit-stage">
              <svg class="orbit-svg" viewBox="0 0 750 750" fill="none" aria-hidden="true">
                <circle cx="375" cy="375" r="280" stroke="rgba(var(--cyan-rgb),.22)" stroke-width="1.3" stroke-dasharray="4 10"/>
                <circle cx="375" cy="375" r="300" stroke="rgba(var(--accent-2-rgb),.16)" stroke-width="1"/>
                <ellipse cx="375" cy="375" rx="300" ry="118" stroke="rgba(var(--accent-2-rgb),.16)" stroke-width="1.2" transform="rotate(30 375 375)"/>
                <ellipse cx="375" cy="375" rx="300" ry="118" stroke="rgba(var(--accent-rgb),.15)" stroke-width="1.2" transform="rotate(-42 375 375)"/>
                <g stroke="rgba(var(--cyan-rgb),.2)" stroke-width="1" stroke-dasharray="2 9">
                  <path d="M375 75 629 228M629 228 629 522M629 522 375 675M375 675 121 522M121 522 121 228M121 228 375 75"/>
                </g>
                <g fill="rgba(var(--cyan-rgb),.65)">
                  <circle cx="375" cy="95" r="3"/><circle cx="629" cy="228" r="3"/><circle cx="610" cy="522" r="3"/>
                  <circle cx="375" cy="655" r="3"/><circle cx="121" cy="522" r="3"/><circle cx="140" cy="228" r="3"/>
                </g>
              </svg>
              <div class="orbit-core"><strong>AI CORE</strong><span>ابزار + انسان</span></div>
              ${nodes}
            </div>
          </div>
        </div>
      </div>
    </section>`;
  };



  function sparklineSvg(seed, positive = true) {
    const random = mulberry32(seed);
    const points = [];
    let y = 26;
    for (let i = 0; i < 12; i += 1) {
      y += (random() - (positive ? 0.42 : 0.58)) * 9;
      y = clamp(y, 5, 30);
      points.push([6 + i * 8, y]);
    }
    const d = points.map((p, i) => `${i === 0 ? 'M' : 'L'}${p[0]} ${p[1].toFixed(1)}`).join(' ');
    const color = positive ? 'var(--up)' : 'var(--down)';
    return `<svg class="scanner-spark" viewBox="0 0 100 34" fill="none" aria-hidden="true"><path d="${d}" stroke="${color}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><path d="${d} L100 34 L6 34 Z" fill="${color}" opacity=".08"/></svg>`;
  }

  function dotsMarkup(value) {
    let html = '<span class="compare-dots" aria-hidden="true">';
    for (let i = 1; i <= 5; i += 1) html += `<i class="${i <= value ? 'is-on' : ''}"></i>`;
    html += '</span>';
    return html;
  }

  const QC_SNIPPETS = {
    python: `<span class="c"># Simple moving-average crossover (conceptual)</span>
<span class="k">from</span> AlgorithmImports <span class="k">import</span> *

<span class="k">class</span> <span class="n">MomentumCycle</span>(QCAlgorithm):
    <span class="k">def</span> Initialize(self):
        self.SetStartDate(<span class="n">2020</span>, <span class="n">1</span>, <span class="n">1</span>)
        data = self.AddEquity(<span class="s">"SPY"</span>, Resolution.Daily)
        self.symbol = data.Symbol
        self.fast = self.EMA(self.symbol, <span class="n">20</span>)
        self.slow = self.EMA(self.symbol, <span class="n">60</span>)

    <span class="k">def</span> OnData(self, bar):
        <span class="k">if</span> self.fast.Current.Value &gt; self.slow.Current.Value:
            self.SetHoldings(self.symbol, <span class="n">0.5</span>)
        <span class="k">else</span>:
            self.Liquidate(self.symbol)`,
    csharp: `<span class="c">// Same idea in C#</span>
<span class="k">public class</span> <span class="n">MomentumCycle</span> : QCAlgorithm {
  <span class="k">public override void</span> Initialize() {
    AddEquity(<span class="s">"SPY"</span>, Resolution.Daily);
    var fast = EMA(<span class="s">"SPY"</span>, <span class="n">20</span>);
    var slow = EMA(<span class="s">"SPY"</span>, <span class="n">60</span>);
  }
}`
  };

  const SCANNER_ROWS = [
    { ticker: 'NVDA', setup: 'گپ صعودی + حجم', type: 'gap', price: '182.40', change: '+2.8%', score: 91, positive: true, seed: 11 },
    { ticker: 'TSLA', setup: 'شکست مقاومت', type: 'breakout', price: '244.10', change: '+1.9%', score: 84, positive: true, seed: 23 },
    { ticker: 'AMD', setup: 'برگشت از حمایت', type: 'reversal', price: '162.35', change: '+1.3%', score: 79, positive: true, seed: 34 },
    { ticker: 'COIN', setup: 'حجم غیرعادی', type: 'volume', price: '286.70', change: '+4.1%', score: 74, positive: true, seed: 45 },
    { ticker: 'PLTR', setup: 'شکست کانال', type: 'breakout', price: '74.85', change: '+1.1%', score: 70, positive: true, seed: 56 }
  ];

  const RANK_ROWS = [
    { symbol: 'NVDA', quality: 86, momentum: 78, mixed: 82 },
    { symbol: 'AVGO', quality: 84, momentum: 82, mixed: 83 },
    { symbol: 'MSFT', quality: 81, momentum: 66, mixed: 74 },
    { symbol: 'LLY', quality: 80, momentum: 74, mixed: 77 },
    { symbol: 'AMZN', quality: 77, momentum: 71, mixed: 74 }
  ];

  function scannerRowMarkup(row) {
    return `
      <div class="scanner-row" data-type="${row.type}" data-score="${row.score}" data-order="${SCANNER_ROWS.indexOf(row)}">
        <div class="scanner-symbol"><strong>${row.ticker}</strong><span>نمونه</span></div>
        <div class="scanner-setup">${row.setup}</div>
        ${sparklineSvg(row.seed, row.positive)}
        <div class="scanner-price">${row.price}</div>
        <div class="scanner-change is-up">${row.change}</div>
      </div>`;
  }

  function toolDemoMarkup(tool) {
    switch (tool.slug) {
      case 'trade-ideas':
        return `
          <div class="demo-head">
            <div><h3>اسکنر نمونه</h3><p>فیلترها را بزن؛ ردیف‌ها همان لحظه فیلتر و بر اساس قدرت ستاپ مرتب می‌شوند.</p></div>
            <span class="fake-badge">نمونه فرضی</span>
          </div>
          <div class="demo-body">
            <div class="scanner-filters" role="group" aria-label="فیلتر اسکنر">
              <button class="filter-chip is-active" type="button" data-scanner-filter="all">همه</button>
              <button class="filter-chip" type="button" data-scanner-filter="gap">گپ</button>
              <button class="filter-chip" type="button" data-scanner-filter="breakout">شکست</button>
              <button class="filter-chip" type="button" data-scanner-filter="volume">حجم</button>
              <button class="filter-chip" type="button" data-scanner-filter="reversal">برگشتی</button>
              <button class="demo-btn" type="button" id="scanner-sort">مرتب‌سازی بر قدرت</button>
            </div>
            <div class="scanner-list" id="scanner-list" aria-live="polite">
              ${SCANNER_ROWS.slice().sort((a, b) => b.score - a.score).map(scannerRowMarkup).join('')}
            </div>
            <div class="demo-footnote"><span>قیمت‌ها و تیکرها فقط برای نمایش منطق اسکنرند.</span><strong>${tool.review}</strong></div>
          </div>`;
      case 'trendspider':
        return `
          <div class="demo-head">
            <div><h3>چارت خودکار</h3><p>دکمه‌ها را بزن؛ خط روند، سطوح و الگوی نمونه روی کندل‌ها رسم می‌شوند.</p></div>
            <span class="fake-badge">نمونه فرضی</span>
          </div>
          <div class="demo-body">
            <div class="demo-canvas-wrap">
              <canvas id="spider-canvas" aria-label="چارت تکنیکال خودکار نمونه"></canvas>
            </div>
            <div class="demo-controls" role="group" aria-label="لایه‌های چارت">
              <button class="demo-btn is-on" type="button" data-spider-toggle="trend">خط روند</button>
              <button class="demo-btn is-on" type="button" data-spider-toggle="levels">حمایت/مقاومت</button>
              <button class="demo-btn" type="button" data-spider-toggle="pattern">الگوی نمونه</button>
            </div>
            <div class="chart-legend"><span><i></i>خط روند خودکار</span><span><i class="is-blue"></i>حمایت/مقاومت</span><span>${tool.review}</span></div>
          </div>`;
      case 'tickeron':
        return `
          <div class="demo-head">
            <div><h3>الگو در برابر سیگنال</h3><p>الگوی قیمتی نمونه را با سیگنال مدل مقایسه کن؛ خروجی مدل احتمال است، نه دستور.</p></div>
            <span class="fake-badge">نمونه فرضی</span>
          </div>
          <div class="demo-body">
            <div class="demo-canvas-wrap">
              <canvas id="tickeron-canvas" aria-label="تشخیص الگو و سیگنال نمونه"></canvas>
            </div>
            <div class="demo-controls" role="group" aria-label="لایه‌های تشخیص الگو">
              <button class="demo-btn is-on" type="button" data-tickeron-toggle="pattern">نمایش الگو</button>
              <button class="demo-btn is-on" type="button" data-tickeron-toggle="signal">مقایسه‌ی سیگنال</button>
            </div>
            <div class="tool-callout"><strong>نکته:</strong> «اعتماد مدل» به معنای سود قطعی نیست؛ عملکرد گذشته تضمین آینده نیست.</div>
          </div>`;
      case 'kavout':
        return `
          <div class="demo-head">
            <div><h3>رتبه‌بندی نمونه</h3><p>با دکمه‌ی رتبه‌بندی مجدد، معیار را عوض کن و ببین ترتیب چطور تغییر می‌کند.</p></div>
            <span class="fake-badge">نمونه فرضی</span>
          </div>
          <div class="demo-body">
            <div class="rank-head">
              <div class="chart-legend"><span><i class="is-amber"></i>امتیاز کیفی</span><span>اعداد ساختگی‌اند</span></div>
              <button class="demo-btn" type="button" id="rank-shuffle">رتبه‌بندی مجدد</button>
            </div>
            <div class="rank-list" id="rank-list" aria-live="polite"></div>
            <div class="tool-callout tool-callout--warn"><strong>هشدار:</strong> امتیاز بالا به معنای سود قطعی نیست.</div>
            <div class="demo-footnote"><span>${tool.review}</span><strong>یک نمونه‌ی آموزشی، نه رتبه‌بندی واقعی</strong></div>
          </div>`;
      case 'capitalise-ai':
        return `
          <div class="demo-head">
            <div><h3>از جمله تا فلوچارت</h3><p>جمله‌ی انگلیسی را ویرایش کن و «تبدیل» را بزن؛ شرط‌ها و اقدام‌ها ساخته می‌شوند.</p></div>
            <span class="fake-badge">دموی مفهومی</span>
          </div>
          <div class="demo-body">
            <div class="nlp-wrap">
              <input class="nlp-input" id="nlp-input" type="text" dir="ltr" spellcheck="false" autocomplete="off" aria-label="جمله‌ی انگلیسی استراتژی" value="When RSI(14) &lt; 30 and price &gt; SMA(200), buy 10% and exit at +5%">
              <button class="btn btn--primary btn--small" id="flow-build" type="button">تبدیل به فلوچارت</button>
            </div>
            <div class="flow-canvas" id="flow-canvas" aria-live="polite"></div>
            <div class="demo-footnote"><span>${tool.review}</span><strong>منطق ساخته‌شده نمونه است</strong></div>
          </div>`;
      case 'quantconnect':
        return `
          <div class="demo-head">
            <div><h3>کد و منحنی بک‌تست</h3><p>زبان را عوض کن و بک‌تست را دوباره اجرا کن؛ منحنی و کد نمونه‌اند.</p></div>
            <span class="fake-badge">نمونه فرضی</span>
          </div>
          <div class="demo-body">
            <div class="quant-grid">
              <div class="code-editor">
                <div class="code-tabs" role="tablist" aria-label="زبان کد">
                  <button class="code-tab is-active" type="button" data-qc-lang="python" role="tab" aria-selected="true">Python</button>
                  <button class="code-tab" type="button" data-qc-lang="csharp" role="tab" aria-selected="false">C#</button>
                </div>
                <pre class="code-body" id="qc-code" aria-live="polite">${QC_SNIPPETS.python}</pre>
                <div class="code-foot"><span>LEAN / بک‌تست چنددارایی</span><strong>Sample algo</strong></div>
              </div>
              <div class="equity-panel">
                <div class="equity-canvas-wrap"><canvas id="qc-canvas" aria-label="منحنی بک‌تست نمونه"></canvas></div>
                <div class="chart-legend"><span><i></i>منحنی نمونه</span><span><i class="is-blue"></i>داده‌ی گذشته</span></div>
              </div>
            </div>
            <div class="demo-controls">
              <button class="btn btn--primary btn--small" id="qc-run" type="button">اجرای بک‌تست</button>
              <span class="tool-callout" style="padding:5px 11px;font-size:17px"><strong>یادآوری:</strong> بک‌تست خوب، تضمین آینده نیست.</span>
            </div>
            <div class="demo-footnote"><span>${tool.review}</span><strong>کد و منحنی فقط نمایش مفهومی‌اند</strong></div>
          </div>`;
      default:
        return '';
    }
  }

  function toolBody(tool) {
    const slide = SLIDES[tool.slide - 1];
    const toolOrder = TOOLS.findIndex((item) => item.slug === tool.slug) + 1;
    const metrics = tool.bars.map(([label, value]) => `
      <div class="metric">
        <div class="metric__top"><span class="metric__label">${label}</span></div>
        <div class="metric__bar"><i class="metric__fill" style="--v:${value}"></i></div>
      </div>`).join('');
    const pros = tool.pros.map((item) => `<li>${item}</li>`).join('');
    const limits = tool.limits.map((item) => `<li>${item}</li>`).join('');
    return `
    <section class="slide slide--tool slide--${tool.slug}" data-slide="${tool.slide}" data-slug="${tool.slug}" aria-label="اسلاید ${fa(tool.slide)}: ${tool.name}">
      <div class="slide__bg"></div>
      <div class="slide__glow slide__glow--green"></div>
      <img class="slide__art-img" src="${themedImage(slide.image)}" alt="" aria-hidden="true" onerror="this.classList.add('is-missing')">
      <div class="slide__content">
        <div class="tool-head">
          <div>
            <div class="kicker">${slide.kicker} / ${tool.category}</div>
            <h2 class="tool-title" id="slide-title-${tool.slug}"><span>${tool.name}</span></h2>
            <p class="tool-tagline">${tool.tagline}</p>
          </div>
          <div class="tool-badges">
            <span class="badge">ابزار ${fa(toolOrder)} از ${fa(TOOLS.length)}</span>
            <span class="fake-badge">دموی نمونه فرضی</span>
          </div>
        </div>
        <div class="tool-body">
          <aside class="tool-info panel" aria-label="ارزیابی کیفی ${tool.name}">
            <p class="tool-info__title">ارزیابی کیفی <span class="badge badge--ghost">بر اساس اطلاعات عمومی</span></p>
            <div class="metric-list">${metrics}</div>
            <div class="tool-points">
              <div><h3>نقاط قوت</h3><ul>${pros}</ul></div>
              <div class="is-limit"><h3>محدودیت</h3><ul>${limits}</ul></div>
            </div>
            <div class="tool-info__bottom">
              <div class="tool-fit"><strong>مناسب برای:</strong> ${tool.fit}</div>
              <a class="btn btn--primary" href="${tool.site}" target="_blank" rel="noopener noreferrer">سایت رسمی ${tool.name} ${externalIcon}</a>
            </div>
          </aside>
          <div class="tool-demo panel" aria-label="دموی تعاملی ${tool.name}">
            ${toolDemoMarkup(tool)}
          </div>
        </div>
      </div>
    </section>`;
  }

  TOOLS.forEach((tool) => {
    SLIDE_BODIES[tool.slug] = () => toolBody(tool);
  });

  SLIDE_BODIES['comparison'] = () => {
    const filterButtons = [
      ['all', 'همه'], ['scanner', 'اسکنر'], ['technical', 'تحلیل تکنیکال'],
      ['signal', 'سیگنال/رتبه'], ['nocode', 'بدون کد'], ['code', 'کدنویسی']
    ].map(([value, label], index) => `<button class="filter-chip ${index === 0 ? 'is-active' : ''}" type="button" data-compare-filter="${value}">${label}</button>`).join('');
    const rows = TOOLS.map((tool) => `
      <div class="compare-row" role="link" tabindex="0" data-goto="${tool.slide}" data-compare-cat="${tool.filter}" data-automation="${tool.automation}" aria-label="${tool.name}؛ ${tool.focus}">
        <div class="compare-tool"><strong>${tool.name}</strong><span>${tool.category}</span></div>
        <div data-label="تمرکز">${tool.tableFocus}</div>
        <div data-label="مهارت">${tool.skill}</div>
        <div data-label="خودکارسازی">${dotsMarkup(tool.automation)}</div>
        <div class="compare-exec" data-label="اجرای سفارش">${tool.execution}</div>
        <div data-label="مناسب برای">${tool.fitShort}</div>
      </div>`).join('');
    return `
    <section class="slide slide--compare" data-slide="${slideNumberBySlug('comparison')}" data-slug="comparison" aria-label="اسلاید ${fa(slideNumberBySlug('comparison'))}: مقایسه‌ی ابزارها">
      <div class="slide__bg"></div>
      <div class="slide__glow slide__glow--blue"></div>
      <img class="slide__art-img" src="${themedImage('assets/images/16-comparison.svg')}" alt="" aria-hidden="true" onerror="this.classList.add('is-missing')">
      <div class="slide__content">
        <div class="slide-head">
          <div class="kicker">۱۵ / مقایسه</div>
          <h2 class="title">کدام ابزار، <em>برای کدام کار؟</em></h2>
          <p class="lead lead--tight">جدول کیفی برای مقایسه‌ی سریع است، نه رتبه‌بندی رسمی. روی هر ردیف کلیک کن تا به جزئیات همان ابزار بروی.</p>
        </div>
        <div class="compare-toolbar">
          <div class="compare-filters" role="group" aria-label="فیلتر نوع عملکرد">${filterButtons}</div>
          <button class="btn btn--ghost btn--small sort-btn" id="compare-sort" type="button" aria-pressed="false">مرتب‌سازی: خودکارسازی <span id="compare-sort-ind" dir="ltr">↕</span></button>
        </div>
        <div class="compare-wrap">
          <div class="compare-table" id="compare-table" role="table" aria-label="مقایسه‌ی ابزارها">
            <div class="compare-row compare-row--head" role="row">
              <div>ابزار</div><div>تمرکز</div><div>مهارت</div><div>خودکارسازی</div><div>اجرای سفارش</div><div>مناسب برای</div>
            </div>
            ${rows}
          </div>
        </div>
        <div class="demo-footnote" style="margin-top:10px"><span>«اجرای سفارش» به پلن، بروکر و اتصال‌ها بستگی دارد؛ در سایت رسمی بررسی کن.</span><strong>بررسی‌شده در ۱۹ دسامبر ۲۰۲۶</strong></div>
      </div>
    </section>`;
  };

  SLIDE_BODIES['risk-trust'] = () => `
    <section class="slide slide--risk" data-slide="${slideNumberBySlug('risk-trust')}" data-slug="risk-trust" aria-label="اسلاید ${fa(slideNumberBySlug('risk-trust'))}: مزیت‌ها و محدودیت‌ها">
      <div class="slide__bg"></div>
      <div class="slide__glow slide__glow--green"></div>
      <img class="slide__art-img" src="${themedImage('assets/images/17-risk.svg')}" alt="" aria-hidden="true" onerror="this.classList.add('is-missing')">
      <div class="slide__content">
        <div class="risk-layout">
          <div class="risk-copy">
            <div class="kicker kicker--amber">۱۶ / مرزهای اعتماد</div>
            <h2 class="title">مزیت‌ها و <em>محدودیت‌ها</em></h2>
            <p class="lead lead--tight">AI احتمال می‌دهد، نه قطعیت. بزرگ‌ترین خطر، بیش‌برازش است: مدلی که روی گذشته عالی است، روی آینده شکننده می‌شود.</p>
            <div class="risk-points">
              <div class="risk-point will-reveal" style="--reveal-delay:120ms">
                <span class="risk-point__icon"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3v4M12 17v4M3 12h4M17 12h4"/><circle cx="12" cy="12" r="4"/></svg></span>
                <div><h3>احتمال، نه قطعیت</h3><p>خروجی مدل را کنار سناریوی بد بخوان؛ هیچ سیگنالی تضمین سود نیست.</p></div>
              </div>
              <div class="risk-point risk-point--warn will-reveal" style="--reveal-delay:200ms">
                <span class="risk-point__icon"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 18V6M4 18h16M8 15l4-5 3 2 4-6"/></svg></span>
                <div><h3>بیش‌برازش</h3><p>پیچیدگی زیاد، مدل را به حفظ کردن گذشته تشویق می‌کند؛ نه یاد گرفتن الگو.</p></div>
              </div>
              <div class="risk-point will-reveal" style="--reveal-delay:280ms">
                <span class="risk-point__icon"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="8" r="3.2"/><path d="M5 20c.6-3.6 3-5.4 7-5.4s6.4 1.8 7 5.4"/></svg></span>
                <div><h3>مسئولیت انسان</h3><p>ابزار قوی، تصمیم‌گیرنده‌ی نهایی نیست. مدیریت ریسک و اجرا با توست.</p></div>
              </div>
            </div>
          </div>
          <div class="overfit-panel panel will-reveal" style="--reveal-delay:160ms">
            <div class="overfit-panel__head">
              <div><h3>ترازوی اعتماد</h3><p>اسلایدر را حرکت بده؛ پیچیدگی بیشتر، ترازو را به سمت محدودیت‌ها می‌برد.</p></div>
              <span class="fake-badge">داده‌ی شبیه‌سازی‌شده</span>
            </div>
            <div class="balance-stage" aria-hidden="true">
              <svg viewBox="0 0 900 230" fill="none" preserveAspectRatio="xMidYMid meet">
                <defs>
                  <linearGradient id="beam-grad" x1="0" y1="0" x2="1" y2="0"><stop stop-color="var(--down)"/><stop offset=".5" stop-color="var(--accent-2)"/><stop offset="1" stop-color="var(--accent)"/></linearGradient>
                  <linearGradient id="pan-pro" x1="0" y1="0" x2="0" y2="1"><stop stop-color="rgba(var(--accent-rgb),.26)"/><stop offset="1" stop-color="rgba(var(--accent-rgb),.03)"/></linearGradient>
                  <linearGradient id="pan-con" x1="0" y1="0" x2="0" y2="1"><stop stop-color="rgba(var(--down-rgb),.22)"/><stop offset="1" stop-color="rgba(var(--down-rgb),.02)"/></linearGradient>
                  <filter id="beam-glow"><feGaussianBlur stdDeviation="5" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
                </defs>
                <ellipse cx="450" cy="215" rx="148" ry="10" fill="rgba(var(--cyan-rgb),.1)"/>
                <rect x="436" y="82" width="28" height="126" rx="13" fill="var(--surface-2)" stroke="rgba(var(--line-rgb),.3)" stroke-width="2"/>
                <rect x="354" y="208" width="192" height="12" rx="6" fill="var(--surface-2)" stroke="rgba(var(--line-rgb),.22)" stroke-width="2"/>
                <g class="balance-beam" id="balance-beam">
                  <path d="M116 82 H784" stroke="url(#beam-grad)" stroke-width="10" stroke-linecap="round" filter="url(#beam-glow)"/>
                  <circle cx="450" cy="82" r="17" fill="var(--surface)" stroke="var(--cyan)" stroke-width="4"/>
                  <circle cx="450" cy="82" r="5" fill="var(--cyan-ink)"/>
                  <g class="balance-pan balance-pan--con">
                    <path d="M146 82 V134" stroke="rgba(var(--down-rgb),.6)" stroke-width="2"/>
                    <path d="M94 136 Q146 184 198 136 Z" fill="url(#pan-con)" stroke="rgba(var(--down-rgb),.55)" stroke-width="2"/>
                    <text x="146" y="120" text-anchor="middle" fill="var(--down-ink)" font-size="30" font-family="Vazirmatn, Tahoma, sans-serif">محدودیت‌ها</text>
                  </g>
                  <g class="balance-pan balance-pan--pro">
                    <path d="M754 82 V134" stroke="rgba(var(--accent-rgb),.6)" stroke-width="2"/>
                    <path d="M702 136 Q754 184 806 136 Z" fill="url(#pan-pro)" stroke="rgba(var(--accent-rgb),.55)" stroke-width="2"/>
                    <text x="754" y="120" text-anchor="middle" fill="var(--up-ink)" font-size="30" font-family="Vazirmatn, Tahoma, sans-serif">مزیت‌ها</text>
                  </g>
                </g>
              </svg>
            </div>
            <div class="overfit-chart-wrap"><canvas id="overfit-canvas" aria-label="نمودار مفهومی بیش‌برازش"></canvas></div>
            <div class="overfit-controls">
              <label for="complexity">پیچیدگی مدل <output id="complexity-val" for="complexity">۴</output></label>
              <input class="range" id="complexity" type="range" min="1" max="10" step="1" value="4" aria-label="پیچیدگی مدل">
            </div>
            <div class="overfit-verdict" id="overfit-verdict" role="status"><span>تعادل نسبی؛ هنوز جای آزمون خارج از نمونه هست.</span><strong>نمونه‌ی مفهومی</strong></div>
          </div>
        </div>
      </div>
    </section>`;

  SLIDE_BODIES['future'] = () => `
    <section class="slide slide--future" data-slide="${slideNumberBySlug('future')}" data-slug="future" aria-label="اسلاید ${fa(slideNumberBySlug('future'))}: آینده‌ی ترید با AI">
      <div class="slide__bg"></div>
      <div class="slide__glow slide__glow--blue"></div>
      <img class="slide__art-img" src="${themedImage('assets/images/18-future.svg')}" alt="" aria-hidden="true" onerror="this.classList.add('is-missing')">
      <div class="slide__content">
        <div class="future-layout">
          <div class="future-copy">
            <div class="kicker">۱۷ / چشم‌انداز</div>
            <h2 class="title title--sm">آینده‌ی ترید <em>با AI</em></h2>
            <p class="lead lead--tight">AI از تحلیل سریع‌تر و الگوهای پیچیده‌تر تا خودکارسازی و مدیریت بهتر ریسک پیش می‌رود؛ اما نظارت انسانی، امنیت اطلاعات و کنترل ریسک حذف نمی‌شوند.</p>
            <div class="timeline">
              <div class="timeline-item" style="--timeline-i:0">
                <span class="timeline-dot">۰۱</span>
                <div><h3>تحلیل سریع‌تر، الگوهای پیچیده‌تر</h3><p>مدل‌ها حجم زیادی داده را در چند لحظه می‌سنجند و الگوهایی را می‌بینند که در نگاه انسانی به‌سختی دیده می‌شوند.</p><small>در حال شکل‌گیری</small></div>
              </div>
              <div class="timeline-item" style="--timeline-i:1">
                <span class="timeline-dot">۰۲</span>
                <div><h3>خودکارسازی و مدیریت بهتر ریسک</h3><p>اجرای خودکار شرط‌ها و محاسبه‌ی دقیق‌تر حجم و حد ضرر؛ به شرطی که با کنترل ریسک همراه باشد.</p><small>در حال شکل‌گیری</small></div>
              </div>
              <div class="timeline-item" style="--timeline-i:2">
                <span class="timeline-dot">۰۳</span>
                <div><h3>نظارت انسانی، امنیت و کنترل ریسک</h3><p>تأکید بر تصمیم انسان، امنیت اطلاعات و توقف‌های ریسک؛ ابزار قوی جای مسئولیت را نمی‌گیرد.</p><small>پرسش باز</small></div>
              </div>
            </div>
          </div>
          <div class="network-panel panel will-reveal" style="--reveal-delay:180ms">
            <div class="network-canvas-wrap"><canvas id="future-canvas" aria-label="شبکه‌ی جهانی بازارها، نمایش مفهومی"></canvas></div>
            <div class="network-panel__note"><span>شبکه‌ی مفهومی بازارها؛ خطوط و نقاط داده‌ی واقعی نیستند.</span><span class="fake-badge">نمونه فرضی</span></div>
          </div>
        </div>
      </div>
    </section>`;

  SLIDE_BODIES['closing'] = () => {
    const words = [
      ['AI', 'plain'], ['سرعت', 'plain'], ['می‌دهد؛', 'plain'],
      ['تصمیم', 'grad'], ['مال', 'grad'], ['توست.', 'grad']
    ].map(([word, style], index) => `<span class="word" style="--word-i:${index}">${style === 'grad' ? `<em>${word}</em>` : word}</span>`).join(' ');
    const sourceCards = TOOLS.map((tool) => `
      <a class="source-card" href="${tool.site}" target="_blank" rel="noopener noreferrer" aria-label="سایت رسمی ${tool.name}">
        <span><strong>${tool.name}</strong><span>${new URL(tool.site).hostname.replace('www.', '')}</span></span>
        ${externalIcon}
      </a>`).join('');
    return `
    <section class="slide slide--closing" data-slide="${slideNumberBySlug('closing')}" data-slug="closing" aria-label="اسلاید ${fa(slideNumberBySlug('closing'))}: جمع‌بندی">
      <div class="slide__bg"></div>
      <div class="slide__glow slide__glow--green"></div>
      <div class="slide__glow slide__glow--blue"></div>
      <img class="slide__art-img" src="${themedImage('assets/images/19-closing.svg')}" alt="" aria-hidden="true" onerror="this.classList.add('is-missing')">
      <div class="slide__content">
        <div class="closing-layout">
          <div class="kicker">۱۸ / جمع‌بندی</div>
          <h2 class="closing-title" aria-label="AI سرعت می‌دهد؛ تصمیم مال توست.">${words}</h2>
          <p class="closing-sub">ابزار قوی، معامله‌گر آگاه‌تر. هر ابزاری که دیدیم، یک نقطه‌ی قوت و یک محدودیت داشت؛ انتخاب درست به مسئله‌ی تو بستگی دارد.</p>
          <div class="source-grid" aria-label="منابع رسمی">${sourceCards}</div>
          <div class="closing-disclaimer"><span class="badge badge--amber">یادآوری</span><span>این ارائه آموزشی است و توصیه‌ی مالی نیست.</span></div>
          <div class="closing-actions">
            <button class="btn btn--primary" type="button" data-goto="1">شروع دوباره از اول</button>
            <button class="btn btn--ghost" type="button" data-overview-open>نمای کلی اسلایدها</button>
          </div>
          <div class="closing-reviewed">آخرین بازبینی منابع: ۱۹ دسامبر ۲۰۲۶ • TrendSpider و Capitalise در آن روز از مرورگر ما در دسترس نبودند.</div>
        </div>
      </div>
    </section>`;
  };

  SLIDES.forEach((slide) => {
    slide.body = SLIDE_BODIES[slide.slug];
  });



  /* ------------------------------------------------------------------------
     03b. Shared chart helpers
     ------------------------------------------------------------------------ */
  function candleGeometry(candles, box, padRatio = 0.08, extra = 0) {
    let min = Infinity;
    let max = -Infinity;
    candles.forEach((c) => {
      min = Math.min(min, c.low);
      max = Math.max(max, c.high);
    });
    const pad = Math.max((max - min) * padRatio, 0.01);
    min -= pad;
    max += pad;
    const step = box.w / candles.length;
    const body = Math.max(2, step * 0.56);
    return {
      candles, box, min, max, step, body, extra,
      xFor: (index) => box.x + index * step + step / 2,
      yFor: (price) => box.y + (max - price) / (max - min) * box.h
    };
  }

  function drawCandleSeries(ctx, geom, { progress = 1, selected = -1, line = false, alpha = 1 } = {}) {
    const { candles, box, body, extra } = geom;
    const total = candles.length;
    const shown = Math.max(0, progress * total);

    if (selected >= 0) {
      const sx = geom.xFor(selected);
      ctx.save();
      ctx.fillStyle = 'rgba(var(--cyan-rgb), 0.075)';
      ctx.fillRect(sx - geom.step * 0.48, box.y - 8, geom.step * 0.96, box.h + 16);
      ctx.strokeStyle = 'rgba(var(--cyan-rgb), 0.25)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(sx, box.y - 8);
      ctx.lineTo(sx, box.y + box.h + 8);
      ctx.stroke();
      ctx.restore();
    }

    candles.forEach((c, index) => {
      const local = clamp(shown - index, 0, 1);
      if (local <= 0) return;
      const x = geom.xFor(index);
      const openY = geom.yFor(c.open);
      const closeY = geom.yFor(c.close);
      const highY = geom.yFor(c.high);
      const lowY = geom.yFor(c.low);
      const up = c.close >= c.open;
      const color = up ? 'var(--up)' : 'var(--down)';
      const bodyTop = Math.min(openY, closeY);
      const bodyBottom = Math.max(openY, closeY);
      const bodyHeight = Math.max(1.6, (bodyBottom - bodyTop) * local);
      ctx.save();
      ctx.globalAlpha = alpha * (0.25 + 0.75 * local);
      ctx.strokeStyle = color;
      ctx.fillStyle = color;
      ctx.lineWidth = extra === 1 ? 1.4 : 1.2;
      const wickStart = highY + (bodyTop - highY) * (1 - local);
      const wickEnd = lowY + (bodyBottom - lowY) * (1 - local);
      ctx.beginPath();
      ctx.moveTo(x, wickStart);
      ctx.lineTo(x, wickEnd);
      ctx.stroke();
      roundRect(ctx, x - body / 2, bodyTop, body, bodyHeight, 1.5);
      ctx.fill();
      ctx.restore();
    });

    if (line) {
      ctx.save();
      ctx.beginPath();
      let started = false;
      const lineShown = progress * total;
      candles.forEach((c, index) => {
        if (lineShown < index) return;
        const x = geom.xFor(index);
        const y = geom.yFor(c.close);
        if (!started) { ctx.moveTo(x, y); started = true; } else { ctx.lineTo(x, y); }
      });
      const gradient = ctx.createLinearGradient(box.x, 0, box.x + box.w, 0);
      gradient.addColorStop(0, 'rgba(var(--accent-rgb), .35)');
      gradient.addColorStop(.55, 'rgba(var(--cyan-rgb), .9)');
      gradient.addColorStop(1, 'rgba(var(--accent-rgb), .95)');
      ctx.strokeStyle = gradient;
      ctx.lineWidth = 2.4;
      ctx.lineJoin = 'round';
      ctx.lineCap = 'round';
      ctx.shadowColor = 'rgba(var(--accent-rgb), .55)';
      ctx.shadowBlur = 12;
      ctx.stroke();
      ctx.restore();
    }
  }

  function createScene(root, setup) {
    const ac = typeof window.AbortController === 'function' ? new AbortController() : null;
    const registered = [];
    const on = (el, event, handler, options = {}) => {
      if (!el) return;
      if (ac) {
        el.addEventListener(event, handler, { ...options, signal: ac.signal });
      } else {
        el.addEventListener(event, handler, options);
        registered.push([el, event, handler, options]);
      }
    };
    const env = { root, on, ac };
    const handlers = setup(env) || {};
    let running = false;
    if (handlers.init) handlers.init();
    const api = {
      init() { if (handlers.init) handlers.init(); },
      start() {
        if (running) return;
        running = true;
        if (handlers.start) handlers.start();
      },
      stop() {
        if (!running) return;
        running = false;
        if (handlers.stop) handlers.stop();
      },
      destroy() {
        if (handlers.destroy) handlers.destroy();
        if (ac) ac.abort();
        else registered.forEach(([el, event, handler, options]) => el.removeEventListener(event, handler, options));
        if (running) {
          running = false;
          if (handlers.stop) handlers.stop();
        }
      }
    };
    return api;
  }

  const SCENES = new Map();
  function registerScene(id, factory) {
    SCENES.set(id, factory);
  }
  let currentScene = null;

  function mountScene(index) {
    if (currentScene) {
      currentScene.destroy();
      currentScene = null;
    }
    const slide = SLIDES[index];
    const root = stage.querySelector(`.slide[data-slug="${slide.slug}"]`);
    const factory = SCENES.get(slide.slug);
    if (!root || !factory) return;
    currentScene = createScene(root, (env) => factory(env));
    currentScene.start();
  }

  /* ------------------------------------------------------------------------
     04. Scenes
     ------------------------------------------------------------------------ */

  /* Scene 1 — cover: live candles + responsive particles */
  registerScene('cover', ({ root, on }) => {
    const canvas = $('#cover-candle-canvas', root);
    const candles = makeCandles({ count: 46, seed: 4201, start: 100, drift: 0.38, volatility: 2.1 });
    const random = mulberry32(9001);
    const particles = Array.from({ length: 34 }, () => ({
      x: random(), y: random(), vx: (random() - 0.5) * 0.012, vy: (random() - 0.5) * 0.012,
      r: 0.7 + random() * 1.8, hue: random() > 0.64 ? 'var(--cyan)' : 'var(--accent)'
    }));
    let view = null;
    let raf = 0;
    let running = false;
    let progress = 0;
    let lastTime = 0;
    let clock = 0;
    let pointer = { x: -999, y: -999 };

    const resize = () => {
      view = fitCanvas(canvas);
      if (prefersReduced() && view) draw(0, 0);
    };
    const ro = observeResize([canvas.parentElement], resize);

    function draw(time, dt) {
      if (!view) return;
      const { ctx, width, height } = view;
      ctx.clearRect(0, 0, width, height);
      ctx.save();
      ctx.fillStyle = 'rgba(var(--bg-deep-rgb), 0.2)';
      ctx.fillRect(0, 0, width, height);

      const box = { x: 44, y: height * 0.18, w: width - 88, h: height * 0.64 };
      drawGrid(ctx, width, height, { cols: 7, rows: 5, color: 'rgba(var(--grid-rgb), 0.065)' });

      const geom = candleGeometry(candles, box, 0.1, 1);
      ctx.save();
      ctx.globalAlpha = 0.95;
      drawCandleSeries(ctx, geom, { progress, line: true, alpha: 0.95 });
      ctx.restore();

      const last = candles[candles.length - 1];
      const lastX = geom.xFor(candles.length - 1);
      const lastY = geom.yFor(last.close);
      const pulse = 0.5 + 0.5 * Math.sin(time * 2.2);
      ctx.save();
      ctx.globalAlpha = progress > 0.9 ? 1 : progress;
      ctx.fillStyle = 'rgba(var(--accent-rgb), .13)';
      ctx.fillRect(lastX - 1, box.y, 2, box.h);
      ctx.strokeStyle = 'rgba(var(--accent-rgb), .32)';
      ctx.setLineDash([5, 7]);
      ctx.beginPath();
      ctx.moveTo(box.x, lastY);
      ctx.lineTo(box.x + box.w, lastY);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.beginPath();
      ctx.arc(lastX, lastY, 6 + pulse * 7, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(var(--accent-rgb), .55)';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(lastX, lastY, 3.2, 0, Math.PI * 2);
      ctx.fillStyle = 'var(--up-ink)';
      ctx.shadowColor = 'var(--accent)';
      ctx.shadowBlur = 18;
      ctx.fill();
      ctx.restore();

      // floating particles, gently aware of the pointer
      const px = pointer.x;
      const py = pointer.y;
      const reduce = prefersReduced();
      particles.forEach((p) => {
        if (isPinterestMobile()) return;
        if (!reduce) {
          p.x += p.vx * (dt / 16.7);
          p.y += p.vy * (dt / 16.7);
          const dx = p.x * width - px;
          const dy = p.y * height - py;
          const dist2 = dx * dx + dy * dy;
          if (dist2 < 15000 && dist2 > 1) {
            const force = (1 - dist2 / 15000) * 0.0007;
            p.x += (dx / Math.sqrt(dist2)) * force * (dt / 16.7);
            p.y += (dy / Math.sqrt(dist2)) * force * (dt / 16.7);
          }
          if (p.x < 0) p.x = 1; if (p.x > 1) p.x = 0;
          if (p.y < 0) p.y = 1; if (p.y > 1) p.y = 0;
        }
        ctx.save();
        ctx.globalAlpha = 0.35 + 0.35 * Math.sin(time * 0.8 + p.x * 9);
        ctx.fillStyle = p.hue;
        ctx.shadowColor = p.hue;
        ctx.shadowBlur = 8;
        ctx.beginPath();
        ctx.arc(p.x * width, p.y * height, p.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      });

      ctx.restore();
    }

    function frame(timestamp) {
      if (!running) return;
      if (!mobileFrameAllowed(timestamp)) { raf = window.requestAnimationFrame(frame); return; }
      if (!lastTime) lastTime = timestamp;
      const dt = Math.min(42, timestamp - lastTime);
      lastTime = timestamp;
      clock = timestamp / 1000;
      progress = Math.min(1, progress + dt / 1500);
      draw(clock, dt);
      raf = window.requestAnimationFrame(frame);
    }

    on(canvas, 'pointermove', (event) => {
      if (!view) return;
      const rect = canvas.getBoundingClientRect();
      pointer = { x: event.clientX - rect.left, y: event.clientY - rect.top };
    });
    on(canvas, 'pointerleave', () => { pointer = { x: -999, y: -999 }; });
    on(window, 'themechange', () => { if (view) draw(clock || 0, 0); });

    return {
      start() {
        running = true;
        resize();
        if (prefersReduced()) {
          progress = 1;
          draw(0, 0);
          return;
        }
        progress = 0;
        lastTime = 0;
        raf = window.requestAnimationFrame(frame);
      },
      stop() {
        running = false;
        window.cancelAnimationFrame(raf);
      },
      destroy() {
        running = false;
        window.cancelAnimationFrame(raf);
        ro.disconnect();
        releaseCanvas(canvas);
      }
    };
  });

  /* Scene 2 — trading basics: interactive candle + $100 simulator */
  registerScene('trading-basics', ({ root, on }) => {
    const canvas = $('#candle-canvas', root);
    const card = canvas ? canvas.parentElement : null;
    const tooltip = $('#candle-tooltip', root);
    const ttOpen = $('#tt-open', root);
    const ttClose = $('#tt-close', root);
    const ttHigh = $('#tt-high', root);
    const ttLow = $('#tt-low', root);
    const simValue = $('#sim-value', root);
    const simPnl = $('#sim-pnl', root);
    const simUp = $('#sim-up', root);
    const simDown = $('#sim-down', root);
    const simReset = $('#sim-reset', root);
    const candles = makeCandles({ count: 18, seed: 20261220, start: 100, drift: 0.1, volatility: 1.55 });
    const reveal = createReveal();
    let view = null;
    let selected = -1;
    let raf = 0;
    let running = false;
    let entered = false;
    let lastTouchPick = 0;
    let pointer = { x: 0, y: 0 };
    let simState = 100;

    const resize = () => { view = fitCanvas(canvas); draw(); };
    const ro = observeResize([canvas ? canvas.parentElement : null], resize);

    function draw() {
      if (!view) return;
      const { ctx, width, height } = view;
      ctx.clearRect(0, 0, width, height);
      const box = { x: 46, y: 36, w: width - 92, h: height * 0.68 };
      const volumeBox = { x: 46, y: box.y + box.h + 30, w: width - 92, h: height * 0.13 };
      drawGrid(ctx, width, height, { cols: 6, rows: 5, color: 'rgba(var(--grid-rgb), 0.065)' });
      const geom = candleGeometry(candles, box, 0.1);

      // price scale labels (market data uses Latin digits)
      ctx.save();
      ctx.font = '600 14px Inter, system-ui, sans-serif';
      ctx.fillStyle = 'rgba(var(--muted-rgb), .9)';
      ctx.textAlign = 'left';
      for (let i = 0; i <= 4; i += 1) {
        const value = geom.max - (geom.max - geom.min) * (i / 4);
        const y = box.y + box.h * (i / 4);
        ctx.fillText(value.toFixed(1), 8, y + 5);
      }
      ctx.restore();

      drawCandleSeries(ctx, geom, { progress: reveal.value, selected, line: false });

      // volume bars
      const maxVolume = Math.max(...candles.map((c) => c.volume));
      candles.forEach((c, index) => {
        const x = geom.xFor(index);
        const barH = (c.volume / maxVolume) * volumeBox.h;
        const up = c.close >= c.open;
        ctx.save();
        ctx.globalAlpha = index === selected ? 0.95 : 0.35;
        ctx.fillStyle = up ? 'rgba(var(--up-rgb), .7)' : 'rgba(var(--down-rgb), .65)';
        roundRect(ctx, x - geom.step * 0.26, volumeBox.y + volumeBox.h - barH, geom.step * 0.52, barH, 1.5);
        ctx.fill();
        ctx.restore();
      });

      // last price marker
      const last = candles[candles.length - 1];
      const lastY = geom.yFor(last.close);
      ctx.save();
      ctx.strokeStyle = 'rgba(var(--cyan-rgb), .25)';
      ctx.setLineDash([5, 7]);
      ctx.beginPath();
      ctx.moveTo(box.x, lastY);
      ctx.lineTo(box.x + box.w, lastY);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = 'rgba(var(--accent-rgb), .92)';
      roundRect(ctx, box.x + box.w - 56, lastY - 12, 56, 24, 8);
      ctx.fill();
      ctx.fillStyle = 'var(--on-accent)';
      ctx.font = '700 13px Inter, system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(last.close.toFixed(1), box.x + box.w - 28, lastY + 4);
      ctx.restore();
    }

    function frame(timestamp) {
      if (!running) return;
      if (!mobileFrameAllowed(timestamp)) { raf = window.requestAnimationFrame(frame); return; }
      raf = 0;
      reveal.tick(timestamp);
      draw();
      if (reveal.active) raf = window.requestAnimationFrame(frame);
    }

    function pick(event) {
      if (!view) return;
      if (event.pointerType === 'touch' && event.type !== 'pointerdown') {
        const now = performance.now();
        if (now - lastTouchPick < 33) return;
        lastTouchPick = now;
      }
      const rect = canvas.getBoundingClientRect();
      const x = event.clientX - rect.left;
      const y = event.clientY - rect.top;
      pointer = { x, y };
      const box = { x: 46, y: 36, w: view.width - 92, h: view.height * 0.68 };
      const step = box.w / candles.length;
      const index = Math.floor((x - box.x) / step);
      selected = (index >= 0 && index < candles.length && y >= box.y - 20 && y <= box.y + box.h + 24) ? index : -1;
      if (tooltip) {
        if (selected >= 0) {
          const c = candles[selected];
          if (ttOpen) ttOpen.textContent = formatPrice(c.open);
          if (ttClose) ttClose.textContent = formatPrice(c.close);
          if (ttHigh) ttHigh.textContent = formatPrice(c.high);
          if (ttLow) ttLow.textContent = formatPrice(c.low);
          const cardRect = card.getBoundingClientRect();
          const cardW = Math.max(1, cardRect.width);
          const cardH = Math.max(1, cardRect.height);
          const tipW = Math.max(180, tooltip.offsetWidth || 220);
          const tipH = Math.max(90, tooltip.offsetHeight || 120);
          const left = clamp(x + 18, 12, Math.max(12, cardW - tipW - 12));
          const top = clamp(y - tipH - 18, 12, Math.max(12, cardH - tipH - 12));
          tooltip.style.left = `${left}px`;
          tooltip.style.top = `${top}px`;
          tooltip.classList.add('is-visible');
        } else {
          tooltip.classList.remove('is-visible');
        }
      }
      draw();
    }

    on(canvas, 'pointermove', pick);
    on(canvas, 'pointerdown', pick);
    on(canvas, 'pointerleave', () => {
      selected = -1;
      if (tooltip) tooltip.classList.remove('is-visible');
      if (running) draw();
    });

    function updateSimulator(next) {
      simState = next;
      if (!simValue || !simPnl) return;
      const pct = Math.round(((simState - 100) / 100) * 100);
      simValue.textContent = `$${fa(simState)}`;
      simPnl.textContent = pct > 0 ? `+${fa(pct)}٪` : `${pct < 0 ? '−' : ''}${fa(Math.abs(pct))}٪`;
      simPnl.classList.toggle('is-up', pct > 0);
      simPnl.classList.toggle('is-down', pct < 0);
      if (simUp) simUp.classList.toggle('is-picked', next === 110);
      if (simDown) simDown.classList.toggle('is-picked', next === 90);
    }

    on(simUp, 'click', () => updateSimulator(110));
    on(simDown, 'click', () => updateSimulator(90));
    on(simReset, 'click', () => updateSimulator(100));
    on(window, 'themechange', () => { if (view) draw(); });

    return {
      start() {
        running = true;
        if (!entered) {
          entered = true;
          if (prefersReduced()) reveal.finish(); else reveal.reset();
        }
        resize();
        updateSimulator(100);
        if (reveal.active && !raf) raf = window.requestAnimationFrame(frame);
      },
      stop() {
        running = false;
        window.cancelAnimationFrame(raf);
        raf = 0;
      },
      destroy() {
        running = false;
        window.cancelAnimationFrame(raf);
        raf = 0;
        ro.disconnect();
        releaseCanvas(canvas);
      }
    };
  });

  /* Scene 3 — neural network walkthrough */
  registerScene('neural-network', ({ root, on }) => {
    const canvas = $('#neural-canvas', root);
    const status = $('#neural-status', root);
    const nextBtn = $('#neural-next', root);
    const autoBtn = $('#neural-auto', root);
    const stepButtons = $$('[data-neural-step]', root);
    const layerCounts = [4, 5, 6, 6, 2];
    const layerX = [0.1, 0.3, 0.5, 0.7, 0.885];
    const layerLabels = ['داده', 'ویژگی', 'پنهان', 'پنهان', 'خروجی'];
    const layerColors = ['var(--cyan)', 'var(--accent-2)', 'var(--accent)', 'var(--accent)', 'var(--amber)'];
    const stepText = [
      { title: 'داده‌های خام', text: '<strong>ورودی:</strong> قیمت، حجم و رویدادها. شبکه از داده‌ی بازار تغذیه می‌شود؛ کیفیت داده، سقف کیفیت خروجی است.' },
      { title: 'استخراج ویژگی', text: '<strong>ویژگی‌ها:</strong> روند، نوسان و الگو. مدل به‌جای پیش‌بینی خام، نشانه‌های معنادار را برجسته می‌کند.' },
      { title: 'لایه‌های پنهان', text: '<strong>ترکیب:</strong> هر لایه الگوهای ساده‌تر را با هم ترکیب می‌کند تا به الگوهای پیچیده‌تر برسد.' },
      { title: 'خروجی احتمال', text: '<strong>خروجی:</strong> معمولاً یک احتمال یا امتیاز است؛ عدد باید همراه با عدم‌قطعیت خوانده شود.' },
      { title: 'تصمیم انسان', text: '<strong>نکته:</strong> همه‌ی ابزارها معامله اجرا نمی‌کنند؛ بعضی فقط تحلیل یا سیگنال می‌دهند. تصمیم نهایی با شماست.' }
    ];
    const weightsByStep = [
      [1, 0.15, 0.04, 0.02, 0.02],
      [0.45, 1, 0.25, 0.08, 0.04],
      [0.15, 0.55, 1, 1, 0.25],
      [0.08, 0.22, 0.45, 0.65, 1],
      [0.4, 0.58, 0.78, 0.9, 1]
    ];
    const insetCandles = makeCandles({ count: 26, seed: 313, start: 100, drift: 0.36, volatility: 1.6 });
    const chartReveal = createReveal();
    let activeStep = 0;
    let chartStarted = false;
    let nodes = [];
    let view = null;
    let raf = 0;
    let running = false;
    let autoTimer = 0;
    let autoOn = false;
    let startDelay = 0;
    let lastTime = 0;
    let clock = 0;

    function buildNodes(width, height) {
      const top = 56;
      const bottom = height - 206;
      const centerY = (top + bottom) / 2;
      const maxCount = Math.max(...layerCounts);
      const spacing = Math.min(52, (bottom - top) / (maxCount + 1));
      nodes = layerCounts.map((count, layer) => Array.from({ length: count }, (_, index) => ({
        x: width * layerX[layer],
        y: centerY + (index - (count - 1) / 2) * spacing,
        layer,
        index
      })));
    }

    function resize() {
      view = fitCanvas(canvas);
      if (view) buildNodes(view.width, view.height);
      draw();
    }
    const ro = observeResize([canvas ? canvas.parentElement : null], resize);

    function drawInset(ctx, width, height) {
      const box = { x: width * 0.06, y: height - 174, w: width * 0.88, h: 138 };
      ctx.save();
      roundRect(ctx, box.x, box.y, box.w, box.h, 18);
      ctx.fillStyle = 'rgba(var(--surface-rgb), .86)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(var(--accent-rgb), .35)';
      ctx.lineWidth = 1.4;
      ctx.stroke();
      ctx.fillStyle = 'rgba(var(--accent-rgb), .92)';
      ctx.font = '600 18px Vazirmatn, Tahoma, sans-serif';
      ctx.textAlign = 'right';
      ctx.direction = 'rtl';
      ctx.fillText('نمودار تحلیل‌شده (نمونه فرضی)', box.x + box.w - 20, box.y + 27);
      const chartBox = { x: box.x + 24, y: box.y + 40, w: box.w - 48, h: box.h - 54 };
      const geom = candleGeometry(insetCandles, chartBox, 0.08);
      drawCandleSeries(ctx, geom, { progress: chartReveal.value, line: true, alpha: 0.92 });
      ctx.restore();
    }

    function draw() {
      if (!view) return;
      const { ctx, width, height } = view;
      ctx.clearRect(0, 0, width, height);
      drawGrid(ctx, width, height, { cols: 8, rows: 5, color: 'rgba(var(--grid-rgb), 0.055)' });
      if (!nodes.length) buildNodes(width, height);

      const layerWeights = weightsByStep[activeStep];

      // connections
      for (let layer = 0; layer < nodes.length - 1; layer += 1) {
        const weight = Math.max(layerWeights[layer], layerWeights[layer + 1]);
        ctx.save();
        ctx.lineWidth = weight > 0.7 ? 1.4 : 1;
        ctx.strokeStyle = `rgba(var(--accent-2-rgb), ${0.055 + weight * 0.12})`;
        nodes[layer].forEach((from) => {
          nodes[layer + 1].forEach((to) => {
            ctx.beginPath();
            ctx.moveTo(from.x, from.y);
            ctx.lineTo(to.x, to.y);
            ctx.stroke();
          });
        });
        ctx.restore();
      }

      // moving pulses along the active part of the network
      for (let layer = 0; layer < nodes.length - 1; layer += 1) {
        if (layerWeights[layer] < 0.3 && layerWeights[layer + 1] < 0.3) continue;
        nodes[layer].forEach((from, i) => {
          nodes[layer + 1].forEach((to, j) => {
            if ((i + j + layer) % 3 !== 0) return;
            const phase = (clock * 0.22 + i * 0.17 + j * 0.11 + layer * 0.23) % 1;
            const x = from.x + (to.x - from.x) * phase;
            const y = from.y + (to.y - from.y) * phase;
            ctx.save();
            ctx.globalAlpha = 0.18 + 0.5 * Math.sin(phase * Math.PI);
            ctx.fillStyle = layerColors[layer + 1];
            ctx.shadowColor = layerColors[layer + 1];
            ctx.shadowBlur = 10;
            ctx.beginPath();
            ctx.arc(x, y, 2.4, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
          });
        });
      }

      // nodes
      nodes.forEach((layerNodes, layer) => {
        const weight = layerWeights[layer];
        const pulse = 0.5 + 0.5 * Math.sin(clock * 2.4 + layer);
        const active = weight > 0.65;
        const color = layerColors[layer];
        layerNodes.forEach((node) => {
          ctx.save();
          if (active) {
            ctx.fillStyle = color;
            ctx.globalAlpha = 0.1 + 0.06 * pulse;
            ctx.beginPath();
            ctx.arc(node.x, node.y, 15 + weight * 7 + pulse * 3, 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.globalAlpha = 1;
          ctx.fillStyle = 'var(--surface)';
          ctx.strokeStyle = color;
          ctx.lineWidth = active ? 2.6 : 1.4;
          if (active) { ctx.shadowColor = color; ctx.shadowBlur = 18; }
          ctx.beginPath();
          ctx.arc(node.x, node.y, active ? 9.5 : 7.5, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.restore();
        });

        ctx.save();
        ctx.font = `${active ? '700' : '500'} 18px Vazirmatn, Tahoma, sans-serif`;
        ctx.fillStyle = active ? color : 'rgba(var(--muted-rgb), .82)';
        ctx.textAlign = 'center';
        ctx.fillText(layerLabels[layer], width * layerX[layer], 34);
        ctx.restore();
      });

      // data particles entering from the left
      ctx.save();
      for (let i = 0; i < 12; i += 1) {
        const phase = (clock * 0.35 + i * 0.19) % 1;
        const target = nodes[0][i % nodes[0].length];
        const x = phase * target.x;
        const y = target.y + Math.sin(phase * 8 + i) * 8;
        ctx.globalAlpha = 0.55 * (1 - phase);
        ctx.fillStyle = i % 2 ? 'var(--cyan)' : 'var(--accent)';
        ctx.beginPath();
        ctx.arc(x, y, 2.2, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();

      // output probability meter (sample)
      if (activeStep >= 3) {
        const meterW = 230;
        const meterX = width * 0.08;
        const meterY = height - 206 - 4;
        ctx.save();
        ctx.fillStyle = 'rgba(var(--muted-rgb), .9)';
        ctx.font = '500 17px Vazirmatn, Tahoma, sans-serif';
        ctx.textAlign = 'right';
        ctx.direction = 'rtl';
        ctx.fillText('احتمال نمونه: ۶۸٪', meterX + meterW, meterY - 10);
        ctx.fillStyle = 'rgba(255, 255, 255, .08)';
        roundRect(ctx, meterX, meterY, meterW, 9, 99);
        ctx.fill();
        const gradient = ctx.createLinearGradient(meterX, 0, meterX + meterW, 0);
        gradient.addColorStop(0, 'var(--accent-2)'); gradient.addColorStop(1, 'var(--accent)');
        ctx.fillStyle = gradient;
        roundRect(ctx, meterX, meterY, meterW * 0.68, 9, 99);
        ctx.fill();
        ctx.restore();
      }

      if (activeStep === 4) drawInset(ctx, width, height);
    }

    function frame(timestamp) {
      if (!running) return;
      if (!mobileFrameAllowed(timestamp)) { raf = window.requestAnimationFrame(frame); return; }
      lastTime = timestamp;
      clock = timestamp / 1000;
      if (activeStep === 4) chartReveal.tick(timestamp);
      draw();
      raf = window.requestAnimationFrame(frame);
    }

    function syncStep() {
      stepButtons.forEach((button) => {
        const step = Number(button.dataset.neuralStep);
        const active = step === activeStep;
        button.classList.toggle('is-active', active);
        button.setAttribute('aria-selected', active ? 'true' : 'false');
      });
      if (status) {
        status.innerHTML = `${stepText[activeStep].text}`;
        status.classList.toggle('is-warn', activeStep === 4);
      }
      if (nextBtn) {
        nextBtn.textContent = activeStep === 4 ? 'شروع از مرحله‌ی اول' : 'مرحله‌ی بعد';
        nextBtn.insertAdjacentHTML('beforeend', ' <span dir="ltr">←</span>');
      }
      if (activeStep === 4 && !chartStarted) {
        chartStarted = true;
        if (prefersReduced()) chartReveal.finish(); else chartReveal.reset();
      }
      if (activeStep === 4) stopAuto();
      if (running) draw();
    }

    function setStep(next, fromAuto = false) {
      window.clearTimeout(startDelay);
      activeStep = ((next % 5) + 5) % 5;
      syncStep();
      if (fromAuto && activeStep === 4) stopAuto();
    }

    function stopAuto() {
      autoOn = false;
      window.clearInterval(autoTimer);
      autoTimer = 0;
      if (autoBtn) {
        autoBtn.textContent = 'پخش خودکار';
        autoBtn.classList.remove('is-active');
      }
    }

    function startAuto() {
      if (autoOn) { stopAuto(); return; }
      if (activeStep === 4) activeStep = 0;
      autoOn = true;
      if (autoBtn) {
        autoBtn.textContent = 'توقف پخش';
        autoBtn.classList.add('is-active');
      }
      syncStep();
      autoTimer = window.setInterval(() => {
        if (!autoOn) return;
        if (activeStep >= 4) { stopAuto(); return; }
        activeStep += 1;
        syncStep();
        if (activeStep >= 4) stopAuto();
      }, 1450);
    }

    stepButtons.forEach((button) => {
      on(button, 'click', () => {
        stopAuto();
        setStep(Number(button.dataset.neuralStep));
      });
    });
    on(nextBtn, 'click', () => { stopAuto(); setStep(activeStep + 1); });
    on(autoBtn, 'click', startAuto);
    on(document, 'visibilitychange', () => { if (document.hidden) stopAuto(); });
    on(window, 'themechange', () => { if (view) draw(); });

    return {
      start() {
        running = true;
        activeStep = 0;
        chartStarted = false;
        chartReveal.finish();
        resize();
        syncStep();
        if (!prefersReduced()) {
          raf = window.requestAnimationFrame(frame);
          window.clearTimeout(startDelay);
          startDelay = window.setTimeout(() => {
            if (running && !autoOn) startAuto();
          }, 620);
        }
      },
      stop() {
        running = false;
        stopAuto();
        window.clearTimeout(startDelay);
        window.cancelAnimationFrame(raf);
      },
      destroy() {
        running = false;
        stopAuto();
        window.clearTimeout(startDelay);
        window.cancelAnimationFrame(raf);
        ro.disconnect();
        releaseCanvas(canvas);
      }
    };
  });



  /* Scene 4 — use-case cards with pointer tilt + spotlight */
  registerScene('use-cases', ({ root, on }) => {
    const cards = $$('.tilt-card', root);
    const reset = (card) => {
      card.style.setProperty('--rx', '0deg');
      card.style.setProperty('--ry', '0deg');
      card.style.setProperty('--cap-x', '50%');
      card.style.setProperty('--cap-y', '50%');
    };
    cards.forEach((card) => {
      on(card, 'pointermove', (event) => {
        if (prefersReduced()) return;
        const rect = card.getBoundingClientRect();
        const x = clamp((event.clientX - rect.left) / rect.width, 0, 1);
        const y = clamp((event.clientY - rect.top) / rect.height, 0, 1);
        card.style.setProperty('--rx', `${((0.5 - y) * 5.5).toFixed(2)}deg`);
        card.style.setProperty('--ry', `${((x - 0.5) * 6.5).toFixed(2)}deg`);
        card.style.setProperty('--cap-x', `${(x * 100).toFixed(1)}%`);
        card.style.setProperty('--cap-y', `${(y * 100).toFixed(1)}%`);
      });
      on(card, 'pointerleave', () => reset(card));
      on(card, 'blur', () => reset(card));
    });
    return {
      start() {},
      stop() {},
      destroy() { cards.forEach(reset); }
    };
  });

  /* Scene 5 — orbit panel spotlight */
  registerScene('ecosystem', ({ root, on }) => {
    const panel = $('.orbit-panel', root);
    on(panel, 'pointermove', (event) => {
      if (!panel || prefersReduced()) return;
      const rect = panel.getBoundingClientRect();
      const x = clamp((event.clientX - rect.left) / rect.width, 0, 1);
      const y = clamp((event.clientY - rect.top) / rect.height, 0, 1);
      panel.style.setProperty('--cap-x', `${(x * 100).toFixed(1)}%`);
      panel.style.setProperty('--cap-y', `${(y * 100).toFixed(1)}%`);
    });
    return { start() {}, stop() {}, destroy() {} };
  });

  /* Scene 6 — Trade Ideas scanner */
  registerScene('trade-ideas', ({ root, on }) => {
    const list = $('#scanner-list', root);
    const rows = $$('.scanner-row', list);
    const chips = $$('[data-scanner-filter]', root);
    const sortBtn = $('#scanner-sort', root);
    let activeFilter = 'all';
    let sortOn = true;

    function apply() {
      rows.forEach((row) => {
        const match = activeFilter === 'all' || row.dataset.type === activeFilter;
        row.classList.toggle('is-hidden', !match);
        const order = sortOn ? 100 - Number(row.dataset.score) : Number(row.dataset.order);
        row.style.order = String(order);
      });
    }
    function syncSortLabel() {
      if (!sortBtn) return;
      sortBtn.classList.toggle('is-on', sortOn);
      sortBtn.textContent = sortOn ? 'مرتب‌سازی: قدرت ستاپ' : 'بازگشت به ترتیب اولیه';
      sortBtn.setAttribute('aria-pressed', sortOn ? 'true' : 'false');
    }
    chips.forEach((chip) => {
      on(chip, 'click', () => {
        activeFilter = chip.dataset.scannerFilter;
        chips.forEach((c) => c.classList.toggle('is-active', c === chip));
        apply();
      });
    });
    on(sortBtn, 'click', () => { sortOn = !sortOn; syncSortLabel(); apply(); });
    syncSortLabel();
    apply();
    return { start() {}, stop() {}, destroy() {} };
  });

  /* Scene 7 — TrendSpider auto chart */
  registerScene('trendspider', ({ root, on }) => {
    const canvas = $('#spider-canvas', root);
    const toggleButtons = $$('[data-spider-toggle]', root);
    const candles = makeCandles({ count: 46, seed: 777, start: 100, drift: 0.34, volatility: 1.9 });
    const state = { trend: true, levels: true, pattern: false };
    const reveal = createReveal();
    let view = null;
    let raf = 0;
    let running = false;
    let entered = false;
    let clock = 0;

    const resize = () => { view = fitCanvas(canvas); if (prefersReduced()) draw(0); };
    const ro = observeResize([canvas ? canvas.parentElement : null], resize);

    function trendLine(geom) {
      const values = candles.map((c) => c.close);
      const n = values.length;
      const meanX = (n - 1) / 2;
      const meanY = values.reduce((sum, value) => sum + value, 0) / n;
      let numerator = 0;
      let denominator = 0;
      values.forEach((value, index) => {
        numerator += (index - meanX) * (value - meanY);
        denominator += (index - meanX) ** 2;
      });
      const slope = denominator === 0 ? 0 : numerator / denominator;
      const intercept = meanY - slope * meanX;
      return { slope, intercept };
    }

    function draw(time) {
      if (!view) return;
      const { ctx, width, height } = view;
      ctx.clearRect(0, 0, width, height);
      drawGrid(ctx, width, height, { cols: 7, rows: 5, color: 'rgba(var(--grid-rgb), 0.06)' });
      const box = { x: 48, y: 42, w: width - 96, h: height - 86 };
      const geom = candleGeometry(candles, box, 0.09, 1);
      drawCandleSeries(ctx, geom, { progress: reveal.value, line: false, alpha: 0.95 });

      if (state.levels) {
        const recent = candles.slice(-26);
        const support = Math.min(...recent.map((c) => c.low));
        const resistance = Math.max(...recent.map((c) => c.high));
        const ySup = geom.yFor(support);
        const yRes = geom.yFor(resistance);
        ctx.save();
        ctx.setLineDash([8, 8]);
        ctx.lineWidth = 1.6;
        ctx.strokeStyle = 'rgba(var(--accent-2-rgb), .72)';
        ctx.beginPath(); ctx.moveTo(box.x, ySup); ctx.lineTo(box.x + box.w, ySup); ctx.stroke();
        ctx.strokeStyle = 'rgba(var(--violet-rgb), .72)';
        ctx.beginPath(); ctx.moveTo(box.x, yRes); ctx.lineTo(box.x + box.w, yRes); ctx.stroke();
        ctx.setLineDash([]);
        ctx.font = '600 17px Vazirmatn, Tahoma, sans-serif';
        ctx.textAlign = 'right';
        ctx.direction = 'rtl';
        ctx.fillStyle = 'var(--accent-2-ink)';
        ctx.fillText('حمایت', box.x + box.w - 8, ySup - 9);
        ctx.fillStyle = 'var(--violet-ink)';
        ctx.fillText('مقاومت', box.x + box.w - 8, yRes - 9);
        ctx.restore();
      }

      if (state.trend) {
        const { slope, intercept } = trendLine(geom);
        const x1 = geom.xFor(0);
        const x2 = geom.xFor(candles.length - 1);
        const p1 = intercept + slope * 0;
        const p2 = intercept + slope * (candles.length - 1);
        const y1 = geom.yFor(p1);
        const y2 = geom.yFor(p2);
        const gradient = ctx.createLinearGradient(x1, y1, x2, y2);
        gradient.addColorStop(0, 'rgba(var(--accent-rgb), .28)');
        gradient.addColorStop(.55, 'rgba(var(--cyan-rgb), .95)');
        gradient.addColorStop(1, 'rgba(var(--accent-rgb), .95)');
        ctx.save();
        ctx.strokeStyle = gradient;
        ctx.lineWidth = 3.2;
        ctx.lineCap = 'round';
        ctx.shadowColor = 'rgba(var(--accent-rgb), .6)';
        ctx.shadowBlur = 18;
        ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
        const phase = (time * 0.28) % 1;
        const px = x1 + (x2 - x1) * phase;
        const py = y1 + (y2 - y1) * phase;
        ctx.fillStyle = 'var(--cyan-ink)';
        ctx.beginPath(); ctx.arc(px, py, 4.2, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
        ctx.save();
        ctx.font = '600 17px Vazirmatn, Tahoma, sans-serif';
        ctx.textAlign = 'left';
        ctx.fillStyle = 'var(--up-ink)';
        ctx.fillText('خط روند خودکار', box.x + 8, box.y + 24);
        ctx.restore();
      }

      if (state.pattern) {
        const start = candles.length - 14;
        const x1 = geom.xFor(start);
        const x2 = geom.xFor(candles.length - 1);
        const highs = candles.slice(start).map((c) => c.high);
        const lows = candles.slice(start).map((c) => c.low);
        const highSlope = (Math.min(...highs) - Math.max(...highs)) / 2;
        const lowSlope = (Math.max(...lows) - Math.min(...lows)) / 2;
        const highA = geom.yFor(Math.max(...highs) + highSlope * 0.2);
        const highB = geom.yFor(Math.min(...highs) - highSlope * 0.1);
        const lowA = geom.yFor(Math.min(...lows) - lowSlope * 0.2);
        const lowB = geom.yFor(Math.max(...lows) + lowSlope * 0.1);
        ctx.save();
        ctx.strokeStyle = 'rgba(var(--amber-rgb), .8)';
        ctx.lineWidth = 2;
        ctx.setLineDash([6, 7]);
        ctx.beginPath(); ctx.moveTo(x1, highA); ctx.lineTo(x2, highB); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(x1, lowA); ctx.lineTo(x2, lowB); ctx.stroke();
        ctx.setLineDash([]);
        ctx.fillStyle = 'var(--amber-ink)';
        ctx.font = '600 17px Vazirmatn, Tahoma, sans-serif';
        ctx.textAlign = 'right';
        ctx.direction = 'rtl';
        ctx.fillText('الگوی نمونه: فشردگی', x2, highA - 16);
        ctx.restore();
      }

      ctx.save();
      ctx.fillStyle = 'rgba(var(--muted-rgb), .72)';
      ctx.font = '500 14px Inter, system-ui, sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText('SAMPLE DATA', box.x, height - 14);
      ctx.restore();
    }

    function frame(timestamp) {
      if (!running) return;
      if (!mobileFrameAllowed(timestamp)) { raf = window.requestAnimationFrame(frame); return; }
      clock = timestamp / 1000;
      reveal.tick(timestamp);
      draw(clock);
      raf = window.requestAnimationFrame(frame);
    }

    toggleButtons.forEach((button) => {
      on(button, 'click', () => {
        const key = button.dataset.spiderToggle;
        state[key] = !state[key];
        button.classList.toggle('is-on', state[key]);
        if (running) draw(clock);
      });
    });
    on(window, 'themechange', () => { if (view) draw(clock); });

    return {
      start() {
        running = true;
        if (!entered) {
          entered = true;
          if (prefersReduced()) reveal.finish(); else reveal.reset();
        }
        resize();
        if (prefersReduced()) { draw(0); return; }
        raf = window.requestAnimationFrame(frame);
      },
      stop() { running = false; window.cancelAnimationFrame(raf); raf = 0; },
      destroy() { running = false; window.cancelAnimationFrame(raf); raf = 0; ro.disconnect(); releaseCanvas(canvas); }
    };
  });

  /* Scene 8 — Tickeron pattern vs AI signal */
  registerScene('tickeron', ({ root, on }) => {
    const canvas = $('#tickeron-canvas', root);
    const toggleButtons = $$('[data-tickeron-toggle]', root);
    const candles = makeCandles({ count: 46, seed: 808, start: 100, drift: 0.26, volatility: 2.25 });
    const state = { pattern: true, signal: true };
    const reveal = createReveal();
    let view = null;
    let raf = 0;
    let running = false;
    let entered = false;
    let clock = 0;

    const resize = () => { view = fitCanvas(canvas); if (prefersReduced()) draw(0); };
    const ro = observeResize([canvas ? canvas.parentElement : null], resize);

    function findPeaks() {
      const peaks = [];
      for (let i = 5; i < candles.length - 5; i += 1) {
        if (candles[i].high > candles[i - 1].high && candles[i].high > candles[i + 1].high) {
          if (peaks.length === 0 || candles[i].high > candles[peaks[peaks.length - 1]].high) peaks.push(i);
        }
      }
      const sorted = peaks.slice().sort((a, b) => candles[b].high - candles[a].high);
      const first = sorted.find((index) => index < candles.length * 0.55) ?? Math.round(candles.length * 0.36);
      const second = sorted.find((index) => index > first + 6) ?? Math.round(candles.length * 0.68);
      return [first, second].sort((a, b) => a - b);
    }

    function draw(time) {
      if (!view) return;
      const { ctx, width, height } = view;
      ctx.clearRect(0, 0, width, height);
      drawGrid(ctx, width, height, { cols: 7, rows: 5, color: 'rgba(var(--grid-rgb), 0.06)' });
      const box = { x: 46, y: 42, w: width - 92, h: height - 196 };
      const geom = candleGeometry(candles, box, 0.09, 1);
      drawCandleSeries(ctx, geom, { progress: reveal.value, line: false, alpha: 0.94 });

      if (state.pattern) {
        const [p1, p2] = findPeaks();
        const x1 = geom.xFor(p1);
        const x2 = geom.xFor(p2);
        const y1 = geom.yFor(candles[p1].high);
        const y2 = geom.yFor(candles[p2].high);
        const mid = Math.round((p1 + p2) / 2);
        const neckY = geom.yFor(Math.min(...candles.slice(p1, p2 + 1).map((c) => c.low)));
        const midX = (x1 + x2) / 2;
        const topY = Math.min(y1, y2) - 34;
        ctx.save();
        ctx.strokeStyle = 'rgba(var(--amber-rgb), .88)';
        ctx.lineWidth = 2.4;
        ctx.setLineDash([7, 7]);
        ctx.beginPath();
        ctx.moveTo(x1 - 26, y1 + 24);
        ctx.quadraticCurveTo(x1, topY, x2, y2 + 24);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.strokeStyle = 'rgba(var(--violet-rgb), .72)';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.moveTo(Math.min(x1, x2) - 20, neckY);
        ctx.lineTo(Math.max(x1, x2) + 20, neckY);
        ctx.stroke();
        ctx.fillStyle = 'var(--amber-ink)';
        ctx.font = '600 17px Vazirmatn, Tahoma, sans-serif';
        ctx.textAlign = 'center';
        ctx.direction = 'rtl';
        ctx.fillText('الگوی نمونه: دو قله', midX, topY - 12);
        ctx.fillStyle = 'var(--violet-ink)';
        ctx.fillText('خط گردن', Math.max(x1, x2) + 20, neckY - 9);
        ctx.restore();
      }

      if (state.signal) {
        const cardW = Math.min(270, width - 40);
        const cardH = 112;
        const cardX = 20;
        const cardY = Math.max(18, height - 142);
        const pulse = 0.5 + 0.5 * Math.sin(time * 2.1);
        ctx.save();
        roundRect(ctx, cardX, cardY, cardW, cardH, 18);
        ctx.fillStyle = 'rgba(var(--surface-rgb), .9)';
        ctx.fill();
        ctx.strokeStyle = `rgba(var(--amber-rgb), ${0.32 + pulse * 0.25})`;
        ctx.lineWidth = 1.4;
        ctx.stroke();
        ctx.fillStyle = 'var(--amber-ink)';
        ctx.font = '700 17px Vazirmatn, Tahoma, sans-serif';
        ctx.textAlign = 'right';
        ctx.direction = 'rtl';
        ctx.fillText('سیگنال AI (نمونه)', cardX + cardW - 16, cardY + 28);
        ctx.fillStyle = 'rgba(var(--ink-soft-rgb), .9)';
        ctx.font = '500 15px Vazirmatn, Tahoma, sans-serif';
        ctx.fillText('مقایسه‌ی الگو:', cardX + cardW - 16, cardY + 52);
        ctx.fillStyle = 'rgba(var(--accent-rgb), .95)';
        ctx.fillText('مثبت ۶۸٪', cardX + cardW - 16, cardY + 74);
        ctx.fillStyle = 'rgba(255, 255, 255, .09)';
        roundRect(ctx, cardX + 16, cardY + 88, cardW - 32, 8, 99);
        ctx.fill();
        ctx.fillStyle = 'rgba(var(--amber-rgb), .9)';
        roundRect(ctx, cardX + 16, cardY + 88, (cardW - 32) * 0.68, 8, 99);
        ctx.fill();
        ctx.restore();
      }

      ctx.save();
      ctx.fillStyle = 'rgba(var(--muted-rgb), .72)';
      ctx.font = '500 14px Inter, system-ui, sans-serif';
      ctx.textAlign = 'right';
      ctx.fillText('SAMPLE DATA', box.x + box.w, height - 14);
      ctx.restore();
    }

    function frame(timestamp) {
      if (!running) return;
      if (!mobileFrameAllowed(timestamp)) { raf = window.requestAnimationFrame(frame); return; }
      clock = timestamp / 1000;
      reveal.tick(timestamp);
      draw(clock);
      raf = window.requestAnimationFrame(frame);
    }

    toggleButtons.forEach((button) => {
      on(button, 'click', () => {
        const key = button.dataset.tickeronToggle;
        state[key] = !state[key];
        button.classList.toggle('is-on', state[key]);
        if (running) draw(clock);
      });
    });
    on(window, 'themechange', () => { if (view) draw(clock); });

    return {
      start() {
        running = true;
        if (!entered) {
          entered = true;
          if (prefersReduced()) reveal.finish(); else reveal.reset();
        }
        resize();
        if (prefersReduced()) { draw(0); return; }
        raf = window.requestAnimationFrame(frame);
      },
      stop() { running = false; window.cancelAnimationFrame(raf); raf = 0; },
      destroy() { running = false; window.cancelAnimationFrame(raf); raf = 0; ro.disconnect(); releaseCanvas(canvas); }
    };
  });



  /* Scene 9 — Kavout sample ranking */
  registerScene('kavout', ({ root, on }) => {
    const list = $('#rank-list', root);
    const shuffleBtn = $('#rank-shuffle', root);
    const modes = [
      { key: 'quality', label: 'کیفیت' },
      { key: 'momentum', label: 'مومنتوم' },
      { key: 'mixed', label: 'ترکیبی' }
    ];
    let modeIndex = 0;
    let raf = 0;

    function render() {
      if (!list) return;
      const mode = modes[modeIndex];
      const sorted = RANK_ROWS.slice().sort((a, b) => b[mode.key] - a[mode.key]);
      list.innerHTML = sorted.map((row, index) => `
        <div class="rank-row ${index === 0 ? 'is-top' : ''}" style="--score:0">
          <span class="rank-row__rank">${fa(index + 1)}</span>
          <span class="rank-row__symbol">${row.symbol}</span>
          <span class="rank-row__bar"><i></i></span>
          <span class="rank-row__score">${fa(row[mode.key])}</span>
        </div>`).join('');
      if (shuffleBtn) {
        shuffleBtn.textContent = `رتبه‌بندی مجدد • ${mode.label}`;
        shuffleBtn.setAttribute('aria-label', `رتبه‌بندی مجدد بر اساس ${mode.label}`);
      }
      const rows = $$('.rank-row', list);
      if (prefersReduced()) {
        rows.forEach((row, index) => row.style.setProperty('--score', String(sorted[index][mode.key] / 100)));
        return;
      }
      window.cancelAnimationFrame(raf);
      raf = window.requestAnimationFrame(() => {
        raf = window.requestAnimationFrame(() => {
          rows.forEach((row, index) => row.style.setProperty('--score', String(sorted[index][mode.key] / 100)));
        });
      });
    }

    on(shuffleBtn, 'click', () => {
      modeIndex = (modeIndex + 1) % modes.length;
      render();
    });

    return {
      start() { render(); },
      stop() { window.cancelAnimationFrame(raf); },
      destroy() { window.cancelAnimationFrame(raf); }
    };
  });

  /* Scene 10 — Capitalise.ai natural-language → flowchart */
  registerScene('capitalise-ai', ({ root, on }) => {
    const input = $('#nlp-input', root);
    const buildBtn = $('#flow-build', root);
    const flow = $('#flow-canvas', root);
    let timers = [];

    function escapeHtml(value) {
      return String(value).replace(/[&<>"']/g, (ch) => ({
        '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
      }[ch]));
    }
    function clearTimers() {
      timers.forEach((timer) => window.clearTimeout(timer));
      timers = [];
    }

    function build() {
      if (!flow || !input) return;
      clearTimers();
      const raw = input.value.trim();
      if (!raw) {
        flow.innerHTML = '<div class="flow-empty">یک جمله‌ی انگلیسی بنویس؛ مثلاً: When RSI(14) &lt; 30, buy 10% and exit at +5%</div>';
        return;
      }
      const withoutLead = raw.replace(/^\s*(when|if)\s+/i, '');
      const pieces = withoutLead.split(/,|\bthen\b/i);
      const conditionRaw = (pieces.shift() || '').trim();
      const actionRaw = pieces.join(' ').trim();
      const conditions = conditionRaw.split(/\s+and\s+/i).map((part) => part.trim()).filter(Boolean);
      const actions = actionRaw.split(/\s+and\s+/i).map((part) => part.trim()).filter(Boolean);
      if (!conditions.length || !actions.length) {
        flow.innerHTML = '<div class="flow-empty">جمله را به شکل «When شرط, اقدام» بنویس؛ مثلاً: When RSI(14) &lt; 30, buy 10%</div>';
        return;
      }
      const conditionNodes = conditions.map((condition) => `
        <div class="flow-node flow-node--condition">${escapeHtml(condition)}<small>شرط</small></div>`).join('<span class="flow-arrow">+</span>');
      const actionNodes = actions.map((action) => {
        const isExit = /\b(exit|sell|close|stop|short)\b/i.test(action);
        return `<div class="flow-node ${isExit ? 'flow-node--exit' : 'flow-node--action'}">${escapeHtml(action)}<small>${isExit ? 'خروج / کنترل' : 'اقدام'}</small></div>`;
      }).join('<span class="flow-arrow">+</span>');
      flow.innerHTML = `
        <div class="flow-label">شرط‌ها</div>
        <div class="flow-row">${conditionNodes}</div>
        <div class="flow-arrow" style="text-align:center">↓</div>
        <div class="flow-label">اقدام‌ها</div>
        <div class="flow-row">${actionNodes}</div>
        <div class="flow-label">خروجی</div>
        <div class="flow-row"><div class="flow-node flow-node--action">آماده‌ی آزمایش و اجرا<small>نمونه‌ی مفهومی</small></div></div>`;
      const nodes = $$('.flow-node', flow);
      if (prefersReduced()) {
        nodes.forEach((node) => node.classList.add('is-built'));
      } else {
        nodes.forEach((node, index) => {
          timers.push(window.setTimeout(() => node.classList.add('is-built'), 130 + index * 130));
        });
      }
    }

    on(buildBtn, 'click', build);
    on(input, 'keydown', (event) => {
      if (event.key === 'Enter') {
        event.preventDefault();
        build();
      }
    });

    return {
      start() {
        clearTimers();
        timers.push(window.setTimeout(build, prefersReduced() ? 0 : 260));
      },
      stop() { clearTimers(); },
      destroy() { clearTimers(); }
    };
  });

  /* Scene 11 — QuantConnect code + backtest curve */
  registerScene('quantconnect', ({ root, on }) => {
    const canvas = $('#qc-canvas', root);
    const codeEl = $('#qc-code', root);
    const tabs = $$('[data-qc-lang]', root);
    const runBtn = $('#qc-run', root);
    const random = mulberry32(5150);
    const equity = Array.from({ length: 74 }, (_, index) => {
      const t = index / 73;
      return 100 + t * 43 + Math.sin(index / 5.2) * 3.2 + (random() - 0.5) * 6.4;
    });
    let lang = 'python';
    let view = null;
    let raf = 0;
    let running = false;
    let progress = 1;
    let animating = false;
    let lastTime = 0;

    const resize = () => { view = fitCanvas(canvas); draw(0); };
    const ro = observeResize([canvas ? canvas.parentElement : null], resize);

    function draw(time) {
      if (!view) return;
      const { ctx, width, height } = view;
      ctx.clearRect(0, 0, width, height);
      drawGrid(ctx, width, height, { cols: 6, rows: 4, color: 'rgba(var(--grid-rgb), 0.06)' });
      const box = { x: 52, y: 34, w: width - 86, h: height - 82 };
      const min = Math.min(...equity) - 2;
      const max = Math.max(...equity) + 2;
      const xFor = (index) => box.x + (index / (equity.length - 1)) * box.w;
      const yFor = (value) => box.y + (max - value) / (max - min) * box.h;

      ctx.save();
      ctx.strokeStyle = 'rgba(var(--grid-rgb), .2)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(box.x, box.y);
      ctx.lineTo(box.x, box.y + box.h);
      ctx.lineTo(box.x + box.w, box.y + box.h);
      ctx.stroke();
      ctx.restore();

      const shown = Math.max(2, Math.round(progress * (equity.length - 1)) + 1);
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(xFor(0), box.y + box.h);
      for (let i = 0; i < shown; i += 1) ctx.lineTo(xFor(i), yFor(equity[i]));
      ctx.lineTo(xFor(shown - 1), box.y + box.h);
      ctx.closePath();
      const area = ctx.createLinearGradient(0, box.y, 0, box.y + box.h);
      area.addColorStop(0, 'rgba(var(--accent-rgb), .22)');
      area.addColorStop(1, 'rgba(var(--accent-rgb), 0)');
      ctx.fillStyle = area;
      ctx.fill();
      ctx.restore();

      ctx.save();
      ctx.beginPath();
      ctx.moveTo(xFor(0), yFor(equity[0]));
      for (let i = 1; i < shown; i += 1) ctx.lineTo(xFor(i), yFor(equity[i]));
      const stroke = ctx.createLinearGradient(box.x, 0, box.x + box.w, 0);
      stroke.addColorStop(0, 'rgba(var(--accent-rgb), .8)');
      stroke.addColorStop(.6, 'rgba(var(--cyan-rgb), .96)');
      stroke.addColorStop(1, 'rgba(var(--accent-2-rgb), .95)');
      ctx.strokeStyle = stroke;
      ctx.lineWidth = 2.8;
      ctx.lineJoin = 'round';
      ctx.lineCap = 'round';
      ctx.shadowColor = 'rgba(var(--accent-rgb), .6)';
      ctx.shadowBlur = 16;
      ctx.stroke();
      const lastIndex = shown - 1;
      ctx.fillStyle = 'var(--cyan-ink)';
      ctx.beginPath();
      ctx.arc(xFor(lastIndex), yFor(equity[lastIndex]), 4.6, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      ctx.save();
      ctx.fillStyle = 'rgba(var(--muted-rgb), .8)';
      ctx.font = '500 14px Inter, system-ui, sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText('SAMPLE EQUITY — BACKTEST', box.x, height - 14);
      ctx.fillStyle = 'rgba(var(--accent-rgb), .95)';
      ctx.textAlign = 'right';
      ctx.font = '600 14px Vazirmatn, Tahoma, sans-serif';
      ctx.direction = 'rtl';
      ctx.fillText('منحنی نمونه', box.x + box.w, height - 14);
      ctx.restore();
    }

    function frame(timestamp) {
      if (!running) return;
      if (!mobileFrameAllowed(timestamp)) { raf = window.requestAnimationFrame(frame); return; }
      if (!lastTime) lastTime = timestamp;
      const dt = Math.min(40, timestamp - lastTime);
      lastTime = timestamp;
      if (animating) {
        progress = Math.min(1, progress + dt / 1900);
        if (progress >= 1) animating = false;
      }
      draw(timestamp / 1000);
      raf = window.requestAnimationFrame(frame);
    }

    function startBacktest() {
      if (prefersReduced()) {
        progress = 1;
        animating = false;
        draw(0);
        return;
      }
      progress = 0;
      animating = true;
      lastTime = 0;
      if (!running) {
        running = true;
        raf = window.requestAnimationFrame(frame);
      }
    }

    function setLang(next) {
      lang = next;
      tabs.forEach((tab) => {
        const active = tab.dataset.qcLang === lang;
        tab.classList.toggle('is-active', active);
        tab.setAttribute('aria-selected', active ? 'true' : 'false');
      });
      if (codeEl) codeEl.innerHTML = QC_SNIPPETS[lang];
    }

    tabs.forEach((tab) => on(tab, 'click', () => setLang(tab.dataset.qcLang)));
    on(runBtn, 'click', startBacktest);
    on(window, 'themechange', () => { if (view) draw(0); });

    return {
      start() {
        running = true;
        setLang(lang);
        progress = 0;
        resize();
        startBacktest();
        if (!prefersReduced() && !raf) raf = window.requestAnimationFrame(frame);
      },
      stop() {
        running = false;
        animating = false;
        window.cancelAnimationFrame(raf);
        raf = 0;
      },
      destroy() {
        running = false;
        animating = false;
        window.cancelAnimationFrame(raf);
        raf = 0;
        ro.disconnect();
        releaseCanvas(canvas);
      }
    };
  });

  /* Scene 12 — comparison filters + sort + row keyboard */
  registerScene('comparison', ({ root, on }) => {
    const filters = $$('[data-compare-filter]', root);
    const rows = $$('.compare-row:not(.compare-row--head)', root);
    const sortBtn = $('#compare-sort', root);
    const sortInd = $('#compare-sort-ind', root);
    let activeFilter = 'all';
    let sortMode = 0;
    let timers = [];

    function clearTimers() {
      timers.forEach((timer) => window.clearTimeout(timer));
      timers = [];
    }

    function apply() {
      rows.forEach((row, index) => {
        const visible = activeFilter === 'all' || row.dataset.compareCat === activeFilter;
        row.classList.toggle('is-hidden', !visible);
        const automation = Number(row.dataset.automation);
        const order = sortMode === 0 ? index + 1 : sortMode === 1 ? 10 - automation : automation;
        row.style.order = String(order);
      });
      if (sortBtn) {
        sortBtn.setAttribute('aria-pressed', sortMode !== 0 ? 'true' : 'false');
        sortBtn.classList.toggle('is-active', sortMode !== 0);
      }
      if (sortInd) sortInd.textContent = sortMode === 0 ? '↕' : sortMode === 1 ? '↓' : '↑';
    }

    filters.forEach((button) => {
      on(button, 'click', () => {
        activeFilter = button.dataset.compareFilter;
        filters.forEach((item) => item.classList.toggle('is-active', item === button));
        apply();
        clearTimers();
        rows.forEach((row) => {
          if (row.classList.contains('is-hidden')) return;
          row.classList.add('is-match');
          timers.push(window.setTimeout(() => row.classList.remove('is-match'), 920));
        });
      });
    });

    on(sortBtn, 'click', () => {
      sortMode = (sortMode + 1) % 3;
      apply();
    });

    rows.forEach((row) => {
      on(row, 'keydown', (event) => {
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault();
          goToSlide(Number(row.dataset.goto) - 1);
        }
      });
    });

    apply();
    return {
      start() { apply(); },
      stop() {},
      destroy() { clearTimers(); }
    };
  });

  /* Scene 13 — overfitting balance + conceptual chart */
  registerScene('risk-trust', ({ root, on }) => {
    const canvas = $('#overfit-canvas', root);
    const slider = $('#complexity', root);
    const output = $('#complexity-val', root);
    const verdict = $('#overfit-verdict', root);
    const beam = $('#balance-beam', root);
    let view = null;
    let complexity = 4;

    const resize = () => { view = fitCanvas(canvas); draw(); };
    const ro = observeResize([canvas ? canvas.parentElement : null], resize);

    function pastCurve(t) {
      return 0.18 + 0.72 * (1 - Math.exp(-4.2 * t));
    }
    function futureCurve(t) {
      return clamp(0.15 + 0.72 * (1 - Math.exp(-6 * t)) - 0.9 * Math.pow(Math.max(0, t - 0.28), 1.3), 0.04, 0.95);
    }

    function draw() {
      if (!view) return;
      const { ctx, width, height } = view;
      ctx.clearRect(0, 0, width, height);
      drawGrid(ctx, width, height, { cols: 6, rows: 4, color: 'rgba(var(--grid-rgb), 0.055)' });
      const box = { x: 54, y: 34, w: width - 92, h: height - 82 };
      const xFor = (t) => box.x + t * box.w;
      const yFor = (value) => box.y + (1 - value) * box.h;

      // axes
      ctx.save();
      ctx.strokeStyle = 'rgba(var(--grid-rgb), .25)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(box.x, box.y);
      ctx.lineTo(box.x, box.y + box.h);
      ctx.lineTo(box.x + box.w, box.y + box.h);
      ctx.stroke();
      ctx.fillStyle = 'rgba(var(--muted-rgb), .85)';
      ctx.font = '500 15px Vazirmatn, Tahoma, sans-serif';
      ctx.textAlign = 'right';
      ctx.direction = 'rtl';
      ctx.fillText('عملکرد', box.x + box.w, box.y - 12);
      ctx.fillText('پیچیدگی مدل', box.x + box.w, box.y + box.h + 28);
      ctx.textAlign = 'left';
      ctx.font = '500 13px Inter, system-ui, sans-serif';
      ctx.fillText('SAMPLE', box.x, box.y - 12);
      ctx.restore();

      // balanced zone
      ctx.save();
      ctx.fillStyle = 'rgba(var(--accent-rgb), .07)';
      ctx.fillRect(xFor(0.23), box.y, xFor(0.47) - xFor(0.23), box.h);
      ctx.strokeStyle = 'rgba(var(--accent-rgb), .22)';
      ctx.setLineDash([4, 6]);
      ctx.beginPath();
      ctx.moveTo(xFor(0.35), box.y);
      ctx.lineTo(xFor(0.35), box.y + box.h);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();

      // future curve
      ctx.save();
      ctx.beginPath();
      for (let i = 0; i <= 100; i += 1) {
        const t = i / 100;
        const x = xFor(t);
        const y = yFor(futureCurve(t));
        if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      }
      ctx.strokeStyle = 'rgba(var(--down-rgb), .9)';
      ctx.lineWidth = 2.4;
      ctx.setLineDash([7, 5]);
      ctx.lineJoin = 'round';
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();

      // past curve
      ctx.save();
      ctx.beginPath();
      for (let i = 0; i <= 100; i += 1) {
        const t = i / 100;
        const x = xFor(t);
        const y = yFor(pastCurve(t));
        if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      }
      ctx.strokeStyle = 'rgba(var(--accent-rgb), .94)';
      ctx.lineWidth = 2.8;
      ctx.lineJoin = 'round';
      ctx.shadowColor = 'rgba(var(--accent-rgb), .45)';
      ctx.shadowBlur = 10;
      ctx.stroke();
      ctx.restore();

      // current complexity marker
      const tNow = (complexity - 1) / 9;
      const xNow = xFor(tNow);
      const yPast = yFor(pastCurve(tNow));
      const yFuture = yFor(futureCurve(tNow));
      ctx.save();
      ctx.strokeStyle = 'rgba(var(--amber-rgb), .5)';
      ctx.setLineDash([4, 5]);
      ctx.beginPath();
      ctx.moveTo(xNow, box.y);
      ctx.lineTo(xNow, box.y + box.h);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = 'var(--accent)';
      ctx.beginPath(); ctx.arc(xNow, yPast, 5.2, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = 'var(--down)';
      ctx.beginPath(); ctx.arc(xNow, yFuture, 5.2, 0, Math.PI * 2); ctx.fill();
      ctx.restore();

      // legend
      ctx.save();
      ctx.font = '600 16px Vazirmatn, Tahoma, sans-serif';
      ctx.textAlign = 'right';
      ctx.direction = 'rtl';
      ctx.fillStyle = 'rgba(var(--accent-rgb), .95)';
      ctx.fillText('گذشته', box.x + box.w - 14, box.y + 24);
      ctx.fillStyle = 'var(--down-ink)';
      ctx.fillText('آینده (شبیه‌سازی)', box.x + box.w - 100, box.y + 24);
      ctx.restore();
    }

    function update() {
      complexity = Number(slider ? slider.value : 4);
      if (output) output.textContent = fa(complexity);
      if (slider) slider.style.setProperty('--pct', `${((complexity - 1) / 9) * 100}%`);
      if (beam) beam.style.transform = `rotate(${(3 - (complexity - 1) * 1.65).toFixed(2)}deg)`;
      if (verdict) {
        const warn = complexity >= 7;
        verdict.classList.toggle('is-warn', warn);
        if (complexity <= 3) {
          verdict.innerHTML = '<span>مدل ساده و قابل‌اعتمادتر؛ اما ممکن است بخشی از الگو را از دست بدهی.</span><strong>کم‌تر پیچیده</strong>';
        } else if (complexity <= 6) {
          verdict.innerHTML = '<span>تعادل نسبی؛ هنوز جای آزمون خارج از نمونه و کنترل ریسک هست.</span><strong>نقطه‌ی تعادل</strong>';
        } else {
          verdict.innerHTML = '<span>خطر بیش‌برازش: روی گذشته عالی، روی آینده شکننده.</span><strong>هشدار</strong>';
        }
      }
      draw();
    }

    on(slider, 'input', update);
    on(slider, 'change', update);
    on(window, 'themechange', () => { if (view) draw(); });

    return {
      start() { update(); },
      stop() {},
      destroy() { ro.disconnect(); releaseCanvas(canvas); }
    };
  });

  /* Scene 14 — future market network */
  registerScene('future', ({ root, on }) => {
    const canvas = $('#future-canvas', root);
    const hubs = [
      { name: 'NY', lat: 40.7, lon: -74.0 }, { name: 'LON', lat: 51.5, lon: -0.1 },
      { name: 'FRA', lat: 50.1, lon: 8.7 }, { name: 'THR', lat: 35.7, lon: 51.4 },
      { name: 'DXB', lat: 25.2, lon: 55.3 }, { name: 'BOM', lat: 19.1, lon: 72.9 },
      { name: 'HKG', lat: 22.3, lon: 114.2 }, { name: 'TYO', lat: 35.7, lon: 139.7 },
      { name: 'SYD', lat: -33.9, lon: 151.2 }, { name: 'SAO', lat: -23.5, lon: -46.6 },
      { name: 'JNB', lat: -26.2, lon: 28.0 }, { name: 'TOR', lat: 43.7, lon: -79.4 }
    ];
    const arcs = [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 7], [7, 8], [0, 9], [9, 10], [10, 4], [11, 0], [1, 3]];
    const points = Array.from({ length: 260 }, (_, index) => {
      const y = 1 - (index / 259) * 2;
      const radius = Math.sqrt(Math.max(0, 1 - y * y));
      const theta = index * Math.PI * (3 - Math.sqrt(5));
      return { x: Math.cos(theta) * radius, y, z: Math.sin(theta) * radius };
    });
    const stars = Array.from({ length: 80 }, (_, index) => {
      const random = mulberry32(7000 + index);
      return { x: random(), y: random(), r: 0.4 + random() * 1.3, phase: random() * Math.PI * 2 };
    });
    let view = null;
    let raf = 0;
    let running = false;
    let clock = 0;

    const resize = () => { view = fitCanvas(canvas); if (prefersReduced()) draw(0); };
    const ro = observeResize([canvas ? canvas.parentElement : null], resize);

    function project(lat, lon, rotation, radius, cx, cy, tilt) {
      const phi = (90 - lat) * Math.PI / 180;
      const theta = (lon * Math.PI / 180) + rotation;
      const px = radius * Math.sin(phi) * Math.cos(theta);
      const py = radius * Math.cos(phi);
      const pz = radius * Math.sin(phi) * Math.sin(theta);
      const cosT = Math.cos(tilt);
      const sinT = Math.sin(tilt);
      const y = py * cosT - pz * sinT;
      const z = py * sinT + pz * cosT;
      return { x: cx + px, y: cy + y, z: z / radius };
    }
    function projectVector(point, rotation, radius, cx, cy, tilt) {
      const cosR = Math.cos(rotation);
      const sinR = Math.sin(rotation);
      const px = (point.x * cosR - point.z * sinR) * radius;
      const pz = (point.x * sinR + point.z * cosR) * radius;
      const py = point.y * radius;
      const cosT = Math.cos(tilt);
      const sinT = Math.sin(tilt);
      const y = py * cosT - pz * sinT;
      const z = py * sinT + pz * cosT;
      return { x: cx + px, y: cy + y, z: z / radius };
    }

    function draw(time) {
      if (!view) return;
      const { ctx, width, height } = view;
      ctx.clearRect(0, 0, width, height);
      const cx = width * 0.5;
      const cy = height * 0.52;
      const radius = Math.min(width, height) * 0.35;
      const rotation = time * 0.09;
      const tilt = 0.28;

      // stars
      stars.forEach((star) => {
        ctx.save();
        ctx.globalAlpha = 0.25 + 0.35 * (0.5 + 0.5 * Math.sin(time * 0.9 + star.phase));
        ctx.fillStyle = 'rgba(var(--cyan-rgb), .9)';
        ctx.beginPath();
        ctx.arc(star.x * width, star.y * height, star.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      });

      // scene glow
      const glow = ctx.createRadialGradient(cx, cy, radius * 0.1, cx, cy, radius * 1.45);
      glow.addColorStop(0, 'rgba(var(--accent-2-rgb), .22)');
      glow.addColorStop(.55, 'rgba(var(--accent-rgb), .07)');
      glow.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, width, height);

      // orbital rings
      ctx.save();
      ctx.strokeStyle = 'rgba(var(--cyan-rgb), .13)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.ellipse(cx, cy, radius * 1.08, radius * 0.3, -0.22, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.ellipse(cx, cy, radius * 0.7, radius * 0.2, 0.68, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();

      // globe point cloud
      points.forEach((point) => {
        const p = projectVector(point, rotation, radius, cx, cy, tilt);
        if (p.z < -0.18) return;
        ctx.save();
        ctx.globalAlpha = 0.08 + Math.max(0, p.z) * 0.44;
        ctx.fillStyle = point.x > 0.4 ? 'rgba(var(--cyan-rgb), .95)' : 'rgba(var(--accent-2-rgb), .9)';
        ctx.beginPath();
        ctx.arc(p.x, p.y, 1.15 + Math.max(0, p.z) * 0.6, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      });

      // connection arcs
      arcs.forEach(([fromIndex, toIndex], arcIndex) => {
        const fromHub = hubs[fromIndex];
        const toHub = hubs[toIndex];
        const a = project(fromHub.lat, fromHub.lon, rotation, radius, cx, cy, tilt);
        const b = project(toHub.lat, toHub.lon, rotation, radius, cx, cy, tilt);
        if (a.z < -0.22 || b.z < -0.22) return;
        const midX = (a.x + b.x) / 2;
        const midY = (a.y + b.y) / 2;
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const len = Math.hypot(dx, dy) || 1;
        const sign = (arcIndex % 2 === 0) ? 1 : -1;
        const controlX = midX + (-dy / len) * radius * 0.2 * sign;
        const controlY = midY + (dx / len) * radius * 0.2 * sign;
        const depthAlpha = clamp((a.z + b.z + 0.55) / 1.25, 0.1, 1);
        const gradient = ctx.createLinearGradient(a.x, a.y, b.x, b.y);
        gradient.addColorStop(0, 'rgba(var(--cyan-rgb), .85)');
        gradient.addColorStop(.5, 'rgba(var(--accent-2-rgb), .7)');
        gradient.addColorStop(1, 'rgba(var(--accent-rgb), .85)');
        ctx.save();
        ctx.globalAlpha = depthAlpha * 0.7;
        ctx.strokeStyle = gradient;
        ctx.lineWidth = 1.5;
        ctx.shadowColor = 'rgba(var(--accent-2-rgb), .5)';
        ctx.shadowBlur = 10;
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.quadraticCurveTo(controlX, controlY, b.x, b.y);
        ctx.stroke();
        ctx.restore();

        const phase = (time * 0.24 + arcIndex * 0.17) % 1;
        const oneMinus = 1 - phase;
        const px = oneMinus * oneMinus * a.x + 2 * oneMinus * phase * controlX + phase * phase * b.x;
        const py = oneMinus * oneMinus * a.y + 2 * oneMinus * phase * controlY + phase * phase * b.y;
        ctx.save();
        ctx.globalAlpha = depthAlpha * (0.45 + 0.45 * Math.sin(phase * Math.PI));
        ctx.fillStyle = 'var(--cyan-ink)';
        ctx.shadowColor = 'var(--accent)';
        ctx.shadowBlur = 14;
        ctx.beginPath();
        ctx.arc(px, py, 2.7, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      });

      // hubs
      hubs.forEach((hub) => {
        const p = project(hub.lat, hub.lon, rotation, radius, cx, cy, tilt);
        if (p.z < -0.2) return;
        const alpha = clamp((p.z + 0.35) / 1.2, 0.18, 1);
        const pulse = 0.5 + 0.5 * Math.sin(time * 1.8 + hub.lon * 0.05);
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.fillStyle = 'rgba(var(--accent-rgb), .16)';
        ctx.beginPath(); ctx.arc(p.x, p.y, 12 + pulse * 6, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = 'var(--cyan-ink)';
        ctx.shadowColor = 'var(--accent)';
        ctx.shadowBlur = 16;
        ctx.beginPath(); ctx.arc(p.x, p.y, 3.8, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = 'rgba(var(--cyan-rgb), .5)';
        ctx.lineWidth = 1;
        ctx.beginPath(); ctx.arc(p.x, p.y, 9, 0, Math.PI * 2); ctx.stroke();
        if (p.z > 0.15) {
          ctx.fillStyle = `rgba(var(--ink-rgb), ${0.5 + alpha * 0.45})`;
          ctx.font = '600 13px Inter, system-ui, sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText(hub.name, p.x, p.y - 16);
        }
        ctx.restore();
      });

      ctx.save();
      ctx.fillStyle = 'rgba(var(--muted-rgb), .72)';
      ctx.font = '500 14px Inter, system-ui, sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText('GLOBAL MARKET NETWORK — CONCEPTUAL', 22, height - 16);
      ctx.restore();
    }

    function frame(timestamp) {
      if (!running) return;
      if (!mobileFrameAllowed(timestamp)) { raf = window.requestAnimationFrame(frame); return; }
      clock = timestamp / 1000;
      draw(clock);
      raf = window.requestAnimationFrame(frame);
    }

    on(window, 'themechange', () => { if (view) draw(clock); });

    return {
      start() {
        running = true;
        resize();
        if (prefersReduced()) { draw(0); return; }
        raf = window.requestAnimationFrame(frame);
      },
      stop() { running = false; window.cancelAnimationFrame(raf); raf = 0; },
      destroy() { running = false; window.cancelAnimationFrame(raf); raf = 0; ro.disconnect(); releaseCanvas(canvas); }
    };
  });

  /* ------------------------------------------------------------------------
     04b. New scenes: market analysis, AI trade, backtesting, risk & capital
     ------------------------------------------------------------------------ */

  /* Scene — market analysis: five data sources → machine-learning core → output */
  registerScene('market-analysis', ({ root, on }) => {
    const buttons = $$('[data-source]', root);
    const patternEl = $('#analysis-pattern', root);
    const gaugeFill = $('#analysis-gauge-fill', root);
    const bullEl = $('#analysis-bull', root);
    const bearEl = $('#analysis-bear', root);
    const recoEl = $('#analysis-reco', root);
    const recoValue = $('#analysis-reco-value', root);
    const uncertaintyEl = $('#analysis-uncertainty', root);
    const activeCountEl = $('#analysis-active-count', root);
    const SOURCES = {
      price: { signal: 0.6, weight: 1.0, pattern: 'روند کوتاه‌مدت صعودی' },
      volume: { signal: 0.38, weight: 0.8, pattern: 'تأیید حجمی متوسط' },
      chart: { signal: 0.56, weight: 0.9, pattern: 'فشردگی نزدیک مقاومت' },
      news: { signal: -0.46, weight: 0.85, pattern: 'فضای خبری محتاطانه' },
      behavior: { signal: -0.18, weight: 0.6, pattern: 'احساسات دوگانه‌ی بازار' }
    };
    const ALL_WEIGHT = Object.values(SOURCES).reduce((sum, item) => sum + item.weight, 0);
    const active = new Set(Object.keys(SOURCES));

    function syncButtons() {
      buttons.forEach((button) => {
        const onState = active.has(button.dataset.source);
        button.classList.toggle('is-on', onState);
        button.classList.toggle('is-off', !onState);
        button.setAttribute('aria-pressed', onState ? 'true' : 'false');
        const stateEl = button.querySelector('.source-toggle__state');
        if (stateEl) stateEl.textContent = onState ? 'روشن' : 'خاموش';
      });
    }

    function update() {
      const keys = Array.from(active);
      const totalWeight = keys.reduce((sum, key) => sum + SOURCES[key].weight, 0);
      const coverage = totalWeight / ALL_WEIGHT;
      const raw = totalWeight
        ? keys.reduce((sum, key) => sum + SOURCES[key].signal * SOURCES[key].weight, 0) / totalWeight
        : 0;
      const prob = clamp(50 + raw * 55 * (0.38 + 0.62 * coverage), 4, 96);
      const bull = Math.round(prob);
      const bear = 100 - bull;
      const uncertainty = coverage >= 0.82 ? 'کم' : coverage >= 0.5 ? 'متوسط' : 'زیاد';

      if (patternEl) {
        patternEl.textContent = keys.length
          ? `${SOURCES[keys[0]].pattern} • ${fa(keys.length)} از ${fa(5)} منبع فعال`
          : 'داده‌ای برای تشخیص الگو نیست؛ همه‌ی منابع خاموش‌اند.';
      }
      if (gaugeFill) gaugeFill.style.setProperty('--bull', String(prob / 100));
      if (bullEl) bullEl.textContent = `${fa(bull)}٪`;
      if (bearEl) bearEl.textContent = `${fa(bear)}٪`;
      if (activeCountEl) activeCountEl.textContent = `${fa(keys.length)} منبع فعال`;
      if (recoEl && recoValue) {
        let reco = 'hold';
        let label = 'نگه‌داشتن';
        if (!keys.length) {
          reco = 'hold';
          label = 'نگه‌داشتن (داده ناکافی)';
        } else if (prob >= 62) {
          reco = 'buy';
          label = 'خرید آزمایشی';
        } else if (prob <= 38) {
          reco = 'sell';
          label = 'فروش آزمایشی';
        }
        recoEl.dataset.reco = reco;
        recoValue.textContent = label;
      }
      if (uncertaintyEl) {
        uncertaintyEl.textContent = `عدم‌قطعیت: ${uncertainty}${keys.length < 5 ? ` • ${fa(5 - keys.length)} منبع خاموش` : ''}`;
      }
    }

    buttons.forEach((button) => {
      on(button, 'click', () => {
        const key = button.dataset.source;
        if (active.has(key)) active.delete(key); else active.add(key);
        syncButtons();
        update();
      });
    });
    syncButtons();
    update();

    return {
      init() {},
      start() { syncButtons(); update(); },
      stop() {},
      destroy() {}
    };
  });

  /* Scene — AI trade walkthrough on a fictional BTC chart */
  registerScene('ai-trade', ({ root, on }) => {
    const canvas = $('#ai-trade-canvas', root);
    const stepButtons = $$('[data-trade-step]', root);
    const nextBtn = $('#trade-next', root);
    const resetBtn = $('#trade-reset', root);
    const hitBtn = $('#trade-hit', root);
    const stopBtn = $('#trade-stop', root);
    const resultEl = $('#trade-result', root);
    const captionEl = $('#trade-caption', root);
    const candles = makeCandles({ count: 34, seed: 6106, start: 100, drift: 0.24, volatility: 1.35 });
    const lastClose = candles[candles.length - 1].close;
    const highest = Math.max(...candles.map((c) => c.high));
    const lowest = Math.min(...candles.map((c) => c.low));
    const range = Math.max(0.5, highest - lowest);
    const entryLow = lastClose - range * 0.035;
    const entryHigh = lastClose + range * 0.035;
    const takeProfit = lastClose + (highest - lastClose) * 0.72;
    const stopLoss = lastClose - (lastClose - lowest) * 0.62;
    const tpPct = ((takeProfit - lastClose) / lastClose) * 100;
    const slPct = ((lastClose - stopLoss) / lastClose) * 100;
    const captions = [
      'بررسی داده‌ها: قیمت، حجم، اطلاعات بازار و داده‌های قبلی',
      'تخمین روند: نشانه‌های صعودی با احتمال (نمونه)',
      'پیشنهاد: خرید آزمایشی در محدوده‌ی مشخص (نمونه)',
      'ورود، حد سود و حد ضرر روی نمودار فرضی',
      'تصمیم انسان: کدام سرنوشت را انتخاب می‌کنی؟'
    ];
    const reveal = createReveal();
    let view = null;
    let raf = 0;
    let running = false;
    let entered = false;
    let step = 0;
    let outcome = null;

    const resize = () => { view = fitCanvas(canvas); draw(0); };
    const ro = observeResize([canvas ? canvas.parentElement : null], resize);

    function trendLine() {
      const values = candles.map((c) => c.close);
      const n = values.length;
      const meanX = (n - 1) / 2;
      const meanY = values.reduce((sum, value) => sum + value, 0) / n;
      let num = 0;
      let den = 0;
      values.forEach((value, index) => {
        num += (index - meanX) * (value - meanY);
        den += (index - meanX) ** 2;
      });
      const slope = den ? num / den : 0;
      return { slope, intercept: meanY - slope * meanX };
    }

    function draw(time = 0) {
      if (!view) return;
      const { ctx, width, height } = view;
      ctx.clearRect(0, 0, width, height);
      drawGrid(ctx, width, height, { cols: 7, rows: 5, color: `rgba(${THEME.gridRgb}, 0.07)` });
      const box = { x: 50, y: 48, w: width - 100 - width * 0.1, h: height - 102 };
      const geom = candleGeometry(candles, box, 0.12, 1);
      drawCandleSeries(ctx, geom, { progress: reveal.value, line: false, alpha: 0.95 });

      ctx.save();
      ctx.font = '600 15px Inter, system-ui, sans-serif';
      ctx.fillStyle = THEME.muted;
      ctx.textAlign = 'left';
      ctx.fillText('FICTIONAL BTC — SAMPLE DATA', box.x, height - 16);
      ctx.restore();

      if (step >= 1) {
        const { slope, intercept } = trendLine();
        const x1 = geom.xFor(0);
        const x2 = geom.xFor(candles.length - 1);
        const y1 = geom.yFor(intercept);
        const y2 = geom.yFor(intercept + slope * (candles.length - 1));
        ctx.save();
        ctx.strokeStyle = tint(THEME.accent, 0.85);
        ctx.lineWidth = 2.6;
        ctx.setLineDash([8, 7]);
        ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
        ctx.setLineDash([]);
        ctx.fillStyle = THEME.accentInk;
        ctx.font = '600 16px Vazirmatn, Tahoma, sans-serif';
        ctx.direction = 'rtl';
        ctx.textAlign = 'right';
        ctx.fillText('روند تخمینی: صعودی (نمونه)', box.x + box.w - 8, box.y + 20);
        ctx.restore();
      }

      if (step >= 2) {
        ctx.save();
        roundRect(ctx, box.x + 10, box.y + 34, 190, 30, 10);
        ctx.fillStyle = tint(THEME.accent2, 0.16);
        ctx.fill();
        ctx.strokeStyle = tint(THEME.accent2, 0.55);
        ctx.lineWidth = 1.2;
        ctx.stroke();
        ctx.fillStyle = THEME.accent2Ink || THEME.ink;
        ctx.font = '600 15px Vazirmatn, Tahoma, sans-serif';
        ctx.direction = 'rtl';
        ctx.textAlign = 'center';
        ctx.fillText('پیشنهاد نمونه: خرید آزمایشی', box.x + 105, box.y + 54);
        ctx.restore();
      }

      if (step >= 3) {
        const yEntryHigh = geom.yFor(entryHigh);
        const yEntryLow = geom.yFor(entryLow);
        const yTp = geom.yFor(takeProfit);
        const ySl = geom.yFor(stopLoss);
        const rightX = box.x + box.w + width * 0.085;
        ctx.save();
        ctx.fillStyle = tint(THEME.accent2, 0.16);
        ctx.fillRect(box.x, yEntryHigh, rightX - box.x, Math.max(2, yEntryLow - yEntryHigh));
        ctx.strokeStyle = tint(THEME.accent2, 0.6);
        ctx.setLineDash([5, 5]);
        ctx.lineWidth = 1.2;
        ctx.beginPath(); ctx.moveTo(box.x, yEntryHigh); ctx.lineTo(rightX, yEntryHigh); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(box.x, yEntryLow); ctx.lineTo(rightX, yEntryLow); ctx.stroke();
        ctx.strokeStyle = tint(THEME.up, 0.9);
        ctx.lineWidth = 1.8;
        ctx.beginPath(); ctx.moveTo(box.x, yTp); ctx.lineTo(rightX, yTp); ctx.stroke();
        ctx.strokeStyle = tint(THEME.down, 0.9);
        ctx.beginPath(); ctx.moveTo(box.x, ySl); ctx.lineTo(rightX, ySl); ctx.stroke();
        ctx.setLineDash([]);
        ctx.font = '600 16px Vazirmatn, Tahoma, sans-serif';
        ctx.direction = 'rtl';
        ctx.textAlign = 'right';
        ctx.fillStyle = THEME.accent2Ink || THEME.ink;
        ctx.fillText('محدوده‌ی ورود', box.x + box.w - 8, yEntryHigh - 8);
        ctx.fillStyle = THEME.up;
        ctx.fillText('حد سود', box.x + box.w - 8, yTp - 8);
        ctx.fillStyle = THEME.down;
        ctx.fillText('حد ضرر', box.x + box.w - 8, ySl + 22);
        ctx.restore();
      }

      if (outcome) {
        const xStart = geom.xFor(candles.length - 1);
        const yStart = geom.yFor(lastClose);
        const xEnd = box.x + box.w + width * 0.08;
        const yEnd = geom.yFor(outcome === 'hit' ? takeProfit : stopLoss);
        const win = outcome === 'hit';
        const color = win ? THEME.up : THEME.down;
        ctx.save();
        const pulse = 0.5 + 0.5 * Math.sin(time * 3);
        ctx.strokeStyle = color;
        ctx.lineWidth = 3;
        ctx.setLineDash([7, 5]);
        ctx.beginPath();
        ctx.moveTo(xStart, yStart);
        ctx.quadraticCurveTo((xStart + xEnd) / 2, yEnd, xEnd, yEnd);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.arc(xEnd, yEnd, 5 + pulse * 2, 0, Math.PI * 2);
        ctx.fill();
        ctx.font = '700 17px Vazirmatn, Tahoma, sans-serif';
        ctx.direction = 'rtl';
        ctx.textAlign = 'right';
        ctx.fillStyle = win ? THEME.up : THEME.down;
        ctx.fillText(win ? 'سناریوی نمونه: رسیدن به حد سود' : 'سناریوی نمونه: فعال شدن حد ضرر', box.x + box.w - 8, box.y + box.h - 14);
        ctx.restore();
      }
    }

    function frame(timestamp) {
      if (!running) return;
      if (!mobileFrameAllowed(timestamp)) { raf = window.requestAnimationFrame(frame); return; }
      raf = 0;
      reveal.tick(timestamp);
      draw(timestamp / 1000);
      if (reveal.active) raf = window.requestAnimationFrame(frame);
    }

    function syncUi() {
      stepButtons.forEach((button) => {
        const active = Number(button.dataset.tradeStep) === step;
        button.classList.toggle('is-active', active);
        button.setAttribute('aria-selected', active ? 'true' : 'false');
      });
      if (nextBtn) nextBtn.disabled = step >= 4;
      if (captionEl) captionEl.textContent = `مرحله‌ی ${fa(step + 1)}: ${captions[step]}`;
      if (hitBtn) hitBtn.disabled = step !== 4;
      if (stopBtn) stopBtn.disabled = step !== 4;
      if (resultEl) {
        resultEl.classList.remove('is-win', 'is-loss');
        if (step !== 4 || !outcome) {
          resultEl.textContent = step === 4
            ? 'تصمیم با انسان است: یکی از دو دکمه را بزن تا نتیجه را ببینی.'
            : 'پنج مرحله را جلو ببر؛ در پایان یکی از دو حالت را انتخاب کن.';
        }
      }
    }

    function setStep(next) {
      step = clamp(Math.round(next), 0, 4);
      if (step !== 4) outcome = null;
      syncUi();
      draw(0);
    }

    function chooseOutcome(kind) {
      if (step !== 4) return;
      outcome = kind;
      syncUi();
      if (resultEl) {
        resultEl.classList.toggle('is-win', kind === 'hit');
        resultEl.classList.toggle('is-loss', kind === 'stop');
        resultEl.textContent = kind === 'hit'
          ? `قیمت به حد سود رسید؛ سود نمونه +${fa(tpPct.toFixed(1))}٪ (فرضی). پیش‌بینی همیشه درست نیست.`
          : `حد ضرر فعال شد؛ زیان نمونه −${fa(slPct.toFixed(1))}٪ (فرضی). پیش‌بینی همیشه درست نیست.`;
      }
      draw(0);
    }

    stepButtons.forEach((button) => on(button, 'click', () => setStep(Number(button.dataset.tradeStep))));
    if (nextBtn) on(nextBtn, 'click', () => setStep(step + 1));
    if (resetBtn) on(resetBtn, 'click', () => setStep(0));
    if (hitBtn) on(hitBtn, 'click', () => chooseOutcome('hit'));
    if (stopBtn) on(stopBtn, 'click', () => chooseOutcome('stop'));
    on(window, 'themechange', () => { if (view) draw(0); });

    syncUi();
    return {
      init() {},
      start() {
        running = true;
        if (!entered) {
          entered = true;
          if (prefersReduced()) reveal.finish(); else reveal.reset();
        }
        resize();
        if (reveal.active && !raf) raf = window.requestAnimationFrame(frame);
      },
      stop() { running = false; window.cancelAnimationFrame(raf); raf = 0; },
      destroy() { running = false; window.cancelAnimationFrame(raf); raf = 0; ro.disconnect(); releaseCanvas(canvas); }
    };
  });

  /* Scene — backtesting: runs a sample strategy on past candles, then branches to the future */
  registerScene('backtesting', ({ root, on }) => {
    const canvas = $('#bt-canvas', root);
    const runBtn = $('#bt-run', root);
    const slider = $('#bt-param', root);
    const paramVal = $('#bt-param-val', root);
    const profitEl = $('#bt-profit', root);
    const tradesEl = $('#bt-trades', root);
    const ddEl = $('#bt-dd', root);
    const verdictEl = $('#bt-verdict', root);
    let view = null;
    let raf = 0;
    let running = false;
    let entered = false;
    let animating = false;
    let progress = 1;
    let lastFrame = 0;
    let param = 5;
    let model = null;
    let candles = [];

    function buildModel(value) {
      const random = mulberry32(4242 + value * 97);
      const count = 64;
      const equity = [];
      let equityValue = 100;
      let peak = 100;
      let maxDD = 0;
      const peakParam = 5;
      const drift = 0.0034 - Math.abs(value - peakParam) * 0.00055;
      for (let i = 0; i < count; i += 1) {
        const vol = 0.011 + value * 0.0014 + (value >= 8 && i > count * 0.62 ? 0.012 : 0);
        const shock = (random() - 0.5) * 2 * vol;
        equityValue *= 1 + drift + shock;
        peak = Math.max(peak, equityValue);
        maxDD = Math.max(maxDD, (peak - equityValue) / peak);
        equity.push(equityValue);
      }
      const totalReturn = (equity[count - 1] / 100 - 1) * 100;
      const trades = 14 + value * 2;
      const winRate = clamp(0.6 - (value - 2) * 0.014, 0.32, 0.7);
      const winners = Math.round(trades * winRate);
      const losers = trades - winners;
      const ddPct = Math.max(2.1, maxDD * 100);
      const branches = [];
      for (let b = 0; b < 4; b += 1) {
        const r = mulberry32(900 + value * 13 + b * 31);
        const tilt = [-0.9, -0.28, 0.34, 0.92][b] + (r() - 0.5) * 0.22;
        let branchValue = equity[count - 1];
        const points = [];
        for (let i = 1; i <= 22; i += 1) {
          branchValue *= 1 + tilt * 0.0055 + (r() - 0.5) * 0.032;
          points.push(branchValue);
        }
        branches.push(points);
      }
      candles = makeCandles({ count: 30, seed: 7070 + value, start: 100, drift: 0.16 + drift * 20, volatility: 1.15 });
      return {
        equity, branches, totalReturn, winners, losers, trades, ddPct,
        verdict: totalReturn > 0.5 ? 'سودده در گذشته' : 'زیان‌ده در گذشته'
      };
    }

    const resize = () => { view = fitCanvas(canvas); draw(); };
    const ro = observeResize([canvas ? canvas.parentElement : null], resize);

    function updateCounters(p) {
      if (!model) return;
      const ease = p * p * (3 - 2 * p);
      const profit = model.totalReturn * ease;
      if (profitEl) {
        profitEl.textContent = `${profit >= 0 ? '+' : '−'}${fa(Math.abs(profit).toFixed(1))}٪`;
        profitEl.classList.toggle('is-up', model.totalReturn > 0);
        profitEl.classList.toggle('is-down', model.totalReturn <= 0);
      }
      if (tradesEl) tradesEl.textContent = `${fa(Math.round(model.winners * ease))} / ${fa(Math.round(model.losers * ease))}`;
      if (ddEl) ddEl.textContent = `${fa((model.ddPct * ease).toFixed(1))}٪`;
      if (verdictEl) {
        verdictEl.textContent = p >= 0.999 ? model.verdict : 'در حال اجرا…';
        verdictEl.classList.toggle('is-up', p >= 0.999 && model.totalReturn > 0);
        verdictEl.classList.toggle('is-down', p >= 0.999 && model.totalReturn <= 0);
      }
    }

    function draw() {
      if (!view || !model) return;
      const { ctx, width, height } = view;
      ctx.clearRect(0, 0, width, height);
      drawGrid(ctx, width, height, { cols: 7, rows: 5, color: `rgba(${THEME.gridRgb}, 0.06)` });
      const box = { x: 54, y: 46, w: width - 100, h: (height - 150) * 0.7 };
      const strip = { x: box.x, y: box.y + box.h + 26, w: box.w, h: Math.max(60, height - (box.y + box.h + 26) - 34) };
      const todayRatio = 0.58;
      const todayX = box.x + box.w * todayRatio;
      const allValues = model.equity.concat(...model.branches);
      let min = Math.min(...allValues);
      let max = Math.max(...allValues);
      const pad = Math.max(0.5, (max - min) * 0.12);
      min -= pad;
      max += pad;
      const yFor = (value) => box.y + ((max - value) / (max - min)) * box.h;
      const xPast = (index) => box.x + (index / (model.equity.length - 1)) * (todayX - box.x);
      const xFuture = (index) => todayX + (index / 22) * (box.x + box.w - todayX);

      // axes
      ctx.save();
      ctx.strokeStyle = tint(THEME.accent2, 0.28);
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(box.x, box.y);
      ctx.lineTo(box.x, box.y + box.h);
      ctx.lineTo(box.x + box.w, box.y + box.h);
      ctx.stroke();
      ctx.restore();

      // past candles strip (sample strategy runs on past candles)
      if (candles.length) {
        const candleBox = { x: strip.x, y: strip.y, w: (todayX - strip.x) * 0.92, h: strip.h };
        const cGeom = candleGeometry(candles, candleBox, 0.14);
        drawCandleSeries(ctx, cGeom, { progress, line: false, alpha: 0.5 });
        ctx.save();
        ctx.fillStyle = tint(THEME.muted, 0.8);
        ctx.font = '500 13px Vazirmatn, Tahoma, sans-serif';
        ctx.direction = 'rtl';
        ctx.textAlign = 'right';
        ctx.fillText('کندل‌های داده‌ی گذشته (نمونه)', strip.x + strip.w - 8, strip.y - 4);
        ctx.restore();
      }

      // equity area + curve (past)
      const shown = Math.max(2, Math.round(progress * (model.equity.length - 1)) + 1);
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(xPast(0), box.y + box.h);
      for (let i = 0; i < shown; i += 1) ctx.lineTo(xPast(i), yFor(model.equity[i]));
      ctx.lineTo(xPast(shown - 1), box.y + box.h);
      ctx.closePath();
      const area = ctx.createLinearGradient(0, box.y, 0, box.y + box.h);
      area.addColorStop(0, tint(THEME.accent, 0.26));
      area.addColorStop(1, tint(THEME.accent, 0));
      ctx.fillStyle = area;
      ctx.fill();
      ctx.restore();

      ctx.save();
      ctx.beginPath();
      ctx.moveTo(xPast(0), yFor(model.equity[0]));
      for (let i = 1; i < shown; i += 1) ctx.lineTo(xPast(i), yFor(model.equity[i]));
      const stroke = ctx.createLinearGradient(box.x, 0, todayX, 0);
      stroke.addColorStop(0, tint(THEME.accent, 0.9));
      stroke.addColorStop(0.55, tint(THEME.cyan, 0.95));
      stroke.addColorStop(1, tint(THEME.accent2, 0.95));
      ctx.strokeStyle = stroke;
      ctx.lineWidth = 2.8;
      ctx.lineJoin = 'round';
      ctx.lineCap = 'round';
      ctx.stroke();
      const lastShown = shown - 1;
      ctx.fillStyle = THEME.cyanInk;
      ctx.beginPath();
      ctx.arc(xPast(lastShown), yFor(model.equity[lastShown]), 4.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // today divider
      ctx.save();
      ctx.strokeStyle = tint(THEME.amber, 0.75);
      ctx.lineWidth = 1.6;
      ctx.setLineDash([6, 6]);
      ctx.beginPath();
      ctx.moveTo(todayX, box.y - 6);
      ctx.lineTo(todayX, box.y + box.h + 6);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = THEME.amberInk;
      ctx.font = '600 15px Vazirmatn, Tahoma, sans-serif';
      ctx.direction = 'rtl';
      ctx.textAlign = 'center';
      ctx.fillText('امروز', todayX, box.y - 14);
      ctx.restore();

      // future branches (uncertain paths)
      const futureAlpha = clamp((progress - 0.72) / 0.28, 0, 1);
      if (futureAlpha > 0) {
        const colors = [THEME.accent2, THEME.violet, THEME.cyan, THEME.muted];
        model.branches.forEach((points, b) => {
          ctx.save();
          ctx.globalAlpha = futureAlpha * (b === 3 ? 0.6 : 0.75);
          ctx.strokeStyle = colors[b % colors.length];
          ctx.lineWidth = 1.8;
          ctx.setLineDash([5, 5]);
          ctx.beginPath();
          ctx.moveTo(todayX, yFor(model.equity[model.equity.length - 1]));
          points.forEach((point, index) => ctx.lineTo(xFuture(index + 1), yFor(point)));
          ctx.stroke();
          ctx.restore();
        });
        ctx.save();
        ctx.globalAlpha = futureAlpha;
        ctx.fillStyle = THEME.down;
        ctx.font = '700 17px Vazirmatn, Tahoma, sans-serif';
        ctx.direction = 'rtl';
        ctx.textAlign = 'center';
        ctx.fillText('گذشته ≠ آینده', todayX + (box.x + box.w - todayX) / 2, box.y + 28);
        ctx.restore();
      }

      ctx.save();
      ctx.fillStyle = tint(THEME.muted, 0.75);
      ctx.font = '500 13px Inter, system-ui, sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText('SAMPLE BACKTEST — NOT REAL DATA', box.x, height - 12);
      ctx.restore();
    }

    function frame(timestamp) {
      if (!running) return;
      if (!mobileFrameAllowed(timestamp)) { raf = window.requestAnimationFrame(frame); return; }
      raf = 0;
      if (!lastFrame) lastFrame = timestamp;
      const dt = Math.min(50, timestamp - lastFrame);
      lastFrame = timestamp;
      if (animating) {
        progress = Math.min(1, progress + dt / 1900);
        if (progress >= 1) {
          animating = false;
          progress = 1;
        }
        updateCounters(progress);
      }
      draw();
      if (animating) raf = window.requestAnimationFrame(frame);
    }

    function run() {
      if (prefersReduced()) {
        progress = 1;
        animating = false;
        updateCounters(1);
        draw();
        return;
      }
      progress = 0;
      animating = true;
      lastFrame = 0;
      updateCounters(0);
      window.cancelAnimationFrame(raf);
      raf = window.requestAnimationFrame(frame);
    }

    function applyParam() {
      if (!slider) return;
      param = Number(slider.value);
      if (paramVal) paramVal.textContent = fa(param);
      slider.style.setProperty('--pct', `${((param - 2) / 8) * 100}%`);
      model = buildModel(param);
      if (!animating) {
        progress = 1;
        updateCounters(1);
      }
      draw();
    }

    on(runBtn, 'click', run);
    on(slider, 'input', applyParam);
    on(slider, 'change', applyParam);
    on(window, 'themechange', () => { if (view) draw(); });

    return {
      init() {},
      start() {
        running = true;
        applyParam();
        resize();
        if (!entered) {
          entered = true;
          run();
        }
      },
      stop() {
        running = false;
        animating = false;
        window.cancelAnimationFrame(raf);
        raf = 0;
      },
      destroy() {
        running = false;
        animating = false;
        window.cancelAnimationFrame(raf);
        raf = 0;
        ro.disconnect();
        releaseCanvas(canvas);
      }
    };
  });

  /* Scene — risk & capital educational calculator */
  registerScene('risk-capital', ({ root, on }) => {
    const capitalInput = $('#rc-capital', root);
    const riskInput = $('#rc-risk', root);
    const stopInput = $('#rc-stop', root);
    const capitalVal = $('#rc-capital-val', root);
    const riskVal = $('#rc-risk-val', root);
    const stopVal = $('#rc-stop-val', root);
    const sizeEl = $('#rc-size', root);
    const lossEl = $('#rc-loss', root);

    function setPct(input) {
      if (!input) return;
      const min = Number(input.min);
      const max = Number(input.max);
      const value = Number(input.value);
      input.style.setProperty('--pct', `${((value - min) / (max - min)) * 100}%`);
    }

    function update() {
      const capital = Number(capitalInput ? capitalInput.value : 10000);
      const risk = Number(riskInput ? riskInput.value : 1);
      const stop = Number(stopInput ? stopInput.value : 5);
      const riskAmount = (capital * risk) / 100;
      const positionSize = riskAmount / (stop / 100);
      if (capitalVal) capitalVal.textContent = fa(capital);
      if (riskVal) riskVal.textContent = `${fa(risk)}٪`;
      if (stopVal) stopVal.textContent = `${fa(stop)}٪`;
      if (sizeEl) sizeEl.textContent = fa(Math.round(positionSize));
      if (lossEl) lossEl.textContent = fa(Math.round(riskAmount));
      [capitalInput, riskInput, stopInput].forEach(setPct);
    }

    [capitalInput, riskInput, stopInput].forEach((input) => {
      on(input, 'input', update);
      on(input, 'change', update);
    });
    update();

    return {
      init() {},
      start() { update(); },
      stop() {},
      destroy() {}
    };
  });

  /* ------------------------------------------------------------------------
     05. Navigation, overlays, keyboard, presenter, boot
     ------------------------------------------------------------------------ */
  const dom = {
    ambientCanvas: $('#ambient-canvas'),
    progress: $('#progress'),
    counterCurrent: $('#counter-current'),
    counterTotal: $('#counter-total'),
    dockKicker: $('#dock-kicker'),
    dockTitle: $('#dock-title'),
    prevBtn: $('#prev-btn'),
    nextBtn: $('#next-btn'),
    overviewBtn: $('#overview-btn'),
    themeBtn: $('#theme-btn'),
    presenterBtn: $('#presenter-btn'),
    laserBtn: $('#laser-btn'),
    fullscreenBtn: $('#fullscreen-btn'),
    helpBtn: $('#help-btn'),
    laser: $('#laser'),
    stageZone: $('#stage-zone')
  };
  let currentIndex = -1;
  let overlayHost = null;
  let presenterPanel = null;
  let presenterOpen = false;
  let overviewOpen = false;
  let helpOpen = false;
  let paletteOpen = false;
  let paletteWelcome = false;
  let paletteSelection = 'emerald-blue';
  let laserOn = false;
  let jumpBuffer = '';
  let jumpTimer = 0;
  const TIMER_TOTAL = 25 * 60;
  let timerRemaining = TIMER_TOTAL;
  let timerRunning = false;
  let timerEndAt = 0;
  let timerInterval = 0;
  let lastTimerTickAt = 0;
  let slideElapsed = 0;
  let slideWarned = false;
  const STORAGE_KEY = 'ai-trading-presentation-slide';

  function faDigits(value) {
    return String(value).replace(/\d/g, (digit) => '۰۱۲۳۴۵۶۷۸۹'[Number(digit)]);
  }
  function formatClock(totalSeconds) {
    const safe = Math.max(0, Math.round(totalSeconds));
    const minutes = Math.floor(safe / 60);
    const seconds = safe % 60;
    return `${faDigits(String(minutes).padStart(2, '0'))}:${faDigits(String(seconds).padStart(2, '0'))}`;
  }
  function suggestedTotal() {
    return SLIDES.reduce((sum, slide) => sum + slide.time, 0);
  }
  function saveLastSlide(id) {
    try { localStorage.setItem(STORAGE_KEY, String(id)); } catch (_) { /* private mode */ }
  }
  function loadLastSlide() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      const value = Number(raw);
      return Number.isFinite(value) && value >= 1 && value <= TOTAL ? value - 1 : 0;
    } catch (_) { return 0; }
  }
  function initialIndex() {
    const match = window.location.hash.match(/^#\/slide-(\d+)$/);
    if (match) {
      const value = Number(match[1]);
      if (value >= 1 && value <= TOTAL) return value - 1;
    }
    return loadLastSlide();
  }

  function fitStage() {
    if (isMobileView()) {
      stage.style.setProperty('--stage-scale', '1');
      return;
    }
    const rect = dom.stageZone.getBoundingClientRect();
    const scale = Math.min(rect.width / 1920, rect.height / 1080);
    stage.style.setProperty('--stage-scale', String(clamp(scale, 0.15, 4)));
  }

  function renderSlides() {
    stage.innerHTML = SLIDES.map((slide) => {
      if (!slide.body) return '';
      let html = slide.body();
      html = html.replace(/^(<section\b[^>]*>)/, '$1<div class="slide__grain" aria-hidden="true"></div>');
      return html;
    }).join('');

    if (dom.progress) {
      dom.progress.innerHTML = SLIDES.map((slide) => `
        <button class="progress-seg" type="button" data-goto="${slide.id}" aria-label="رفتن به اسلاید ${fa(slide.id)}: ${slide.navTitle}" title="${slide.navTitle}"></button>`).join('');
    }
    if (dom.counterTotal) dom.counterTotal.textContent = fa(TOTAL);
  }

  function updateChrome() {
    if (currentIndex < 0) return;
    const slide = SLIDES[currentIndex];
    $$('.progress-seg', dom.progress).forEach((segment, index) => {
      segment.classList.toggle('is-active', index === currentIndex);
      segment.classList.toggle('is-done', index < currentIndex);
      if (index === currentIndex) segment.setAttribute('aria-current', 'step');
      else segment.removeAttribute('aria-current');
    });
    if (dom.counterCurrent) dom.counterCurrent.textContent = fa(currentIndex + 1);
    if (dom.dockKicker) dom.dockKicker.textContent = slide.kicker.split('/').pop().trim();
    if (dom.dockTitle) dom.dockTitle.textContent = slide.navTitle;
    if (dom.prevBtn) dom.prevBtn.disabled = currentIndex === 0;
    if (dom.nextBtn) dom.nextBtn.disabled = currentIndex === TOTAL - 1;
    document.title = slide.id === 1
      ? 'هوش مصنوعی در ترید | ارائه‌ی تعاملی'
      : `${slide.navTitle} | هوش مصنوعی در ترید`;
  }

  function goToSlide(index, options = {}) {
    const target = clamp(Math.round(Number(index)), 0, TOTAL - 1);
    if (!Number.isFinite(target)) return;
    const slide = SLIDES[target];
    if (!slide) return;
    if (target === currentIndex && !options.force) return;
    if (overviewOpen) closeOverview();
    if (helpOpen) closeHelp();

    const previousIndex = currentIndex;
    const direction = options.direction || (previousIndex < 0 ? 'none' : target > previousIndex ? 'next' : 'prev');
    const oldEl = previousIndex >= 0 ? stage.querySelector(`.slide[data-slug="${SLIDES[previousIndex].slug}"]`) : null;
    if (oldEl) oldEl.classList.remove('is-active');

    const newEl = stage.querySelector(`.slide[data-slug="${slide.slug}"]`);
    if (newEl) {
      const shift = isPinterestMobile() ? 24 : 70;
      newEl.style.setProperty('--enter-x', direction === 'next' ? `-${shift}px` : direction === 'prev' ? `${shift}px` : '0px');
      void newEl.offsetWidth;
      newEl.classList.add('is-active');
      if (isPinterestMobile()) {
        newEl.classList.add('is-entering');
        window.clearTimeout(goToSlide._enterTimer);
        goToSlide._enterTimer = window.setTimeout(() => newEl.classList.remove('is-entering'), 340);
      }
    }

    currentIndex = target;
    resetSlideTimer();
    mountScene(target);
    updateChrome();
    if (options.updateHash !== false) {
      try { window.history.replaceState(null, '', `#/slide-${slide.id}`); } catch (_) { /* file mode */ }
    }
    saveLastSlide(slide.id);
    refreshPresenter();
    setupMobileReveals();
    if (isMobileView()) {
      dom.stageZone.scrollTo({ top: 0, behavior: prefersReduced() ? 'auto' : 'smooth' });
    }
  }

  /* ---------- Mobile Pinterest reveal (IntersectionObserver, once per card) ---------- */
  const MOBILE_REVEAL_SELECTOR = '.panel, .usecase-card, .risk-point, .cover-float, .source-card, .slide-head, .trade-step, .bt-counter, .riskcap-result, .riskcap-chart, .source-toggle';
  let mobileRevealObserver = null;
  function ensureMobileRevealObserver() {
    if (mobileRevealObserver || typeof IntersectionObserver !== 'function') return mobileRevealObserver;
    mobileRevealObserver = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        const el = entry.target;
        el.style.setProperty('will-change', 'transform, opacity', 'important');
        el.classList.add('is-in');
        const clear = () => {
          el.style.removeProperty('will-change');
          el.removeEventListener('transitionend', clear);
        };
        el.addEventListener('transitionend', clear);
        window.setTimeout(clear, 680);
        if (mobileRevealObserver) mobileRevealObserver.unobserve(el);
      });
    }, { root: dom.stageZone, rootMargin: '0px 0px -5% 0px', threshold: 0.05 });
    return mobileRevealObserver;
  }
  function setupMobileReveals() {
    if (!isPinterestMobile() || currentIndex < 0) return;
    const slideEl = stage.querySelector(`.slide[data-slug="${SLIDES[currentIndex].slug}"]`);
    if (!slideEl) return;
    const observer = ensureMobileRevealObserver();
    let order = 0;
    $$(MOBILE_REVEAL_SELECTOR, slideEl).forEach((el) => {
      if (el.classList.contains('pin-reveal') || el.closest('.overlay')) return;
      el.classList.remove('will-reveal');
      el.classList.add('pin-reveal');
      el.style.setProperty('--pin-delay', `${(order % 8) * 60}ms`);
      order += 1;
      if (observer) {
        observer.observe(el);
      } else {
        window.requestAnimationFrame(() => el.classList.add('is-in'));
      }
    });
  }

  function goNext() {
    if (currentIndex < TOTAL - 1) goToSlide(currentIndex + 1, { direction: 'next' });
  }
  function goPrev() {
    if (currentIndex > 0) goToSlide(currentIndex - 1, { direction: 'prev' });
  }

  /* ---------- Overlays ---------- */
  function closeOverview() {
    if (!overviewOpen) return;
    overviewOpen = false;
    if (overlayHost) overlayHost.innerHTML = '';
    if (dom.overviewBtn) dom.overviewBtn.classList.remove('is-active');
  }
  function closeHelp() {
    if (!helpOpen) return;
    helpOpen = false;
    if (overlayHost) overlayHost.innerHTML = '';
    if (dom.helpBtn) dom.helpBtn.classList.remove('is-active');
  }
  function closeTransientOverlays() {
    if (overviewOpen) closeOverview();
    if (helpOpen) closeHelp();
    if (paletteOpen && !paletteWelcome) closePalette();
  }

  /* ---------- Palette picker ---------- */
  const PALETTE_PREVIEW_STYLES = {
    'emerald-blue': '--pv-bg:#05070d;--pv-surface:#0a1220;--pv-ink:#f2f7ff;--pv-muted:#8194ae;--pv-line:rgba(142,184,255,.28);--pv-accent:#00d68f;--pv-accent2:#398bff;--pv-up:#00d68f;--pv-down:#ff5c7a;--pv-glow:rgba(57,139,255,.28)',
    'midnight-pink': '--pv-bg:#0A1030;--pv-surface:#131B45;--pv-ink:#F5F7FF;--pv-muted:#9AA5D0;--pv-line:rgba(142,160,255,.35);--pv-accent:#FF4FA3;--pv-accent2:#6C8CFF;--pv-up:#2DE2A6;--pv-down:#FF7A59;--pv-glow:rgba(255,79,163,.32)'
  };
  function paletteCardMarkup(name, selected) {
    const info = THEME_LABELS[name];
    const heights = [38, 62, 50, 76, 58, 86, 68, 94];
    const candles = heights.map((h, index) => `<i class="${index % 3 === 2 ? 'down' : ''}" style="--h:${h}%"></i>`).join('');
    return `
      <button class="palette-card ${selected ? 'is-selected' : ''}" type="button" role="radio" aria-checked="${selected ? 'true' : 'false'}" data-theme-choice="${name}" style="${PALETTE_PREVIEW_STYLES[name]}">
        <span class="palette-preview" aria-hidden="true">
          <span class="palette-preview__bar"><span>AI × TRADING</span><span><i></i>پیش‌نمایش زنده</span></span>
          <span class="palette-preview__title">هوش مصنوعی <em>در ترید</em></span>
          <span class="palette-preview__board">
            <span class="palette-preview__candles">${candles}</span>
            <span class="palette-preview__dots"><b></b><b></b><b></b></span>
          </span>
          <span class="palette-preview__foot">
            <span class="palette-preview__btn">شروع ارائه</span>
            <span class="palette-preview__swatches"><i style="background:var(--pv-accent)"></i><i style="background:var(--pv-accent2)"></i><i style="background:var(--pv-up)"></i><i style="background:var(--pv-down)"></i></span>
          </span>
        </span>
        <span class="palette-card__name"><span>${info.title}</span></span>
        <span class="palette-card__sub">${info.sub}</span>
        <span class="palette-card__check"><span>${name === 'emerald-blue' ? 'پالت پیش‌فرض' : 'سرمه‌ای، صورتی و آبی روشن'}</span><b>انتخاب شد ✓</b></span>
      </button>`;
  }
  function syncPaletteSelection() {
    if (!overlayHost) return;
    $$('.palette-card', overlayHost).forEach((card) => {
      const selected = card.dataset.themeChoice === paletteSelection;
      card.classList.toggle('is-selected', selected);
      card.setAttribute('aria-checked', selected ? 'true' : 'false');
      if (selected) card.focus({ preventScroll: true });
    });
  }
  function openPalette(options = {}) {
    if (!overlayHost) return;
    if (overviewOpen) closeOverview();
    if (helpOpen) closeHelp();
    if (presenterOpen) closePresenter();
    paletteOpen = true;
    paletteWelcome = Boolean(options.welcome);
    paletteSelection = currentThemeName();
    if (dom.themeBtn) dom.themeBtn.classList.add('is-active');
    overlayHost.innerHTML = `
      <div class="overlay palette-overlay" role="dialog" aria-modal="true" aria-labelledby="palette-title">
        <div class="palette-shell">
          <div class="palette-head">
            <h2 id="palette-title">پالت رنگی را انتخاب کن</h2>
            <p>${paletteWelcome ? 'یک پالت را انتخاب کن؛ هر وقت خواستی با دکمه‌ی پالت یا کلید T عوضش کن.' : 'پالت جدید بی‌درنگ روی همه‌ی اسلایدها اعمال می‌شود؛ وضعیت دموها هم حفظ می‌شود.'}</p>
          </div>
          <div class="palette-grid" role="radiogroup" aria-labelledby="palette-title">
            ${paletteCardMarkup('emerald-blue', paletteSelection === 'emerald-blue')}
            ${paletteCardMarkup('midnight-pink', paletteSelection === 'midnight-pink')}
          </div>
          <p class="palette-hint">با کلیک یا لمس انتخاب کن؛ با کلیدهای ← → جابه‌جا شو و Enter را بزن${paletteWelcome ? '؛ Esc پالت پیش‌فرض را انتخاب می‌کند.' : '؛ Esc این پنجره را می‌بندد.'}</p>
          ${paletteWelcome ? '' : '<div class="palette-close-row"><button class="btn btn--ghost btn--small" type="button" data-overlay-close>بستن</button></div>'}
        </div>
      </div>`;
    const selected = $('.palette-card.is-selected', overlayHost);
    if (selected) selected.focus({ preventScroll: true });
  }
  function closePalette() {
    if (!paletteOpen) return;
    paletteOpen = false;
    paletteWelcome = false;
    if (overlayHost && !overviewOpen && !helpOpen) overlayHost.innerHTML = '';
    if (dom.themeBtn) dom.themeBtn.classList.remove('is-active');
  }
  function choosePalette(name) {
    const next = name === 'midnight-pink' ? 'midnight-pink' : 'emerald-blue';
    saveThemeName(next);
    paletteSelection = next;
    setTheme(next);
    closePalette();
    showToast(next === 'midnight-pink' ? 'پالت Midnight × Pink فعال شد.' : 'پالت Emerald × Blue فعال شد.');
  }
  function movePaletteSelection() {
    paletteSelection = paletteSelection === 'emerald-blue' ? 'midnight-pink' : 'emerald-blue';
    syncPaletteSelection();
  }

  function openOverview() {
    if (!overlayHost) return;
    closeHelp();
    if (presenterOpen) closePresenter();
    overviewOpen = true;
    if (dom.overviewBtn) dom.overviewBtn.classList.add('is-active');
    const cards = SLIDES.map((slide, index) => `
      <button class="overview-card ${index === currentIndex ? 'is-active' : ''}" type="button" data-goto="${slide.id}" style="--accent:${slide.accent}">
        <span class="overview-card__bar" aria-hidden="true"></span>
        <span class="overview-card__num" dir="ltr">${faDigits(String(slide.id).padStart(2, '0'))} / ${fa(TOTAL)}</span>
        <span class="overview-card__kicker">${slide.kicker.split('/').pop().trim()}</span>
        <span class="overview-card__title">${slide.navTitle}</span>
        <span class="overview-card__art" aria-hidden="true" style="background-image:url('${themedImage(slide.image)}');background-size:cover;background-position:center"></span>
      </button>`).join('');
    overlayHost.innerHTML = `
      <div class="overlay overview-overlay" role="dialog" aria-modal="true" aria-labelledby="overview-title">
        <div class="overlay-head">
          <div><h2 id="overview-title">نمای کلی اسلایدها</h2><p>روی هر کارت کلیک کن تا همان اسلاید باز شود.</p></div>
          <button class="overlay-close" type="button" data-overlay-close aria-label="بستن نمای کلی">×</button>
        </div>
        <div class="overview-grid">${cards}</div>
      </div>`;
    const closeBtn = $('[data-overlay-close]', overlayHost);
    if (closeBtn) closeBtn.focus({ preventScroll: true });
  }

  function openHelp() {
    if (!overlayHost) return;
    if (overviewOpen) closeOverview();
    if (presenterOpen) closePresenter();
    helpOpen = true;
    if (dom.helpBtn) dom.helpBtn.classList.add('is-active');
    const shortcuts = [
      ['←', 'بعدی (راست‌به‌چپ)'],
      ['→', 'قبلی (راست‌به‌چپ)'],
      ['Space', 'بعدی'],
      ['Shift + Space', 'قبلی'],
      ['Home / End', 'اول / آخر'],
      ['F', 'تمام‌صفحه'],
      ['N', 'حالت ارائه‌دهنده'],
      ['O یا G', 'نمای کلی'],
      ['L', 'لیزر پوینتر'],
      ['T', 'انتخاب پالت رنگی'],
      ['?', 'راهنمای کلیدها'],
      ['Esc', 'بستن لایه‌ها / لیزر'],
      ['0–9 + Enter', 'پرش به اسلاید']
    ];
    const rows = shortcuts.map(([keys, label]) => {
      const parts = String(keys).split(' + ');
      return `<div class="help-row"><span>${label}</span><span class="help-keys">${parts.map((key) => `<kbd dir="ltr">${key}</kbd>`).join('<span>+</span>')}</span></div>`;
    }).join('');
    const motionLabel = prefersReduced() ? 'روشن‌کردن انیمیشن‌ها' : 'خاموش‌کردن انیمیشن‌ها';
    overlayHost.innerHTML = `
      <div class="overlay help-overlay" role="dialog" aria-modal="true" aria-labelledby="help-title">
        <div class="overlay-head">
          <div><h2 id="help-title">راهنمای کلیدها</h2><p>ارائه با ماوس، لمس و کیبورد قابل کنترل است.</p></div>
          <button class="overlay-close" type="button" data-overlay-close aria-label="بستن راهنما">×</button>
        </div>
        <div class="help-grid"><div class="help-row"><span>انیمیشن‌ها</span><span class="help-keys"><button class="demo-btn" id="motion-toggle" type="button">${motionLabel}</button></span></div>${rows}</div>
        <p class="help-note">در حالت راست‌به‌چپ، کلید چپ اسلاید بعدی و کلید راست اسلاید قبلی است. عدد را بزن و با Enter برو؛ مثلاً ۷ و Enter. روی موبایل هم می‌توانی افقی بکشی. نشانی هر اسلاید در URL است: <span class="mono" dir="ltr">#/slide-7</span></p>
        <p class="help-note">اگر آیفون در حالت «کاهش حرکت» باشد، انیمیشن‌ها ساده و ایستا می‌شوند؛ با دکمه‌ی بالا می‌توانی همین‌جا روشنشان کنی.</p>
        <p class="help-note">برای عوض‌کردن پالت رنگی، دکمه‌ی پالت در نوار بالا یا کلید <kbd dir="ltr">T</kbd> را بزن؛ انتخاب در همین مرورگر ذخیره می‌شود.</p>
      </div>`;
    const closeBtn = $('[data-overlay-close]', overlayHost);
    const motionToggle = $('#motion-toggle', overlayHost);
    if (motionToggle) {
      motionToggle.addEventListener('click', () => {
        motionOverride = prefersReduced() ? 'on' : 'off';
        try { localStorage.setItem(MOTION_KEY, motionOverride); } catch (_) { /* private mode */ }
        applyMotionClass();
        if (currentIndex >= 0) mountScene(currentIndex);
        window.dispatchEvent(new Event('motionchange'));
        motionToggle.textContent = prefersReduced() ? 'روشن‌کردن انیمیشن‌ها' : 'خاموش‌کردن انیمیشن‌ها';
        showToast(prefersReduced() ? 'انیمیشن‌ها خاموش شد.' : 'انیمیشن‌ها روشن شد؛ یک اسلاید عقب و جلو بزن.');
      });
    }
    if (closeBtn) closeBtn.focus({ preventScroll: true });
  }

  /* ---------- Presenter mode ---------- */
  function updateSlideTimerUI() {
    if (currentIndex < 0) return;
    const card = $('#presenter-slide-timer');
    const elapsedEl = $('#presenter-slide-elapsed');
    const fill = $('#presenter-slide-fill');
    const status = $('#presenter-slide-status');
    if (!card) return;
    const slide = SLIDES[currentIndex];
    if (!slide) return;
    const suggested = Math.max(1, slide.time);
    const over = slideElapsed > suggested;
    if (elapsedEl) elapsedEl.textContent = formatClock(slideElapsed);
    if (fill) fill.style.setProperty('--p', String(clamp(slideElapsed / suggested, 0, 1)));
    card.classList.toggle('is-over', over);
    if (status) {
      if (over) status.textContent = 'از زمان پیشنهادی گذشته';
      else if (presenterOpen && timerRunning) status.textContent = 'در حال شمارش';
      else status.textContent = 'متوقف';
    }
    if (over && presenterOpen && !slideWarned) {
      slideWarned = true;
      showToast('زمان پیشنهادی این اسلاید تمام شد.', 2800);
    }
  }
  function resetSlideTimer() {
    slideElapsed = 0;
    slideWarned = false;
    lastTimerTickAt = timerRunning ? Date.now() : 0;
    updateSlideTimerUI();
  }
  function updateTimerUI() {
    const clock = $('#presenter-clock');
    const fill = $('#presenter-progress-fill');
    if (clock) {
      clock.textContent = formatClock(timerRemaining);
      clock.classList.toggle('is-over', timerRemaining <= 0);
    }
    if (fill) fill.style.setProperty('--p', String(clamp((TIMER_TOTAL - timerRemaining) / TIMER_TOTAL, 0, 1)));
    updateSlideTimerUI();
  }
  function tickTimer() {
    if (!timerRunning) return;
    const now = Date.now();
    const delta = Math.max(0, (now - lastTimerTickAt) / 1000);
    lastTimerTickAt = now;
    timerRemaining = Math.max(0, (timerEndAt - now) / 1000);
    if (presenterOpen) slideElapsed += delta;
    if (timerRemaining <= 0) {
      timerRunning = false;
      timerRemaining = 0;
      window.clearInterval(timerInterval);
      timerInterval = 0;
      const toggleBtn = $('#timer-toggle');
      if (toggleBtn) toggleBtn.textContent = 'شروع';
    }
    updateTimerUI();
  }
  function startTimer() {
    if (timerRunning) return;
    if (timerRemaining <= 0) timerRemaining = TIMER_TOTAL;
    timerRunning = true;
    lastTimerTickAt = Date.now();
    timerEndAt = Date.now() + timerRemaining * 1000;
    window.clearInterval(timerInterval);
    timerInterval = window.setInterval(tickTimer, 250);
    const toggleBtn = $('#timer-toggle');
    if (toggleBtn) toggleBtn.textContent = 'توقف';
    updateTimerUI();
  }
  function pauseTimer() {
    if (!timerRunning) return;
    tickTimer();
    timerRemaining = Math.max(0, (timerEndAt - Date.now()) / 1000);
    timerRunning = false;
    window.clearInterval(timerInterval);
    timerInterval = 0;
    const toggleBtn = $('#timer-toggle');
    if (toggleBtn) toggleBtn.textContent = 'شروع';
    updateTimerUI();
  }
  function resetTimer() {
    timerRunning = false;
    timerRemaining = TIMER_TOTAL;
    lastTimerTickAt = 0;
    slideElapsed = 0;
    slideWarned = false;
    window.clearInterval(timerInterval);
    timerInterval = 0;
    const toggleBtn = $('#timer-toggle');
    if (toggleBtn) toggleBtn.textContent = 'شروع';
    updateTimerUI();
  }

  function refreshPresenter() {
    if (!presenterPanel) return;
    if (currentIndex < 0) return;
    const slide = SLIDES[currentIndex];
    const notes = $('#presenter-notes');
    const suggested = $('#presenter-suggested');
    const nextTitle = $('#presenter-next-title');
    const nextThumb = $('#presenter-next-thumb');
    const nextBtn = $('#presenter-next');
    if (notes) notes.textContent = slide.notes;
    if (suggested) suggested.textContent = formatClock(slide.time);
    const nextSlide = SLIDES[currentIndex + 1];
    if (nextBtn) nextBtn.disabled = !nextSlide;
    if (nextSlide) {
      if (nextTitle) nextTitle.textContent = nextSlide.navTitle;
      if (nextThumb) nextThumb.style.backgroundImage = `url("${themedImage(nextSlide.image)}")`;
      if (nextBtn) nextBtn.setAttribute('aria-label', `رفتن به اسلاید بعدی: ${nextSlide.navTitle}`);
    } else {
      if (nextTitle) nextTitle.textContent = 'پایان ارائه';
      if (nextThumb) nextThumb.style.backgroundImage = '';
      if (nextBtn) nextBtn.setAttribute('aria-label', 'پایان ارائه');
    }
    updateTimerUI();
  }

  function openPresenter() {
    if (!presenterPanel) return;
    if (overviewOpen) closeOverview();
    if (helpOpen) closeHelp();
    presenterOpen = true;
    presenterPanel.classList.add('is-open');
    presenterPanel.setAttribute('aria-hidden', 'false');
    presenterPanel.inert = false;
    document.body.classList.add('is-presenter');
    if (dom.presenterBtn) dom.presenterBtn.classList.add('is-active');
    refreshPresenter();
    startTimer();
  }
  function closePresenter() {
    if (!presenterPanel) return;
    presenterOpen = false;
    presenterPanel.classList.remove('is-open');
    presenterPanel.setAttribute('aria-hidden', 'true');
    presenterPanel.inert = true;
    document.body.classList.remove('is-presenter');
    if (dom.presenterBtn) dom.presenterBtn.classList.remove('is-active');
    pauseTimer();
  }
  function togglePresenter(force) {
    const next = typeof force === 'boolean' ? force : !presenterOpen;
    if (next) openPresenter(); else closePresenter();
  }

  function initOverlays() {
    overlayRoot.innerHTML = `
      <div id="overlay-host"></div>
      <aside class="presenter-panel" id="presenter-panel" aria-label="حالت ارائه‌دهنده" aria-hidden="true">
        <div class="presenter-top">
          <div><h2>حالت ارائه‌دهنده</h2><p>یادداشت، تایمر کلی و زمان‌سنج هر اسلاید • مجموع پیشنهادی ${formatClock(suggestedTotal())}</p></div>
          <button class="overlay-close" id="presenter-close" type="button" aria-label="بستن حالت ارائه‌دهنده">×</button>
        </div>
        <div class="presenter-timer">
          <div class="presenter-timer__clock" id="presenter-clock" dir="ltr">${formatClock(TIMER_TOTAL)}</div>
          <div class="presenter-timer__meta">
            <span>تایمر کلی ارائه</span>
            <strong dir="ltr">از ${formatClock(TIMER_TOTAL)}</strong>
            <div class="timer-actions">
              <button class="timer-btn" id="timer-toggle" type="button">شروع</button>
              <button class="timer-btn" id="timer-reset" type="button">بازنشانی</button>
            </div>
          </div>
        </div>
        <div class="presenter-progress" aria-hidden="true"><i id="presenter-progress-fill"></i></div>
        <div class="presenter-slide-timer" id="presenter-slide-timer" role="group" aria-label="زمان‌سنج این اسلاید">
          <div class="presenter-slide-timer__row">
            <div class="presenter-slide-timer__copy">
              <span class="presenter-slide-timer__label">زمان این اسلاید</span>
              <span class="presenter-slide-timer__status" id="presenter-slide-status" aria-live="polite">در حال شمارش</span>
            </div>
            <div class="presenter-slide-timer__values">
              <strong id="presenter-slide-elapsed" dir="ltr">۰۰:۰۰</strong>
              <span>از <span id="presenter-suggested" dir="ltr">—</span></span>
            </div>
          </div>
          <div class="presenter-slide-timer__bar" aria-hidden="true"><i id="presenter-slide-fill"></i></div>
        </div>
        <div class="presenter-note"><h3>یادداشت سخنران</h3><p id="presenter-notes"></p></div>
        <button class="presenter-next" id="presenter-next" type="button">
          <span class="presenter-next__thumb" id="presenter-next-thumb" aria-hidden="true"></span>
          <span class="presenter-next__copy"><span>اسلاید بعدی</span><strong id="presenter-next-title">—</strong></span>
        </button>
      </aside>`;
    overlayHost = $('#overlay-host');
    presenterPanel = $('#presenter-panel');
    presenterPanel.inert = true;
    const closeBtn = $('#presenter-close');
    const nextBtn = $('#presenter-next');
    const timerToggle = $('#timer-toggle');
    const timerReset = $('#timer-reset');
    if (closeBtn) closeBtn.addEventListener('click', closePresenter);
    if (nextBtn) nextBtn.addEventListener('click', () => { if (currentIndex < TOTAL - 1) goToSlide(currentIndex + 1, { direction: 'next' }); });
    if (timerToggle) timerToggle.addEventListener('click', () => { if (timerRunning) pauseTimer(); else startTimer(); });
    if (timerReset) timerReset.addEventListener('click', resetTimer);
  }

  /* ---------- Laser pointer ---------- */
  function toggleLaser(force) {
    laserOn = typeof force === 'boolean' ? force : !laserOn;
    document.body.classList.toggle('is-laser', laserOn);
    if (dom.laserBtn) {
      dom.laserBtn.classList.toggle('is-active', laserOn);
      dom.laserBtn.setAttribute('aria-pressed', laserOn ? 'true' : 'false');
    }
    if (dom.laser) dom.laser.style.opacity = laserOn ? '' : '0';
  }

  /* ---------- Fullscreen ---------- */
  function updateFullscreenButton() {
    if (!dom.fullscreenBtn) return;
    const active = Boolean(document.fullscreenElement);
    dom.fullscreenBtn.classList.toggle('is-active', active);
    dom.fullscreenBtn.setAttribute('aria-pressed', active ? 'true' : 'false');
    dom.fullscreenBtn.setAttribute('aria-label', active ? 'خروج از تمام‌صفحه (F)' : 'تمام‌صفحه (F)');
  }
  async function toggleFullscreen() {
    try {
      if (!document.fullscreenElement) {
        if (document.documentElement.requestFullscreen) {
          await document.documentElement.requestFullscreen();
        } else {
          showToast('تمام‌صفحه در این مرورگر پشتیبانی نمی‌شود.');
        }
      } else if (document.exitFullscreen) {
        await document.exitFullscreen();
      }
    } catch (_) {
      showToast('تمام‌صفحه در این حالت در دسترس نیست.');
    }
  }

  /* ---------- Jump-to-slide buffer ---------- */
  function clearJumpBuffer() {
    jumpBuffer = '';
    window.clearTimeout(jumpTimer);
    jumpTimer = 0;
  }
  function pushJumpDigit(digit) {
    jumpBuffer = (jumpBuffer + digit).slice(-2);
    window.clearTimeout(jumpTimer);
    jumpTimer = window.setTimeout(clearJumpBuffer, 1800);
    showToast(`اسلاید ${faDigits(jumpBuffer)} • Enter برای رفتن`);
  }

  /* ---------- Ambient particles (reacts to mouse/touch) ---------- */
  function initAmbient() {
    const canvas = dom.ambientCanvas;
    if (!canvas || isMobileView() || isPinterestMobile()) return;
    const random = mulberry32(1212);
    const particles = Array.from({ length: 58 }, () => ({
      x: random(), y: random(), vx: (random() - 0.5) * 0.0009, vy: (random() - 0.5) * 0.0009,
      r: 0.8 + random() * 2.1, phase: random() * Math.PI * 2,
      color: random() > 0.55 ? 'rgba(var(--cyan-rgb), .7)' : 'rgba(var(--accent-rgb), .65)'
    }));
    let view = null;
    let raf = 0;
    let running = false;
    let lastTime = 0;
    let pointer = { x: -999, y: -999 };
    let pendingPointer = null;
    let pointerFrame = 0;
    let idle = true;

    function resize() {
      view = fitCanvas(canvas);
      if (view && prefersReduced()) draw(0);
    }
    const ro = observeResize([canvas.parentElement], resize);

    function draw(timestamp) {
      if (!view) return;
      const { ctx, width, height } = view;
      ctx.clearRect(0, 0, width, height);
      const dt = lastTime ? Math.min(42, timestamp - lastTime) : 16;
      particles.forEach((particle) => {
        const px = particle.x * width;
        const py = particle.y * height;
        const dx = px - pointer.x;
        const dy = py - pointer.y;
        const dist2 = dx * dx + dy * dy;
        if (!idle && dist2 < 22000 && dist2 > 1) {
          const force = (1 - dist2 / 22000) * 0.0007;
          particle.vx += (dx / Math.sqrt(dist2)) * force * dt;
          particle.vy += (dy / Math.sqrt(dist2)) * force * dt;
        }
        particle.vx *= 0.992;
        particle.vy *= 0.992;
        particle.x += particle.vx * dt;
        particle.y += particle.vy * dt;
        if (particle.x < 0) particle.x = 1; if (particle.x > 1) particle.x = 0;
        if (particle.y < 0) particle.y = 1; if (particle.y > 1) particle.y = 0;
        ctx.save();
        ctx.globalAlpha = 0.26 + 0.34 * (0.5 + 0.5 * Math.sin(timestamp / 1200 + particle.phase));
        ctx.fillStyle = particle.color;
        ctx.beginPath();
        ctx.arc(particle.x * width, particle.y * height, particle.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      });
      lastTime = timestamp;
      if (running && !prefersReduced()) raf = window.requestAnimationFrame(draw);
    }

    function start() {
      if (running) return;
      running = true;
      lastTime = 0;
      if (prefersReduced()) { draw(0); return; }
      raf = window.requestAnimationFrame(draw);
    }
    function stop() {
      running = false;
      window.cancelAnimationFrame(raf);
    }
    function flushPointer() {
      pointerFrame = 0;
      if (!pendingPointer) return;
      const event = pendingPointer;
      pendingPointer = null;
      pointer = { x: event.clientX, y: event.clientY };
      idle = false;
      if (!prefersReduced() && Number.isFinite(event.clientX) && Number.isFinite(event.clientY)) {
        const nx = clamp(event.clientX / Math.max(1, window.innerWidth) - 0.5, -0.5, 0.5);
        const ny = clamp(event.clientY / Math.max(1, window.innerHeight) - 0.5, -0.5, 0.5);
        stage.style.setProperty('--art-x', `${(-nx * 14).toFixed(1)}px`);
        stage.style.setProperty('--art-y', `${(-ny * 10).toFixed(1)}px`);
      }
      if (laserOn && dom.laser) {
        dom.laser.style.transform = `translate3d(${event.clientX}px, ${event.clientY}px, 0)`;
      }
    }
    function onPointer(event) {
      pendingPointer = { clientX: event.clientX, clientY: event.clientY };
      if (!pointerFrame) pointerFrame = window.requestAnimationFrame(flushPointer);
    }

    window.addEventListener('pointermove', onPointer, { passive: true });
    window.addEventListener('pointerdown', onPointer, { passive: true });
    window.addEventListener('touchmove', (event) => {
      const touch = event.touches && event.touches[0];
      if (touch) onPointer({ clientX: touch.clientX, clientY: touch.clientY });
    }, { passive: true });
    window.addEventListener('pointerleave', () => {
      pendingPointer = null;
      if (pointerFrame) {
        window.cancelAnimationFrame(pointerFrame);
        pointerFrame = 0;
      }
      pointer = { x: -999, y: -999 };
      idle = true;
    }, { passive: true });
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) stop(); else start();
    });
    window.addEventListener('motionchange', () => { stop(); start(); });
    window.addEventListener('themechange', () => { if (!running) draw(0); });

    resize();
    window.addEventListener('resize', resize);
    start();
  }

  /* ---------- Keyboard + touch navigation ---------- */
  function isEditableTarget(target) {
    if (!target) return false;
    const tag = target.tagName;
    return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || target.isContentEditable;
  }
  function isActionTarget(target) {
    if (!target) return false;
    const tag = target.tagName;
    return tag === 'BUTTON' || tag === 'A' || target.getAttribute('role') === 'link';
  }

  function handleKeydown(event) {
    const target = event.target;
    const editable = isEditableTarget(target);
    if (paletteOpen) {
      if (event.key === 'Escape') {
        event.preventDefault();
        if (paletteWelcome) choosePalette('emerald-blue'); else closePalette();
        return;
      }
      if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
        event.preventDefault();
        movePaletteSelection();
        return;
      }
      if (event.key === 'Enter') {
        event.preventDefault();
        choosePalette(paletteSelection);
        return;
      }
      if (event.key.toLowerCase() === 't') { event.preventDefault(); closePalette(); return; }
      return;
    }
    if (event.key === 'Escape') {
      if (helpOpen) { closeHelp(); event.preventDefault(); return; }
      if (overviewOpen) { closeOverview(); event.preventDefault(); return; }
      if (presenterOpen) { closePresenter(); event.preventDefault(); return; }
      if (laserOn) { toggleLaser(false); event.preventDefault(); return; }
      clearJumpBuffer();
      return;
    }
    if (editable) return;
    if (overviewOpen || helpOpen) return;

    const actionTarget = isActionTarget(target);
    if (jumpBuffer && event.key === 'Enter') {
      event.preventDefault();
      const number = Number(jumpBuffer);
      clearJumpBuffer();
      if (number >= 1 && number <= TOTAL) goToSlide(number - 1, { direction: 'none' });
      return;
    }
    if (actionTarget && (event.key === ' ' || event.key === 'Enter')) return;

    if (event.key === 'ArrowLeft') { event.preventDefault(); goNext(); return; }
    if (event.key === 'ArrowRight') { event.preventDefault(); goPrev(); return; }
    if (event.key === ' ') { event.preventDefault(); if (event.shiftKey) goPrev(); else goNext(); return; }
    if (event.key === 'Home') { event.preventDefault(); goToSlide(0, { direction: 'prev' }); return; }
    if (event.key === 'End') { event.preventDefault(); goToSlide(TOTAL - 1, { direction: 'next' }); return; }
    const key = event.key.toLowerCase();
    if (key === 'f') { event.preventDefault(); toggleFullscreen(); return; }
    if (key === 'n') { event.preventDefault(); togglePresenter(); return; }
    if (key === 'o' || key === 'g') { event.preventDefault(); if (overviewOpen) closeOverview(); else openOverview(); return; }
    if (key === 'l') { event.preventDefault(); toggleLaser(); return; }
    if (key === 't') { event.preventDefault(); openPalette(); return; }
    if (event.key === '?' || (event.code === 'Slash' && event.shiftKey)) { event.preventDefault(); if (helpOpen) closeHelp(); else openHelp(); return; }
    if (/^[0-9]$/.test(event.key)) { event.preventDefault(); pushJumpDigit(event.key); }
  }

  function initNavigation() {
    if (dom.prevBtn) dom.prevBtn.addEventListener('click', goPrev);
    if (dom.nextBtn) dom.nextBtn.addEventListener('click', goNext);
    if (dom.overviewBtn) dom.overviewBtn.addEventListener('click', () => { if (overviewOpen) closeOverview(); else openOverview(); });
    if (dom.presenterBtn) dom.presenterBtn.addEventListener('click', () => togglePresenter());
    if (dom.themeBtn) dom.themeBtn.addEventListener('click', () => { if (paletteOpen) closePalette(); else openPalette(); });
    if (dom.laserBtn) dom.laserBtn.addEventListener('click', () => toggleLaser());
    if (dom.fullscreenBtn) dom.fullscreenBtn.addEventListener('click', toggleFullscreen);
    if (dom.helpBtn) dom.helpBtn.addEventListener('click', () => { if (helpOpen) closeHelp(); else openHelp(); });
    document.addEventListener('fullscreenchange', updateFullscreenButton);

    document.addEventListener('click', (event) => {
      const closeTrigger = event.target.closest('[data-overlay-close]');
      if (closeTrigger) {
        if (overviewOpen) closeOverview();
        if (helpOpen) closeHelp();
        if (paletteOpen) closePalette();
        return;
      }
      const choice = event.target.closest('[data-theme-choice]');
      if (choice) {
        event.preventDefault();
        choosePalette(choice.dataset.themeChoice);
        return;
      }
      const slugLink = event.target.closest('[data-goto-slug]');
      if (slugLink) {
        if (overviewOpen) closeOverview();
        if (helpOpen) closeHelp();
        if (paletteOpen) closePalette();
        const slugIndex = slideIndexBySlug(slugLink.dataset.gotoSlug);
        if (slugIndex >= 0) goToSlide(slugIndex, { direction: 'none' });
        return;
      }
      const overlay = event.target.closest('.overlay');
      if (overlay && event.target === overlay) {
        closeTransientOverlays();
        return;
      }
      const goto = event.target.closest('[data-goto]');
      if (goto) {
        if (overviewOpen) closeOverview();
        if (helpOpen) closeHelp();
        if (paletteOpen) closePalette();
        const target = Number(goto.dataset.goto);
        if (Number.isFinite(target)) goToSlide(target - 1, { direction: 'none' });
        return;
      }
      const overviewTrigger = event.target.closest('[data-overview-open]');
      if (overviewTrigger) {
        openOverview();
      }
    });

    document.addEventListener('keydown', handleKeydown);

    window.addEventListener('hashchange', () => {
      const match = window.location.hash.match(/^#\/slide-(\d+)$/);
      if (!match) return;
      const value = Number(match[1]);
      if (value < 1 || value > TOTAL) return;
      if (value - 1 !== currentIndex) goToSlide(value - 1, { updateHash: false });
    });

    let touchStart = null;
    document.addEventListener('touchstart', (event) => {
      if (event.touches && event.touches.length > 1) { touchStart = null; return; }
      if (!isMobileView()) return;
      if (isEditableTarget(event.target) || isActionTarget(event.target)) return;
      const touch = event.changedTouches && event.changedTouches[0];
      if (!touch) return;
      touchStart = { x: touch.clientX, y: touch.clientY };
    }, { passive: true });
    document.addEventListener('touchmove', (event) => {
      if (event.touches && event.touches.length > 1) touchStart = null;
    }, { passive: true });
    document.addEventListener('touchend', (event) => {
      if (!touchStart) return;
      const touch = event.changedTouches && event.changedTouches[0];
      if (!touch) { touchStart = null; return; }
      const dx = touch.clientX - touchStart.x;
      const dy = touch.clientY - touchStart.y;
      touchStart = null;
      if (Math.abs(dx) < 60 || Math.abs(dx) < Math.abs(dy) * 1.35) return;
      if (isEditableTarget(event.target) || isActionTarget(event.target)) return;
      if (dx < 0) goNext(); else goPrev();
    }, { passive: true });

    window.addEventListener('resize', fitStage);
    window.addEventListener('orientationchange', fitStage);

    document.addEventListener('visibilitychange', () => {
      document.documentElement.classList.toggle('is-hidden', document.hidden);
      if (!currentScene) return;
      if (document.hidden) currentScene.stop(); else currentScene.start();
    });
  }

  function initZoomRecovery() {
    const vv = window.visualViewport;
    if (!vv || !vv.addEventListener) return;
    let zoomTimer = 0;
    const settle = () => {
      window.clearTimeout(zoomTimer);
      zoomTimer = window.setTimeout(() => {
        fitStage();
        if (Math.abs((vv.scale || 1) - 1) < 0.02) {
          if (dom.stageZone) dom.stageZone.scrollLeft = 0;
          window.scrollTo(0, 0);
        }
      }, 180);
    };
    vv.addEventListener('resize', settle, { passive: true });
    vv.addEventListener('scroll', settle, { passive: true });
    window.addEventListener('pageshow', () => { fitStage(); settle(); });
  }

  /* ---------- Boot ---------- */
  function boot() {
    applyMotionClass();
    const savedTheme = storedThemeName();
    const firstRun = savedTheme === null;
    document.documentElement.dataset.theme = savedTheme || 'emerald-blue';
    syncTheme();
    updateMetaThemeColor();
    updateFavicon();
    const handleMotionChange = () => {
      if (motionOverride !== null) return;
      applyMotionClass();
      window.dispatchEvent(new Event('motionchange'));
      if (currentIndex >= 0) mountScene(currentIndex);
    };
    if (motionQuery.addEventListener) motionQuery.addEventListener('change', handleMotionChange);
    else if (motionQuery.addListener) motionQuery.addListener(handleMotionChange);
    window.addEventListener('themechange', () => {
      if (presenterOpen) refreshPresenter();
    });
    document.documentElement.classList.toggle('is-hidden', document.hidden);
    renderSlides();
    initOverlays();
    initNavigation();
    initAmbient();
    initZoomRecovery();
    fitStage();
    updateFullscreenButton();
    const start = initialIndex();
    goToSlide(start, { direction: 'none', force: true });
    document.documentElement.dataset.theme = document.documentElement.dataset.theme || 'emerald-blue';
    if (firstRun) openPalette({ welcome: true });
    if (prefersReduced() && motionOverride === null) {
      showToast('کاهش حرکت روشن است؛ از دکمه‌ی «؟» انیمیشن‌ها را روشن کن.', 5200);
    }
    window.setTimeout(fitStage, 60);
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(() => { fitStage(); syncTheme(); }).catch(() => {});
    }
    window.addEventListener('load', () => { syncTheme(); fitStage(); });
  }

  boot();
})();
