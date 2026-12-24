(function () {
  var STORAGE_KEY = 'ardaHomeSettings_v9';
  var WALL_KEY = 'ardaHomeWallpaper_v9';
  var LEGACY_KEYS = ['ardaHomeSettings_v8', 'ardaHomeSettings_v7', 'ardaHomeSettings_v5', 'ardaHomeSettings_v4', 'ardaHomeSettings_v3', 'ardaHomeSettings_v2'];
  var LEGACY_WALL_KEYS = ['ardaHomeWallpaper_v8'];

  var MONTHS_TR = ['Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran', 'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık'];
  var DAYS_TR = ['Pazar', 'Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi'];
  var DAYS_SHORT_TR = ['Paz', 'Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt'];
  var WEEKDAYS_MON = [
    { idx: 1, name: 'Pazartesi', short: 'Pt' },
    { idx: 2, name: 'Salı', short: 'Sa' },
    { idx: 3, name: 'Çarşamba', short: 'Ça' },
    { idx: 4, name: 'Perşembe', short: 'Pe' },
    { idx: 5, name: 'Cuma', short: 'Cu' },
    { idx: 6, name: 'Cumartesi', short: 'Ct' },
    { idx: 0, name: 'Pazar', short: 'Pa' }
  ];

  var DEFAULT_SHORTCUTS = [
    { id: 'sc_g', name: 'Google', url: 'https://www.google.com' },
    { id: 'sc_y', name: 'YouTube', url: 'https://www.youtube.com' },
    { id: 'sc_s', name: 'Spotify', url: 'https://open.spotify.com' }
  ];

  var DEFAULT_BAG_ITEMS = [
    { id: 'bag_1', label: 'Kalemlik & Silgi', checked: false },
    { id: 'bag_2', label: 'Su Şişesi', checked: false },
    { id: 'bag_3', label: 'Kulaklık', checked: false },
    { id: 'bag_4', label: 'Anahtar / Kart', checked: false }
  ];

  function makeSampleSchedule() {
    return [
      { id: 'd_1_1', day: 1, subject: 'Matematik', start: '08:30', end: '09:20' },
      { id: 'd_1_2', day: 1, subject: 'Fizik', start: '09:30', end: '10:20' },
      { id: 'd_1_3', day: 1, subject: 'Kimya', start: '10:30', end: '11:20' },
      { id: 'd_2_1', day: 2, subject: 'Edebiyat', start: '08:30', end: '09:20' },
      { id: 'd_2_2', day: 2, subject: 'Matematik', start: '09:30', end: '10:20' },
      { id: 'd_2_3', day: 2, subject: 'Biyoloji', start: '10:30', end: '11:20' },
      { id: 'd_3_1', day: 3, subject: 'Tarih', start: '08:30', end: '09:20' },
      { id: 'd_3_2', day: 3, subject: 'Fizik', start: '09:30', end: '10:20' },
      { id: 'd_3_3', day: 3, subject: 'İngilizce', start: '10:30', end: '11:20' },
      { id: 'd_4_1', day: 4, subject: 'Matematik', start: '08:30', end: '09:20' },
      { id: 'd_4_2', day: 4, subject: 'Fizik', start: '09:30', end: '10:20' },
      { id: 'd_4_3', day: 4, subject: 'Kimya', start: '10:30', end: '11:20' },
      { id: 'd_5_1', day: 5, subject: 'Matematik', start: '08:30', end: '09:20' },
      { id: 'd_5_2', day: 5, subject: 'Edebiyat', start: '09:30', end: '10:20' },
      { id: 'd_5_3', day: 5, subject: 'Müzik', start: '10:30', end: '11:20' }
    ];
  }

  function uid(p) { return (p || 'id') + '_' + Date.now() + '_' + Math.floor(Math.random() * 9999); }
  function pad2(n) { return n < 10 ? '0' + n : '' + n; }
  function clone(o) { return JSON.parse(JSON.stringify(o)); }
  function trimStr(s) { return (s || '').replace(/^\s+|\s+$/g, ''); }
  function isoOf(d) { return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate()); }
  function todayIso() { return isoOf(new Date()); }
  function dayKey(y, m, d) { return y + '-' + (m + 1) + '-' + d; }

  function parseIso(iso) {
    if (!iso || typeof iso !== 'string') return null;
    var p = iso.split('-');
    if (p.length !== 3) return null;
    var dt = new Date(parseInt(p[0], 10), parseInt(p[1], 10) - 1, parseInt(p[2], 10));
    return isNaN(dt.getTime()) ? null : dt;
  }

  function formatShortDate(iso) {
    var d = parseIso(iso);
    return d ? (d.getDate() + ' ' + MONTHS_TR[d.getMonth()]) : '';
  }

  function timeToMin(hhmm) {
    if (!hhmm) return -1;
    var p = hhmm.split(':');
    return p.length === 2 ? (parseInt(p[0], 10) * 60 + parseInt(p[1], 10)) : -1;
  }

  function sanitizeUrl(raw) {
    var u = trimStr(raw);
    if (!u) return '';
    var lo = u.toLowerCase();
    if (lo.indexOf('javascript:') === 0 || lo.indexOf('data:') === 0 || lo.indexOf('vbscript:') === 0) return '';
    return u.indexOf(':') === -1 ? ('https://' + u) : u;
  }

  function el(tag, cls, txt) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (typeof txt === 'string') n.textContent = txt;
    return n;
  }
  function empty(node) { while (node && node.firstChild) node.removeChild(node.firstChild); }
  function findAttr(node, attr) {
    while (node && node !== document) {
      if (node.getAttribute && node.getAttribute(attr) !== null) return node;
      node = node.parentNode;
    }
    return null;
  }

  function defaultState() {
    return {
      userName: 'Arda',
      glassMode: 'lite',
      nightFilter: { enabled: false, opacity: 40, tone: 'dark' },
      sleepTone: 'white',
      sleepLevel: 'dim',
      wallpaper: { mode: 'preset', preset: 'moon', url: '', dim: 5, fit: 'cover' },
      weather: {
        city: 'Konya',
        lat: 37.8746,
        lon: 32.4932,
        temp: '5°',
        cond: 'Parçalı Bulutlu',
        hiLo: 'Y: 8° • D: 1°',
        code: 2
      },
      quickNote: '',
      dayNotes: {},
      tasks: [],
      shortcuts: clone(DEFAULT_SHORTCUTS),
      schedule: makeSampleSchedule(),
      bagItems: clone(DEFAULT_BAG_ITEMS),
      bagBooksChecked: {}
    };
  }

  function loadState() {
    var base = defaultState();
    try {
      var raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        var s = JSON.parse(raw);
        for (var k in s) { if (s.hasOwnProperty(k)) base[k] = s[k]; }
        if (!base.wallpaper) base.wallpaper = defaultState().wallpaper;
        if (!base.weather) base.weather = defaultState().weather;
        if (!base.nightFilter) base.nightFilter = defaultState().nightFilter;
        if (!base.bagItems) base.bagItems = clone(DEFAULT_BAG_ITEMS);
        if (!base.bagBooksChecked) base.bagBooksChecked = {};
        if (!base.dayNotes) base.dayNotes = {};
        if (!base.tasks) base.tasks = [];
        if (!base.shortcuts) base.shortcuts = clone(DEFAULT_SHORTCUTS);
        if (!base.schedule) base.schedule = makeSampleSchedule();
        return base;
      }

      /* Eski verileri otomatik aktar (v2–v8) */
      for (var w = 0; w < LEGACY_WALL_KEYS.length; w++) {
        var oldW = localStorage.getItem(LEGACY_WALL_KEYS[w]);
        if (oldW) { try { localStorage.setItem(WALL_KEY, oldW); } catch (ew) {} break; }
      }
      for (var i = 0; i < LEGACY_KEYS.length; i++) {
        var oldRaw = localStorage.getItem(LEGACY_KEYS[i]);
        if (!oldRaw) continue;
        var old = JSON.parse(oldRaw);
        if (typeof old.userName === 'string') base.userName = old.userName;
        if (old.glassMode === 'lite' || old.glassMode === 'mid' || old.glassMode === 'blur') base.glassMode = old.glassMode;
        if (old.nightFilter) base.nightFilter = old.nightFilter;
        if (typeof old.quickNote === 'string') base.quickNote = old.quickNote;
        if (old.dayNotes) base.dayNotes = old.dayNotes;
        if (old.wallpaper) { base.wallpaper = old.wallpaper; if (base.wallpaper.dim === 20) base.wallpaper.dim = 5; }
        if (old.bagItems && old.bagItems.length) base.bagItems = old.bagItems;
        if (old.bagBooksChecked) base.bagBooksChecked = old.bagBooksChecked;
        if (old.shortcuts && old.shortcuts.length) base.shortcuts = old.shortcuts;

        var oldTasks = old.tasks || old.todos || [];
        for (var t = 0; t < oldTasks.length; t++) {
          if (oldTasks[t] && oldTasks[t].text) {
            base.tasks.push({
              id: oldTasks[t].id || uid('tsk'),
              text: oldTasks[t].text,
              done: !!oldTasks[t].done,
              dueDate: oldTasks[t].dueDate || ''
            });
          }
        }
        if (old.schedule && old.schedule.length) {
          var subMap = {};
          if (old.subjects) {
            for (var m = 0; m < old.subjects.length; m++) subMap[old.subjects[m].id] = old.subjects[m].name;
          }
          var migrated = [];
          for (var j = 0; j < old.schedule.length; j++) {
            var sl = old.schedule[j];
            migrated.push({
              id: sl.id || uid('sch'),
              day: parseInt(sl.day, 10),
              subject: sl.subject || subMap[sl.subjectId] || 'Ders',
              start: sl.start || '08:30',
              end: sl.end || '09:20'
            });
          }
          if (migrated.length) base.schedule = migrated;
        }
        try { localStorage.setItem(STORAGE_KEY, JSON.stringify(base)); } catch (e2) {}
        return base;
      }
    } catch (e) {}
    return base;
  }

  function saveState() {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch (e) {}
  }

  var state = loadState();
  var nowRef = new Date();
  var activeView = 'home';
  var weekOffset = 0;
  var selectedMiniIso = todayIso();
  var calYear = nowRef.getFullYear();
  var calMonth = nowRef.getMonth();
  var calSelectedIso = todayIso();
  var taskModalFilter = 'all';
  var schedSelectedDay = (nowRef.getDay() === 0 || nowRef.getDay() === 6) ? 1 : nowRef.getDay();
  var lastMinuteKey = '';
  var secTimer = null;
  var toastTimer = null;
  var shiftIdx = 0;
  var BURN_SHIFTS = [[0, 0], [5, -4], [-4, 5], [4, 4], [-5, -3]];

  function showToast(msg) {
    var elT = document.getElementById('toastBanner');
    elT.textContent = msg;
    elT.classList.add('show');
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { elT.classList.remove('show'); }, 2100);
  }

  function openModal(id) { var m = document.getElementById(id); if (m) m.classList.add('open'); }
  function closeModal(id) { var m = document.getElementById(id); if (m) m.classList.remove('open'); }

  /* ==================== DUVAR KAĞIDI ==================== */
  function applyWallpaper() {
    var wp = state.wallpaper;
    var moonImg = document.getElementById('defaultMoonImg');
    var customImg = document.getElementById('bgWallpaperImg');
    var prevText = document.getElementById('wallPreviewText');
    var prevImg = document.getElementById('wallPreviewImg');
    var dimEl = document.getElementById('bgDimOverlay');

    document.body.classList.remove('preset-nebula', 'preset-obsidian', 'wall-contain');
    if (wp.fit === 'contain') document.body.classList.add('wall-contain');

    var dimVal = typeof wp.dim === 'number' ? wp.dim : 5;
    dimEl.style.backgroundColor = 'rgba(5, 4, 10, ' + (dimVal / 100) + ')';
    document.getElementById('wallDimRange').value = dimVal;
    document.getElementById('wallDimLabel').textContent = '%' + dimVal;
    document.getElementById('wallFitSelect').value = wp.fit || 'cover';

    var presetBtns = document.querySelectorAll('.preset-chip');
    for (var i = 0; i < presetBtns.length; i++) {
      if (wp.mode === 'preset' && wp.preset === presetBtns[i].getAttribute('data-preset')) presetBtns[i].classList.add('active');
      else presetBtns[i].classList.remove('active');
    }

    var src = '';
    if (wp.mode === 'custom') {
      try { src = localStorage.getItem(WALL_KEY) || ''; } catch (e) { src = ''; }
    } else if (wp.mode === 'url' && wp.url) {
      src = wp.url;
    }

    if (src) {
      moonImg.style.display = 'none';
      customImg.src = src;
      customImg.style.display = 'block';
      prevImg.src = src;
      prevImg.style.display = 'block';
      prevText.textContent = '';
    } else {
      customImg.style.display = 'none';
      customImg.removeAttribute('src');
      if (wp.preset === 'nebula') {
        moonImg.style.display = 'none';
        document.body.classList.add('preset-nebula');
        prevImg.style.display = 'none';
        prevText.textContent = 'Mor Nebula';
      } else if (wp.preset === 'obsidian') {
        moonImg.style.display = 'none';
        document.body.classList.add('preset-obsidian');
        prevImg.style.display = 'none';
        prevText.textContent = 'Saf Siyah';
      } else {
        moonImg.style.display = 'block';
        prevImg.src = 'bg-moon.jpg';
        prevImg.style.display = 'block';
        prevText.textContent = 'Ay Işığı';
      }
    }
  }

  function resizeAndSaveWallpaper(file) {
    if (!file || !file.type || file.type.indexOf('image/') !== 0) {
      showToast('Lütfen bir resim dosyası seç.');
      return;
    }
    showToast('Fotoğraf hazırlanıyor...');
    var reader = new FileReader();
    reader.onload = function (ev) {
      var img = new Image();
      img.onload = function () {
        function saveResized(maxW, qual) {
          var w = img.width;
          var h = img.height;
          if (w > maxW) { h = Math.round(h * (maxW / w)); w = maxW; }
          var canvas = document.createElement('canvas');
          canvas.width = w;
          canvas.height = h;
          canvas.getContext('2d').drawImage(img, 0, 0, w, h);
          localStorage.setItem(WALL_KEY, canvas.toDataURL('image/jpeg', qual));
        }
        try { saveResized(1280, 0.80); }
        catch (err1) {
          try { saveResized(960, 0.62); }
          catch (err2) { showToast('Resim çok büyük, daha küçük görsel seç.'); return; }
        }
        state.wallpaper.mode = 'custom';
        saveState();
        applyWallpaper();
        showToast('Duvar kağıdı kaydedildi!');
      };
      img.onerror = function () { showToast('Görsel okunamadı.'); };
      img.src = ev.target.result;
    };
    reader.readAsDataURL(file);
  }

  /* ==================== PERFORMANS & GECE FİLTRESİ ==================== */
  function applyVisualSettings() {
    document.body.classList.remove('glass-lite', 'glass-mid', 'glass-blur');
    var cls = state.glassMode === 'blur' ? 'glass-blur' : (state.glassMode === 'mid' ? 'glass-mid' : 'glass-lite');
    document.body.classList.add(cls);
    document.getElementById('settingGlassMode').value = state.glassMode || 'lite';
    document.getElementById('settingUserName').value = state.userName || 'Arda';
    document.getElementById('settingCity').value = state.weather.city || 'Konya';
    document.getElementById('settingManualTemp').value = state.weather.temp || '';
    document.getElementById('settingManualCond').value = state.weather.cond || '';
  }

  function applyNightFilter() {
    var nf = state.nightFilter;
    var ov = document.getElementById('nightFilterOverlay');
    var btn = document.getElementById('btnToggleNight');
    if (nf.enabled && nf.opacity > 0) {
      var a = nf.opacity / 100;
      ov.style.backgroundColor = nf.tone === 'warm' ? ('rgba(46, 18, 0, ' + a + ')') : ('rgba(0, 0, 0, ' + a + ')');
      btn.textContent = 'Açık (Kapat)';
    } else {
      ov.style.backgroundColor = 'transparent';
      btn.textContent = 'Kapalı (Aç)';
    }
    document.getElementById('settingNightOpacity').value = nf.opacity || 0;
    document.getElementById('settingNightLabel').textContent = '%' + (nf.opacity || 0);
    document.getElementById('settingNightTone').value = nf.tone || 'dark';
  }

  /* ==================== SAAT & GÜN AKIŞI ==================== */
  function getDayPeriod(now) {
    var h = now.getHours();
    var cur = h * 60 + now.getMinutes();
    var nm = trimStr(state.userName) || 'Arda';
    if (h >= 5 && h < 11) return { label: 'Sabah', pill: 'SABAH', greet: 'Günaydın ' + nm + ' ☀️', next: 'Sonraki: Öğle (11:00)', pct: Math.round(((cur - 300) / 360) * 100) };
    if (h >= 11 && h < 14) return { label: 'Öğle', pill: 'ÖĞLE', greet: 'İyi öğlenler ' + nm + ' 👋', next: 'Sonraki: Gündüz (14:00)', pct: Math.round(((cur - 660) / 180) * 100) };
    if (h >= 14 && h < 17) return { label: 'Gün', pill: 'GÜNDÜZ', greet: 'İyi günler ' + nm + ' 👋', next: 'Sonraki: Akşam (17:00)', pct: Math.round(((cur - 840) / 180) * 100) };
    if (h >= 17 && h < 23) return { label: 'Akşam', pill: 'AKŞAM', greet: 'İyi akşamlar ' + nm + ' 👋', next: 'Sonraki: Gece (23:00)', pct: Math.round(((cur - 1020) / 360) * 100) };
    var gMin = h >= 23 ? (cur - 1380) : (cur + 60);
    return { label: 'Gece', pill: 'GECE', greet: 'İyi geceler ' + nm + ' 🌙', next: 'Sonraki: Sabah (05:00)', pct: Math.round((gMin / 360) * 100) };
  }

  function updateClock(force) {
    var now = new Date();
    var hm = pad2(now.getHours()) + ':' + pad2(now.getMinutes());
    var sec = ':' + pad2(now.getSeconds());
    document.getElementById('heroClockSec').textContent = sec;
    if (activeView === 'clock') document.getElementById('bigClockSec').textContent = sec;

    var mKey = now.getFullYear() + '-' + now.getMonth() + '-' + now.getDate() + '-' + hm;
    if (force || mKey !== lastMinuteKey) {
      lastMinuteKey = mKey;
      var p = getDayPeriod(now);
      var fullTr = now.getDate() + ' ' + MONTHS_TR[now.getMonth()] + ' ' + now.getFullYear() + ' • ' + DAYS_TR[now.getDay()];
      var shortTr = now.getDate() + ' ' + MONTHS_TR[now.getMonth()] + ' ' + DAYS_SHORT_TR[now.getDay()];

      document.getElementById('heroClockHM').textContent = hm;
      document.getElementById('heroGreeting').textContent = p.greet;
      document.getElementById('heroDateText').textContent = fullTr;
      document.getElementById('topDateText').textContent = shortTr;

      document.getElementById('dayFlowTitle').textContent = p.label;
      document.getElementById('dayFlowNext').textContent = p.next;
      document.getElementById('dayFlowFill').style.width = Math.max(4, Math.min(100, p.pct)) + '%';

      document.getElementById('bigClockHM').textContent = hm;
      document.getElementById('bigClockDate').textContent = fullTr;
      document.getElementById('bigClockPeriod').textContent = p.pill;
      document.getElementById('bigClockNext').textContent = p.next;

      document.getElementById('smClock').textContent = hm;
      document.getElementById('smDate').textContent = now.getDate() + ' ' + MONTHS_TR[now.getMonth()] + ' ' + DAYS_TR[now.getDay()];
      document.getElementById('sleepClock').textContent = hm;
      document.getElementById('sleepDate').textContent = now.getDate() + ' ' + MONTHS_TR[now.getMonth()] + ' ' + DAYS_TR[now.getDay()];
      document.getElementById('standbyHM').textContent = hm;
      document.getElementById('standbyDate').textContent = now.getDate() + ' ' + MONTHS_TR[now.getMonth()] + ' • ' + DAYS_TR[now.getDay()];

      renderSchoolStatusCard();

      if (document.getElementById('sleepOverlay').classList.contains('open')) {
        shiftIdx = (shiftIdx + 1) % BURN_SHIFTS.length;
        var pos = BURN_SHIFTS[shiftIdx];
        document.getElementById('sleepSheet').style.transform = 'translate(' + pos[0] + 'px,' + pos[1] + 'px)';
      }
    }
  }

  /* ==================== CİHAZ ==================== */
  function updateOnlineUI() {
    var online = navigator.onLine !== false;
    document.getElementById('deviceWifiText').textContent = online ? 'Bağlı' : 'Çevrimdışı';
    var pill = document.getElementById('deviceStatusPill');
    pill.textContent = online ? '● AKTİF' : '● OFFLİNE';
    pill.style.color = online ? '#4ade80' : '#fbbf24';
  }

  function initBattery() {
    if (!navigator.getBattery) return;
    try {
      var pr = navigator.getBattery();
      if (pr && typeof pr.then === 'function') {
        pr.then(function (bat) {
          var draw = function () {
            var pct = Math.round(bat.level * 100);
            var txt = '%' + pct;
            document.getElementById('topBatteryText').textContent = txt;
            document.getElementById('deviceBatteryText').textContent = txt;
            document.getElementById('topBatteryFill').style.width = pct + '%';
            document.getElementById('deviceBatteryFill').style.width = pct + '%';
          };
          draw();
          if (bat.addEventListener) {
            bat.addEventListener('levelchange', draw);
            bat.addEventListener('chargingchange', draw);
          }
        }, function () {});
      }
    } catch (e) {}
  }

  /* ==================== HAVA DURUMU ==================== */
  function wmoLabel(code) {
    if (code === 0) return 'Açık';
    if (code === 1 || code === 2) return 'Parçalı Bulutlu';
    if (code === 3) return 'Kapalı';
    if (code >= 45 && code <= 48) return 'Sisli';
    if (code >= 51 && code <= 67) return 'Yağmurlu';
    if (code >= 71 && code <= 77) return 'Karlı';
    if (code >= 80 && code <= 82) return 'Sağanak';
    if (code >= 95) return 'Fırtınalı';
    return 'Bulutlu';
  }

  function renderWeatherUI() {
    var w = state.weather;
    document.getElementById('weatherTemp').textContent = w.temp || '--°';
    document.getElementById('weatherCond').textContent = w.cond || 'Güncellenmedi';
    document.getElementById('weatherCity').textContent = w.city || 'Konya';
    document.getElementById('weatherHiLo').textContent = w.hiLo || 'Y: --° • D: --°';
  }

  function fetchWeather(toastOnSuccess) {
    var w = state.weather;
    if (typeof XMLHttpRequest === 'undefined') return;
    var url = 'https://api.open-meteo.com/v1/forecast?latitude=' + encodeURIComponent(w.lat || 37.8746) +
              '&longitude=' + encodeURIComponent(w.lon || 32.4932) +
              '&current=temperature_2m,weather_code&daily=temperature_2m_max,temperature_2m_min&timezone=auto&forecast_days=1';
    try {
      var xhr = new XMLHttpRequest();
      xhr.open('GET', url, true);
      xhr.timeout = 8000;
      xhr.onreadystatechange = function () {
        if (xhr.readyState !== 4) return;
        if (xhr.status === 200) {
          try {
            var d = JSON.parse(xhr.responseText);
            if (d && d.current) {
              w.temp = Math.round(d.current.temperature_2m) + '°';
              w.code = d.current.weather_code;
              w.cond = wmoLabel(d.current.weather_code);
            }
            if (d && d.daily && d.daily.temperature_2m_max && d.daily.temperature_2m_min) {
              w.hiLo = 'Y: ' + Math.round(d.daily.temperature_2m_max[0]) + '° • D: ' + Math.round(d.daily.temperature_2m_min[0]) + '°';
            }
            saveState(); renderWeatherUI();
            if (toastOnSuccess) showToast('Hava durumu güncellendi.');
          } catch (e) {}
        } else if (toastOnSuccess) showToast('Bağlantı yok, kayıtlı veri gösteriliyor.');
      };
      xhr.send();
    } catch (e) { if (toastOnSuccess) showToast('Hava durumu alınamadı.'); }
  }

  function updateCityAndFetch() {
    var cityName = trimStr(document.getElementById('settingCity').value);
    if (!cityName) return;
    var url = 'https://geocoding-api.open-meteo.com/v1/search?name=' + encodeURIComponent(cityName) + '&count=1&language=tr&format=json';
    try {
      var xhr = new XMLHttpRequest();
      xhr.open('GET', url, true);
      xhr.timeout = 8000;
      xhr.onreadystatechange = function () {
        if (xhr.readyState !== 4) return;
        if (xhr.status === 200) {
          try {
            var res = JSON.parse(xhr.responseText);
            if (res && res.results && res.results.length) {
              var g = res.results[0];
              state.weather.city = g.name || cityName;
              state.weather.lat = g.latitude;
              state.weather.lon = g.longitude;
              saveState(); fetchWeather(true); return;
            }
          } catch (e) {}
        }
        state.weather.city = cityName;
        saveState(); renderWeatherUI(); showToast('Şehir kaydedildi.');
      };
      xhr.send();
    } catch (e) {}
  }

  /* ==================== OKUL PROGRAMI ==================== */
  function getLessonsForDay(dayIdx) {
    var out = [];
    for (var i = 0; i < state.schedule.length; i++) {
      if (parseInt(state.schedule[i].day, 10) === dayIdx) out.push(state.schedule[i]);
    }
    out.sort(function (a, b) { return (a.start || '').localeCompare(b.start || ''); });
    return out;
  }

  function findNextSchoolDay(fromDow) {
    for (var step = 1; step <= 7; step++) {
      var dIdx = (fromDow + step) % 7;
      var lessons = getLessonsForDay(dIdx);
      if (lessons.length) return { dayIdx: dIdx, step: step, lessons: lessons };
    }
    return null;
  }

  function renderSchoolStatusCard() {
    var now = new Date();
    var dow = now.getDay();
    var curMin = now.getHours() * 60 + now.getMinutes();
    var todayLessons = getLessonsForDay(dow);

    var dot = document.getElementById('schoolStatusDot');
    var titleEl = document.getElementById('schoolStatusTitle');
    var subEl = document.getElementById('schoolStatusSub');
    var subText = '';
    var inClass = null;
    var nextToday = null;

    for (var i = 0; i < todayLessons.length; i++) {
      var l = todayLessons[i];
      var s = timeToMin(l.start);
      var e = timeToMin(l.end);
      if (s !== -1 && e !== -1 && curMin >= s && curMin <= e) { inClass = l; break; }
      if (s !== -1 && curMin < s && !nextToday) nextToday = l;
    }

    if (inClass) {
      dot.className = 'status-circle active';
      titleEl.textContent = inClass.subject;
      subText = 'Derste • Bitiş ' + inClass.end;
    } else if (nextToday && todayLessons.length && curMin >= timeToMin(todayLessons[0].start)) {
      dot.className = 'status-circle active';
      titleEl.textContent = 'Teneffüs / Ara';
      subText = 'Sonraki: ' + nextToday.subject + ' (' + nextToday.start + ')';
    } else if (nextToday) {
      dot.className = 'status-circle active';
      titleEl.textContent = 'Bugün Okul Var';
      subText = 'Başlangıç ' + nextToday.start + ' • ' + nextToday.subject;
    } else {
      dot.className = 'status-circle ok';
      titleEl.textContent = (dow === 0 || dow === 6) ? 'Hafta Sonu' : 'Okul Bitti';
      var nxt = findNextSchoolDay(dow);
      subText = nxt ? ((nxt.step === 1 ? 'Yarın' : DAYS_TR[nxt.dayIdx]) + ' ' + nxt.lessons[0].start + ' başlangıç') : 'Program eklemek için tıkla';
    }
    subEl.textContent = subText;

    var pTitle = document.getElementById('progCardTitle');
    var pList = document.getElementById('progCardList');
    empty(pList);
    var showLessons = todayLessons;
    if (showLessons.length) {
      pTitle.textContent = 'Bugünün dersleri';
    } else {
      var nxtDay = findNextSchoolDay(dow);
      if (nxtDay) {
        showLessons = nxtDay.lessons;
        pTitle.textContent = (nxtDay.step === 1 ? 'Yarının' : DAYS_TR[nxtDay.dayIdx]) + ' dersleri';
      } else {
        pTitle.textContent = 'Bugünün dersleri';
      }
    }
    if (!showLessons.length) {
      pList.appendChild(el('div', 'empty-msg', 'Kayıtlı ders yok.'));
    } else {
      var lim = Math.min(4, showLessons.length);
      for (i = 0; i < lim; i++) {
        var row = el('div', 'prog-row');
        row.appendChild(el('span', 'prog-dot'));
        row.appendChild(el('span', 'prog-name', showLessons[i].subject));
        row.appendChild(el('span', 'prog-time', showLessons[i].start + ' – ' + showLessons[i].end));
        pList.appendChild(row);
      }
    }
  }

  /* ==================== GÖREVLER ==================== */
  function renderHomeTasks() {
    var done = 0;
    var openList = [];
    for (var i = 0; i < state.tasks.length; i++) {
      if (state.tasks[i].done) done++;
      else openList.push(state.tasks[i]);
    }
    document.getElementById('tasksCountBadge').textContent = done + '/' + state.tasks.length;

    var body = document.getElementById('tasksHomeBody');
    empty(body);
    if (!openList.length) {
      var box = el('div', 'task-empty-box');
      box.appendChild(el('div', 'empty-check-ring', '✓'));
      box.appendChild(el('div', 'task-empty-title', 'Açık görev yok'));
      box.appendChild(el('div', 'task-empty-sub', 'Harika! Bugün görevlerin bitmiş. 🎉'));
      body.appendChild(box);
      return;
    }
    var lim = Math.min(3, openList.length);
    for (i = 0; i < lim; i++) {
      var tk = openList[i];
      var r = el('div', 'task-mini-row');
      var btn = el('button', 't-check-btn', '');
      btn.type = 'button';
      (function (taskObj) {
        btn.addEventListener('click', function () { taskObj.done = !taskObj.done; saveState(); renderAll(); });
      })(tk);
      r.appendChild(btn);
      r.appendChild(el('span', 't-row-txt', tk.text));
      if (tk.dueDate) r.appendChild(el('span', 't-row-due', formatShortDate(tk.dueDate)));
      body.appendChild(r);
    }
  }

  function renderTasksModal() {
    var fBtns = document.querySelectorAll('#modalTaskFilters .f-chip');
    for (var i = 0; i < fBtns.length; i++) {
      if (fBtns[i].getAttribute('data-tfilter') === taskModalFilter) fBtns[i].classList.add('active');
      else fBtns[i].classList.remove('active');
    }
    var list = document.getElementById('modalTaskList');
    empty(list);
    var count = 0;
    for (i = 0; i < state.tasks.length; i++) {
      var tk = state.tasks[i];
      if (taskModalFilter === 'open' && tk.done) continue;
      if (taskModalFilter === 'done' && !tk.done) continue;
      count++;
      var row = el('div', 'list-item');
      var chk = el('button', 't-check-btn' + (tk.done ? ' done' : ''), tk.done ? '✓' : '');
      chk.type = 'button';
      var main = el('div', 'list-item-main');
      main.appendChild(el('div', 't-row-txt' + (tk.done ? ' done' : ''), tk.text));
      if (tk.dueDate) main.appendChild(el('div', 'list-item-sub', 'Son tarih: ' + formatShortDate(tk.dueDate)));
      var del = el('button', 'pill-btn glass xs', 'Sil');
      del.type = 'button';
      (function (taskObj) {
        chk.addEventListener('click', function () { taskObj.done = !taskObj.done; saveState(); renderTasksModal(); renderHomeTasks(); });
        del.addEventListener('click', function () {
          var next = [];
          for (var j = 0; j < state.tasks.length; j++) { if (state.tasks[j].id !== taskObj.id) next.push(state.tasks[j]); }
          state.tasks = next; saveState(); renderTasksModal(); renderAll();
        });
      })(tk);
      row.appendChild(chk); row.appendChild(main); row.appendChild(del); list.appendChild(row);
    }
    if (!count) list.appendChild(el('div', 'empty-msg', 'Bu filtrede görev yok.'));
  }

  /* ==================== TAKVİM ==================== */
  function dayHasItems(iso) {
    var d = parseIso(iso);
    if (d && state.dayNotes[dayKey(d.getFullYear(), d.getMonth(), d.getDate())]) return true;
    for (var i = 0; i < state.tasks.length; i++) {
      if (state.tasks[i].dueDate === iso && !state.tasks[i].done) return true;
    }
    return false;
  }

  function renderMiniCalendar() {
    var now = new Date();
    var monday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    monday.setDate(monday.getDate() - ((monday.getDay() + 6) % 7) + (weekOffset * 7));
    document.getElementById('miniCalMonth').textContent = MONTHS_TR[monday.getMonth()] + ' ' + monday.getFullYear();

    var strip = document.getElementById('miniCalStrip');
    empty(strip);
    var tIso = todayIso();
    for (var i = 0; i < 7; i++) {
      var d = new Date(monday.getFullYear(), monday.getMonth(), monday.getDate() + i);
      var iso = isoOf(d);
      var cls = 'mini-cal-day';
      if (iso === tIso) cls += ' is-today';
      if (iso === selectedMiniIso) cls += ' is-selected';
      var btn = el('button', cls);
      btn.type = 'button';
      btn.appendChild(el('span', 'mini-cal-dow', WEEKDAYS_MON[i].short));
      btn.appendChild(el('span', 'mini-cal-num', String(d.getDate())));
      btn.appendChild(el('span', 'mini-cal-dot' + (dayHasItems(iso) ? ' on' : '')));
      (function (pickedIso) {
        btn.addEventListener('click', function () { selectedMiniIso = pickedIso; calSelectedIso = pickedIso; renderMiniCalendar(); });
      })(iso);
      strip.appendChild(btn);
    }

    var sd = parseIso(selectedMiniIso);
    var hint = '';
    if (sd) {
      var nt = state.dayNotes[dayKey(sd.getFullYear(), sd.getMonth(), sd.getDate())];
      var cnt = 0;
      for (i = 0; i < state.tasks.length; i++) { if (state.tasks[i].dueDate === selectedMiniIso && !state.tasks[i].done) cnt++; }
      hint = nt ? ('📝 ' + nt) : (cnt ? (cnt + ' açık görev var') : '');
    }
    document.getElementById('miniCalHint').textContent = hint;
  }

  function renderFullCalendar() {
    document.getElementById('calFullTitle').textContent = MONTHS_TR[calMonth] + ' ' + calYear;
    var grid = document.getElementById('calFullGrid');
    empty(grid);
    var firstDay = (new Date(calYear, calMonth, 1).getDay() + 6) % 7;
    var daysInMonth = new Date(calYear, calMonth + 1, 0).getDate();
    var tIso = todayIso();

    for (var i = 0; i < firstDay; i++) {
      var ec = el('div', 'cal-cell'); ec.appendChild(el('div', 'cal-day-btn empty', '')); grid.appendChild(ec);
    }
    for (var day = 1; day <= daysInMonth; day++) {
      var iso = calYear + '-' + pad2(calMonth + 1) + '-' + pad2(day);
      var cell = el('div', 'cal-cell');
      var btn = el('button', 'cal-day-btn' + (iso === tIso ? ' is-today' : '') + (iso === calSelectedIso ? ' is-sel' : ''));
      btn.type = 'button';
      btn.appendChild(el('span', '', String(day)));
      var dots = el('div', 'cal-dots');
      var hasT = false;
      for (var t = 0; t < state.tasks.length; t++) { if (state.tasks[t].dueDate === iso) { hasT = true; break; } }
      if (hasT) dots.appendChild(el('i', 'c-dot task'));
      if (state.dayNotes[dayKey(calYear, calMonth, day)]) dots.appendChild(el('i', 'c-dot note'));
      btn.appendChild(dots);
      (function (pickIso) { btn.addEventListener('click', function () { calSelectedIso = pickIso; renderFullCalendar(); }); })(iso);
      cell.appendChild(btn); grid.appendChild(cell);
    }

    var sd = parseIso(calSelectedIso);
    var dk = sd ? dayKey(sd.getFullYear(), sd.getMonth(), sd.getDate()) : '';
    document.getElementById('calDayTitle').textContent = sd ? (sd.getDate() + ' ' + MONTHS_TR[sd.getMonth()] + ' ' + DAYS_TR[sd.getDay()]) : calSelectedIso;
    document.getElementById('calDayNoteInput').value = state.dayNotes[dk] || '';

    var det = document.getElementById('calDayDetails');
    empty(det);
    var any = false;
    if (sd) {
      var lessons = getLessonsForDay(sd.getDay());
      if (lessons.length) {
        any = true;
        var names = [];
        for (i = 0; i < lessons.length; i++) names.push(lessons[i].subject);
        var li = el('div', 'list-item');
        var lm = el('div', 'list-item-main');
        lm.appendChild(el('div', '', 'Dersler (' + lessons.length + ')'));
        lm.appendChild(el('div', 'list-item-sub', names.join(', ')));
        li.appendChild(lm); det.appendChild(li);
      }
    }
    for (i = 0; i < state.tasks.length; i++) {
      if (state.tasks[i].dueDate !== calSelectedIso) continue;
      any = true;
      var ti = el('div', 'list-item');
      ti.appendChild(el('div', 'list-item-main', state.tasks[i].text));
      ti.appendChild(el('span', 'pill-btn glass xs', state.tasks[i].done ? 'Bitti' : 'Açık'));
      det.appendChild(ti);
    }
    if (!any) det.appendChild(el('div', 'empty-msg', 'Bu güne ait görev veya ders yok.'));
  }

  /* ==================== KISAYOLLAR ==================== */
  function getShortcutIconHtml(sc) {
    var lo = (sc.name || '').toLowerCase();
    var u = (sc.url || '').toLowerCase();
    if (lo.indexOf('google') !== -1 || u.indexOf('google.') !== -1) {
      return { cls: 'sc-icon-box', svg: '<svg viewBox="0 0 24 24" width="23" height="23"><path fill="#4285F4" d="M22.5 12.2c0-.7-.1-1.4-.2-2H12v3.9h5.9c-.3 1.4-1 2.6-2.2 3.4v2.8h3.5c2-1.9 3.3-4.7 3.3-8.1z"/><path fill="#34A853" d="M12 23c3 0 5.5-1 7.3-2.7l-3.5-2.8c-1 .7-2.2 1.1-3.8 1.1-2.9 0-5.4-2-6.3-4.6H2.1v2.9C3.9 20.5 7.7 23 12 23z"/><path fill="#FBBC05" d="M5.7 14c-.2-.7-.4-1.3-.4-2s.1-1.4.4-2V7.1H2.1C1.4 8.6 1 10.2 1 12s.4 3.4 1.1 4.9L5.7 14z"/><path fill="#EA4335" d="M12 5.4c1.6 0 3.1.6 4.2 1.6l3.2-3.2C17.5 2 15 1 12 1 7.7 1 3.9 3.5 2.1 7.1L5.7 10c.9-2.6 3.4-4.6 6.3-4.6z"/></svg>' };
    }
    if (lo.indexOf('youtube') !== -1 || u.indexOf('youtube.') !== -1) {
      return { cls: 'sc-icon-box', svg: '<svg viewBox="0 0 24 24" width="25" height="19"><rect width="24" height="17" y="3.5" rx="4.5" fill="#FF0000"/><path d="M10 8.5l6 3.5-6 3.5z" fill="#fff"/></svg>' };
    }
    if (lo.indexOf('spotify') !== -1 || u.indexOf('spotify.') !== -1) {
      return { cls: 'sc-icon-box dark', svg: '<svg viewBox="0 0 24 24" width="25" height="25"><circle cx="12" cy="12" r="10.5" fill="#1ED760"/><path d="M7.5 9.8c3.2-.9 6.7-.6 9.6.9M8 13c2.6-.7 5.5-.5 7.9.8M8.7 16c2-.5 4.2-.3 6 .6" fill="none" stroke="#111" stroke-width="1.8" stroke-linecap="round"/></svg>' };
    }
    return { cls: 'sc-icon-box dark', text: (sc.name || '?').charAt(0).toUpperCase() };
  }

  function renderShortcutsHome() {
    var box = document.getElementById('shortcutsHomeGrid');
    empty(box);
    for (var i = 0; i < state.shortcuts.length; i++) {
      var sc = state.shortcuts[i];
      var href = sanitizeUrl(sc.url);
      if (!href) continue;
      var a = el('a', 'shortcut-tile');
      a.href = href; a.target = '_blank'; a.rel = 'noopener noreferrer';
      var ic = getShortcutIconHtml(sc);
      var bi = el('span', ic.cls, ic.text || '');
      if (ic.svg) bi.innerHTML = ic.svg;
      a.appendChild(bi);
      a.appendChild(el('span', 'sc-label', sc.name));
      box.appendChild(a);
    }
    var addBtn = el('button', 'shortcut-tile');
    addBtn.type = 'button';
    addBtn.appendChild(el('span', 'sc-icon-box plus', '+'));
    addBtn.appendChild(el('span', 'sc-label', 'Ekle'));
    addBtn.addEventListener('click', function () { renderShortcutsManage(); openModal('modalShortcuts'); });
    box.appendChild(addBtn);
  }

  function renderShortcutsManage() {
    var list = document.getElementById('scManageList');
    empty(list);
    for (var i = 0; i < state.shortcuts.length; i++) {
      var sc = state.shortcuts[i];
      var row = el('div', 'list-item');
      var m = el('div', 'list-item-main');
      m.appendChild(el('div', '', sc.name));
      m.appendChild(el('div', 'list-item-sub', sc.url));
      var del = el('button', 'pill-btn glass xs', 'Sil');
      del.type = 'button';
      (function (id) {
        del.addEventListener('click', function () {
          var next = [];
          for (var j = 0; j < state.shortcuts.length; j++) { if (state.shortcuts[j].id !== id) next.push(state.shortcuts[j]); }
          state.shortcuts = next; saveState(); renderShortcutsManage(); renderShortcutsHome();
        });
      })(sc.id);
      row.appendChild(m); row.appendChild(del); list.appendChild(row);
    }
  }

  /* ==================== PROGRAM & ÇANTA MODALLARI ==================== */
  function renderScheduleModal() {
    var tabs = document.getElementById('schedDayTabs');
    empty(tabs);
    for (var i = 0; i < 5; i++) {
      var d = WEEKDAYS_MON[i];
      var chip = el('button', 'f-chip' + (schedSelectedDay === d.idx ? ' active' : ''), d.name);
      chip.type = 'button';
      (function (idx) { chip.addEventListener('click', function () { schedSelectedDay = idx; renderScheduleModal(); }); })(d.idx);
      tabs.appendChild(chip);
    }
    var list = document.getElementById('schedModalList');
    empty(list);
    var lessons = getLessonsForDay(schedSelectedDay);
    if (!lessons.length) { list.appendChild(el('div', 'empty-msg', 'Bu gün için ders eklenmemiş.')); return; }
    for (i = 0; i < lessons.length; i++) {
      var ls = lessons[i];
      var row = el('div', 'list-item');
      var m = el('div', 'list-item-main');
      m.appendChild(el('div', '', ls.subject));
      m.appendChild(el('div', 'list-item-sub', ls.start + ' – ' + ls.end));
      var del = el('button', 'pill-btn glass xs', 'Sil');
      del.type = 'button';
      (function (id) {
        del.addEventListener('click', function () {
          var next = [];
          for (var j = 0; j < state.schedule.length; j++) { if (state.schedule[j].id !== id) next.push(state.schedule[j]); }
          state.schedule = next; saveState(); renderScheduleModal(); renderSchoolStatusCard();
        });
      })(ls.id);
      row.appendChild(m); row.appendChild(del); list.appendChild(row);
    }
  }

  function renderBagModal() {
    var target = findNextSchoolDay(new Date().getDay());
    var bookList = document.getElementById('bagBookList');
    empty(bookList);
    if (target) {
      document.getElementById('bagSubtitle').textContent = (target.step === 1 ? 'Yarının' : DAYS_TR[target.dayIdx]) + ' derslerine göre kitap/defter kontrolün:';
      var seen = {};
      for (var i = 0; i < target.lessons.length; i++) {
        var sub = target.lessons[i].subject;
        if (seen[sub]) continue;
        seen[sub] = true;
        var key = target.dayIdx + '_' + sub;
        var isChk = !!state.bagBooksChecked[key];
        var row = el('div', 'list-item');
        var lbl = el('label', 'check-line' + (isChk ? ' checked' : ''));
        var cb = el('input', ''); cb.type = 'checkbox'; cb.checked = isChk;
        (function (k, labelNode) {
          cb.addEventListener('change', function () {
            state.bagBooksChecked[k] = this.checked;
            if (this.checked) labelNode.classList.add('checked'); else labelNode.classList.remove('checked');
            saveState();
          });
        })(key, lbl);
        lbl.appendChild(cb); lbl.appendChild(el('span', '', sub + ' Kitap & Defter'));
        row.appendChild(lbl); bookList.appendChild(row);
      }
    } else {
      bookList.appendChild(el('div', 'empty-msg', 'Önce programına ders ekleyebilirsin.'));
    }

    var itemList = document.getElementById('bagItemList');
    empty(itemList);
    for (i = 0; i < state.bagItems.length; i++) {
      var it = state.bagItems[i];
      var ir = el('div', 'list-item');
      var il = el('label', 'check-line' + (it.checked ? ' checked' : ''));
      var icb = el('input', ''); icb.type = 'checkbox'; icb.checked = !!it.checked;
      (function (itemObj, lNode) {
        icb.addEventListener('change', function () {
          itemObj.checked = this.checked;
          if (this.checked) lNode.classList.add('checked'); else lNode.classList.remove('checked');
          saveState();
        });
      })(it, il);
      il.appendChild(icb); il.appendChild(el('span', '', it.label));
      var del = el('button', 'pill-btn glass xs', 'Sil'); del.type = 'button';
      (function (id) {
        del.addEventListener('click', function () {
          var next = [];
          for (var j = 0; j < state.bagItems.length; j++) { if (state.bagItems[j].id !== id) next.push(state.bagItems[j]); }
          state.bagItems = next; saveState(); renderBagModal();
        });
      })(it.id);
      ir.appendChild(il); ir.appendChild(del); itemList.appendChild(ir);
    }
  }

  /* ==================== MODLAR ==================== */
  function openSchoolMode() {
    var todayList = document.getElementById('smTodayList');
    var tasksList = document.getElementById('smTasksList');
    empty(todayList); empty(tasksList);
    var lessons = getLessonsForDay(new Date().getDay());
    if (!lessons.length) todayList.appendChild(el('div', 'empty-msg', 'Bugün ders yok.'));
    for (var i = 0; i < lessons.length; i++) {
      var li = el('div', 'list-item');
      li.appendChild(el('span', '', lessons[i].subject));
      li.appendChild(el('span', 'list-item-sub', lessons[i].start + ' – ' + lessons[i].end));
      todayList.appendChild(li);
    }
    var openCnt = 0;
    for (i = 0; i < state.tasks.length; i++) {
      if (state.tasks[i].done) continue;
      openCnt++;
      var ti = el('div', 'list-item');
      ti.appendChild(el('span', '', state.tasks[i].text));
      if (state.tasks[i].dueDate) ti.appendChild(el('span', 'list-item-sub', formatShortDate(state.tasks[i].dueDate)));
      tasksList.appendChild(ti);
    }
    if (!openCnt) tasksList.appendChild(el('div', 'empty-msg', 'Açık görev yok 🎉'));
    updateClock(true);
    document.getElementById('schoolModeOverlay').classList.add('open');
  }

  function syncSleepUI() {
    var ov = document.getElementById('sleepOverlay');
    ov.classList.remove('tone-white', 'tone-red', 'lvl-bright', 'lvl-dim', 'lvl-ultra');
    ov.classList.add(state.sleepTone === 'red' ? 'tone-red' : 'tone-white');
    ov.classList.add('lvl-' + state.sleepLevel);
    document.getElementById('btnSleepTone').textContent = state.sleepTone === 'red' ? 'Renk: Kırmızı' : 'Renk: Beyaz';
    document.getElementById('btnSleepDim').textContent = 'Işık: ' + (state.sleepLevel === 'bright' ? 'Normal' : (state.sleepLevel === 'ultra' ? 'Çok Kısık' : 'Kısık'));
  }

  function openStandby() {
    var listEl = document.getElementById('standbySideList');
    empty(listEl);
    var open = 0;
    for (var i = 0; i < state.tasks.length && open < 3; i++) {
      if (!state.tasks[i].done) { listEl.appendChild(el('div', '', '• ' + state.tasks[i].text)); open++; }
    }
    var nxt = findNextSchoolDay(new Date().getDay());
    if (nxt) listEl.appendChild(el('div', '', '• ' + (nxt.step === 1 ? 'Yarın ' : DAYS_TR[nxt.dayIdx] + ' ') + nxt.lessons[0].start + ': ' + nxt.lessons[0].subject));
    if (!open && !nxt) listEl.appendChild(el('div', '', 'Her şey tamam, iyi dinlenmeler.'));
    updateClock(true);
    document.getElementById('standbyOverlay').classList.add('open');
  }

  /* ==================== SAYFA GEÇİŞLERİ ==================== */
  function switchView(v) {
    activeView = v;
    var pages = document.querySelectorAll('.view-page');
    for (var i = 0; i < pages.length; i++) {
      if (pages[i].getAttribute('data-view') === v) pages[i].classList.add('active');
      else pages[i].classList.remove('active');
    }
    var dockBtns = document.querySelectorAll('#bottomDock .dock-item');
    for (i = 0; i < dockBtns.length; i++) {
      if (dockBtns[i].getAttribute('data-view') === v) dockBtns[i].classList.add('active');
      else dockBtns[i].classList.remove('active');
    }
    window.scrollTo(0, 0);
    if (v === 'calendar') renderFullCalendar();
    else if (v === 'clock') updateClock(true);
  }

  function renderAll() {
    renderWeatherUI();
    renderSchoolStatusCard();
    renderHomeTasks();
    renderMiniCalendar();
    renderShortcutsHome();
    document.getElementById('homeQuickNote').value = state.quickNote || '';
    if (activeView === 'calendar') renderFullCalendar();
  }

  function addQuickTask() {
    var inp = document.getElementById('quickTaskInput');
    var txt = trimStr(inp.value);
    if (!txt) return;
    state.tasks.unshift({ id: uid('tsk'), text: txt, done: false, dueDate: document.getElementById('quickTaskDue').value || '' });
    inp.value = '';
    saveState(); renderTasksModal(); renderAll(); showToast('Görev eklendi.');
  }

  function bindEvents() {
    document.addEventListener('click', function (e) {
      var cls = findAttr(e.target, 'data-close');
      if (cls) { closeModal(cls.getAttribute('data-close')); return; }
      var nav = findAttr(e.target, 'data-view');
      if (nav) { switchView(nav.getAttribute('data-view')); return; }
      var preset = findAttr(e.target, 'data-preset');
      if (preset) {
        state.wallpaper.mode = 'preset';
        state.wallpaper.preset = preset.getAttribute('data-preset');
        saveState(); applyWallpaper(); showToast('Arka plan güncellendi.');
      }
    });

    var mBgs = document.querySelectorAll('.modal-bg');
    for (var i = 0; i < mBgs.length; i++) {
      (function (m) { m.addEventListener('click', function (e) { if (e.target === m) m.classList.remove('open'); }); })(mBgs[i]);
    }

    document.getElementById('modeEvdeyim').addEventListener('click', function () { switchView('home'); showToast('Normal Mod aktif.'); });
    document.getElementById('modeOkul').addEventListener('click', openSchoolMode);
    document.getElementById('btnSmExit').addEventListener('click', function () { document.getElementById('schoolModeOverlay').classList.remove('open'); });
    document.getElementById('btnSmBagCheck').addEventListener('click', function () { renderBagModal(); openModal('modalBag'); });
    document.getElementById('modeUyku').addEventListener('click', function () { syncSleepUI(); updateClock(true); document.getElementById('sleepOverlay').classList.add('open'); });
    document.getElementById('btnBigClockSleep').addEventListener('click', function () { syncSleepUI(); updateClock(true); document.getElementById('sleepOverlay').classList.add('open'); });
    document.getElementById('btnSleepExit').addEventListener('click', function () { document.getElementById('sleepOverlay').classList.remove('open'); });
    document.getElementById('btnSleepTone').addEventListener('click', function () { state.sleepTone = state.sleepTone === 'red' ? 'white' : 'red'; saveState(); syncSleepUI(); });
    document.getElementById('btnSleepDim').addEventListener('click', function () { state.sleepLevel = state.sleepLevel === 'bright' ? 'dim' : (state.sleepLevel === 'dim' ? 'ultra' : 'bright'); saveState(); syncSleepUI(); });
    document.getElementById('modeStandBy').addEventListener('click', openStandby);
    document.getElementById('btnBigClockStandby').addEventListener('click', openStandby);
    document.getElementById('btnStandbyExit').addEventListener('click', function () { document.getElementById('standbyOverlay').classList.remove('open'); });

    document.getElementById('btnWeatherRefresh').addEventListener('click', function () { fetchWeather(true); });
    document.getElementById('btnTasksAll').addEventListener('click', function () { renderTasksModal(); openModal('modalTasks'); });
    document.getElementById('btnTasksAddHome').addEventListener('click', function () { renderTasksModal(); openModal('modalTasks'); document.getElementById('quickTaskInput').focus(); });
    document.getElementById('btnQuickTaskSave').addEventListener('click', addQuickTask);
    document.getElementById('quickTaskInput').addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.keyCode === 13) addQuickTask(); });
    document.getElementById('modalTaskFilters').addEventListener('click', function (e) {
      var b = findAttr(e.target, 'data-tfilter'); if (!b) return;
      taskModalFilter = b.getAttribute('data-tfilter'); renderTasksModal();
    });
    document.getElementById('btnClearDoneTasks').addEventListener('click', function () {
      var next = [];
      for (var j = 0; j < state.tasks.length; j++) { if (!state.tasks[j].done) next.push(state.tasks[j]); }
      state.tasks = next; saveState(); renderTasksModal(); renderAll(); showToast('Tamamlananlar silindi.');
    });

    document.getElementById('btnMiniCalPrev').addEventListener('click', function () { weekOffset--; renderMiniCalendar(); });
    document.getElementById('btnMiniCalNext').addEventListener('click', function () { weekOffset++; renderMiniCalendar(); });
    document.getElementById('btnCalPrevMonth').addEventListener('click', function () { calMonth--; if (calMonth < 0) { calMonth = 11; calYear--; } renderFullCalendar(); });
    document.getElementById('btnCalNextMonth').addEventListener('click', function () { calMonth++; if (calMonth > 11) { calMonth = 0; calYear++; } renderFullCalendar(); });
    document.getElementById('btnCalToday').addEventListener('click', function () { var n = new Date(); calYear = n.getFullYear(); calMonth = n.getMonth(); calSelectedIso = todayIso(); renderFullCalendar(); });
    document.getElementById('btnCalSaveNote').addEventListener('click', function () {
      var sd = parseIso(calSelectedIso); if (!sd) return;
      var k = dayKey(sd.getFullYear(), sd.getMonth(), sd.getDate());
      var txt = trimStr(document.getElementById('calDayNoteInput').value);
      if (txt) state.dayNotes[k] = txt; else delete state.dayNotes[k];
      saveState(); renderFullCalendar(); renderMiniCalendar(); showToast(txt ? 'Gün notu kaydedildi.' : 'Not silindi.');
    });
    document.getElementById('btnCalDelNote').addEventListener('click', function () {
      var sd = parseIso(calSelectedIso); if (!sd) return;
      delete state.dayNotes[dayKey(sd.getFullYear(), sd.getMonth(), sd.getDate())];
      document.getElementById('calDayNoteInput').value = '';
      saveState(); renderFullCalendar(); renderMiniCalendar(); showToast('Not silindi.');
    });
    document.getElementById('btnCalAddTask').addEventListener('click', function () {
      document.getElementById('quickTaskDue').value = calSelectedIso; renderTasksModal(); openModal('modalTasks');
    });

    document.getElementById('btnEditSchedule').addEventListener('click', function () { renderScheduleModal(); openModal('modalSchedule'); });
    document.getElementById('btnOpenScheduleFromStatus').addEventListener('click', function () { renderScheduleModal(); openModal('modalSchedule'); });
    document.getElementById('btnAddLesson').addEventListener('click', function () {
      var s = trimStr(document.getElementById('schedSubInput').value); if (!s) return;
      state.schedule.push({ id: uid('sch'), day: schedSelectedDay, subject: s, start: document.getElementById('schedStartInput').value || '08:30', end: document.getElementById('schedEndInput').value || '09:20' });
      document.getElementById('schedSubInput').value = ''; saveState(); renderScheduleModal(); renderSchoolStatusCard(); showToast('Ders eklendi.');
    });
    document.getElementById('btnResetSampleSched').addEventListener('click', function () {
      state.schedule = makeSampleSchedule(); saveState(); renderScheduleModal(); renderSchoolStatusCard(); showToast('Örnek program yüklendi.');
    });

    document.getElementById('btnBagCheck').addEventListener('click', function () { renderBagModal(); openModal('modalBag'); });
    document.getElementById('btnAddBagItem').addEventListener('click', function () {
      var lbl = trimStr(document.getElementById('bagNewItemInput').value); if (!lbl) return;
      state.bagItems.push({ id: uid('bag'), label: lbl, checked: false });
      document.getElementById('bagNewItemInput').value = ''; saveState(); renderBagModal();
    });
    document.getElementById('btnResetBagChecks').addEventListener('click', function () {
      state.bagBooksChecked = {};
      for (var j = 0; j < state.bagItems.length; j++) state.bagItems[j].checked = false;
      saveState(); renderBagModal(); showToast('İşaretler sıfırlandı.');
    });

    document.getElementById('btnShortcutsManage').addEventListener('click', function () { renderShortcutsManage(); openModal('modalShortcuts'); });
    document.getElementById('btnScAdd').addEventListener('click', function () {
      var n = trimStr(document.getElementById('scNameInput').value);
      var u = sanitizeUrl(document.getElementById('scUrlInput').value);
      if (!n || !u) { showToast('Geçerli ad ve adres gir.'); return; }
      state.shortcuts.push({ id: uid('sc'), name: n, url: u });
      document.getElementById('scNameInput').value = ''; document.getElementById('scUrlInput').value = '';
      saveState(); renderShortcutsManage(); renderShortcutsHome(); showToast('Kısayol eklendi.');
    });

    var noteTimer = null;
    document.getElementById('homeQuickNote').addEventListener('input', function (e) {
      document.getElementById('quickNoteState').textContent = 'YAZILIYOR...';
      if (noteTimer) clearTimeout(noteTimer);
      var val = e.target.value;
      noteTimer = setTimeout(function () {
        state.quickNote = val; saveState();
        document.getElementById('quickNoteState').textContent = 'KAYDEDİLDİ ✓';
      }, 280);
    });
    document.getElementById('btnClearQuickNote').addEventListener('click', function () {
      state.quickNote = ''; document.getElementById('homeQuickNote').value = '';
      saveState(); document.getElementById('quickNoteState').textContent = 'TEMİZLENDİ';
    });

    document.getElementById('wallpaperFileInput').addEventListener('change', function (e) {
      var f = e.target.files && e.target.files[0]; if (f) resizeAndSaveWallpaper(f); e.target.value = '';
    });
    document.getElementById('btnApplyWallUrl').addEventListener('click', function () {
      var u = sanitizeUrl(document.getElementById('wallpaperUrlInput').value);
      if (!u) { showToast('Geçerli bir görsel bağlantısı gir.'); return; }
      state.wallpaper.mode = 'url'; state.wallpaper.url = u;
      saveState(); applyWallpaper(); showToast('Görsel linki uygulandı.');
    });
    document.getElementById('wallDimRange').addEventListener('input', function (e) {
      state.wallpaper.dim = parseInt(e.target.value, 10) || 0;
      document.getElementById('wallDimLabel').textContent = '%' + state.wallpaper.dim;
      document.getElementById('bgDimOverlay').style.backgroundColor = 'rgba(5, 4, 10, ' + (state.wallpaper.dim / 100) + ')';
      saveState();
    });
    document.getElementById('wallFitSelect').addEventListener('change', function (e) { state.wallpaper.fit = e.target.value; saveState(); applyWallpaper(); });
    document.getElementById('btnResetWall').addEventListener('click', function () {
      try { localStorage.removeItem(WALL_KEY); } catch (e) {}
      state.wallpaper.mode = 'preset'; state.wallpaper.preset = 'moon'; state.wallpaper.url = ''; state.wallpaper.dim = 5;
      saveState(); applyWallpaper(); showToast('Varsayılan ay ışığına dönüldü.');
    });

    document.getElementById('settingUserName').addEventListener('input', function (e) { state.userName = e.target.value; saveState(); updateClock(true); });
    document.getElementById('btnApplyCity').addEventListener('click', updateCityAndFetch);
    document.getElementById('btnSaveManualWeather').addEventListener('click', function () {
      var t = trimStr(document.getElementById('settingManualTemp').value);
      var c = trimStr(document.getElementById('settingManualCond').value);
      if (t) state.weather.temp = t; if (c) state.weather.cond = c;
      saveState(); renderWeatherUI(); showToast('Hava bilgisi kaydedildi.');
    });
    document.getElementById('settingGlassMode').addEventListener('change', function (e) { state.glassMode = e.target.value; saveState(); applyVisualSettings(); });
    document.getElementById('btnToggleNight').addEventListener('click', function () {
      state.nightFilter.enabled = !state.nightFilter.enabled;
      if (state.nightFilter.enabled && !state.nightFilter.opacity) state.nightFilter.opacity = 40;
      saveState(); applyNightFilter();
    });
    document.getElementById('settingNightTone').addEventListener('change', function (e) { state.nightFilter.tone = e.target.value; saveState(); applyNightFilter(); });
    document.getElementById('settingNightOpacity').addEventListener('input', function (e) {
      var v = parseInt(e.target.value, 10) || 0; state.nightFilter.opacity = v; state.nightFilter.enabled = v > 0; saveState(); applyNightFilter();
    });

    document.getElementById('btnExportBackup').addEventListener('click', function () {
      try {
        var blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
        var url = URL.createObjectURL(blob);
        var a = document.createElement('a'); a.href = url; a.download = 'arda-home-yedek-' + todayIso() + '.json';
        document.body.appendChild(a); a.click(); document.body.removeChild(a);
        setTimeout(function () { URL.revokeObjectURL(url); }, 800); showToast('Yedek indirildi.');
      } catch (e) { showToast('Yedek oluşturulamadı.'); }
    });
    document.getElementById('btnImportBackup').addEventListener('click', function () { document.getElementById('importFileInput').click(); });
    document.getElementById('importFileInput').addEventListener('change', function (e) {
      var f = e.target.files && e.target.files[0]; if (!f) return;
      var rd = new FileReader();
      rd.onload = function (ev) {
        try {
          var p = JSON.parse(ev.target.result);
          if (p && typeof p === 'object') {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(p));
            state = loadState(); applyVisualSettings(); applyWallpaper(); applyNightFilter(); renderAll();
            showToast('Yedek yüklendi.');
          }
        } catch (err) { showToast('Geçersiz dosya.'); }
      };
      rd.readAsText(f); e.target.value = '';
    });
    document.getElementById('btnResetAll').addEventListener('click', function () {
      if (confirm('Tüm ayar, program, görev ve duvar kağıdı sıfırlansın mı?')) {
        localStorage.removeItem(STORAGE_KEY); localStorage.removeItem(WALL_KEY);
        state = defaultState(); applyVisualSettings(); applyWallpaper(); applyNightFilter(); renderAll();
        showToast('Tüm veriler sıfırlandı.');
      }
    });

    window.addEventListener('online', updateOnlineUI);
    window.addEventListener('offline', updateOnlineUI);
    document.addEventListener('visibilitychange', function () {
      if (document.hidden) { if (secTimer) { clearInterval(secTimer); secTimer = null; } }
      else { updateClock(true); startTimer(); }
    });
  }

  function startTimer() {
    if (secTimer) clearInterval(secTimer);
    secTimer = setInterval(function () { updateClock(false); }, 1000);
  }

  applyVisualSettings();
  applyWallpaper();
  applyNightFilter();
  updateOnlineUI();
  initBattery();
  renderAll();
  updateClock(true);
  bindEvents();
  startTimer();
  fetchWeather(false);

  if ('serviceWorker' in navigator) {
    var reg = function () {
      var pr = navigator.serviceWorker.register('./sw.js');
      if (pr && pr.then) pr.then(null, function () {});
    };
    if (document.readyState === 'complete') reg();
    else window.addEventListener('load', reg);
  }
})();
