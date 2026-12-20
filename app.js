(function () {
  var SETTINGS_KEY = 'ardaHomeSettings_v4';
  var LEGACY_KEYS = ['ardaHomeSettings_v3', 'ardaHomeSettings_v2'];

  var MONTHS_TR = [
    'Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran',
    'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık'
  ];

  var DAYS_TR = [
    'Pazar', 'Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi'
  ];

  var WIDGET_META = {
    greeting:     { title: 'Akıllı Karşılama',       desc: 'Vakte göre karşılama mesajı' },
    clock:        { title: 'Saat & Saniye',          desc: 'Saniyeli büyük saat ve tarih kartı' },
    school:       { title: 'Okul Modu',              desc: 'Güç tasarruflu siyah ekran modu' },
    sleep:        { title: 'Uyku Modu',              desc: 'Kısık gece başucu saati' },
    deviceStatus: { title: 'Pil & Bağlantı',         desc: 'Batarya yüzdesi ve internet durumu' },
    period:       { title: 'Vakit Çizelgesi',        desc: 'Sabah / Öğle / Akşam / Gece akışı' },
    todo:         { title: 'Yapılacaklar (To-Do)',   desc: 'Hafif ve kalıcı görev listesi' },
    shortcuts:    { title: 'Özel Kısayollar',        desc: 'İstediğin site veya uygulama linkleri' },
    miniCalendar: { title: 'Mini Takvim',            desc: 'Aylık görünüm ve not işaretleri' },
    quickNote:    { title: 'Hızlı Not',              desc: 'Otomatik kaydedilen kısa not alanı' },
    nightFilter:  { title: 'Gece Loş Ekran Filtresi', desc: 'Koyu / sıcak ekran karartma katmanı' }
  };

  var PAGE_META = {
    pageHome:     'Ana',
    pageCalendar: 'Takvim',
    pageClock:    'Saat'
  };

  var DEFAULT_WIDGET_ORDER = [
    'greeting', 'clock',
    'school', 'sleep', 'deviceStatus', 'period',
    'todo', 'shortcuts',
    'miniCalendar', 'quickNote',
    'nightFilter'
  ];

  var DEFAULT_PAGE_ORDER = ['pageHome', 'pageCalendar', 'pageClock'];

  var DEFAULT_SHORTCUTS = [
    { id: 'sc_1', name: 'Google', url: 'https://www.google.com' },
    { id: 'sc_2', name: 'YouTube', url: 'https://www.youtube.com' }
  ];

  var DEFAULT_SETTINGS = {
    userName: 'Arda',
    theme: 'dark',
    glassMode: 'lite',
    schoolMode: false,
    schoolSince: '',
    schoolDim: false,
    sleepMode: false,
    sleepTone: 'white',
    sleepLevel: 'dim',
    quickNote: '',
    dayNotes: {},
    todos: [],
    shortcuts: DEFAULT_SHORTCUTS,
    nightFilter: {
      enabled: false,
      opacity: 40,
      tone: 'dark'
    },
    widgetOrder: DEFAULT_WIDGET_ORDER.slice(),
    widgetVisible: {
      greeting: true,
      clock: true,
      school: true,
      sleep: true,
      deviceStatus: true,
      period: true,
      todo: true,
      shortcuts: true,
      miniCalendar: true,
      quickNote: true,
      nightFilter: true
    },
    widgetSize: {
      greeting: 2,
      clock: 2,
      school: 1,
      sleep: 1,
      deviceStatus: 1,
      period: 1,
      todo: 2,
      shortcuts: 2,
      miniCalendar: 2,
      quickNote: 2,
      nightFilter: 4
    },
    pageOrder: DEFAULT_PAGE_ORDER.slice(),
    pageVisible: {
      pageHome: true,
      pageCalendar: true,
      pageClock: true
    }
  };

  var BURN_IN_SHIFTS = [
    [0, 0], [6, -5], [-5, 6], [5, 5], [-6, -4]
  ];

  function safePromise(p) {
    if (p && typeof p.then === 'function') {
      p.then(null, function () {});
    }
  }

  function clone(obj) {
    return JSON.parse(JSON.stringify(obj));
  }

  function pad2(n) {
    return n < 10 ? '0' + n : '' + n;
  }

  function getDateKey(y, m, d) {
    return y + '-' + (m + 1) + '-' + d;
  }

  function hasClass(el, cls) {
    return !!(el && el.classList && el.classList.contains(cls));
  }

  function findAncestorByAttr(el, attr) {
    while (el && el !== document) {
      if (el.getAttribute && el.getAttribute(attr)) return el;
      el = el.parentNode;
    }
    return null;
  }

  function findAncestorByClass(el, cls, stopAt) {
    while (el && el !== stopAt && el !== document) {
      if (hasClass(el, cls)) return el;
      el = el.parentNode;
    }
    if (el === stopAt && hasClass(el, cls)) return el;
    return null;
  }

  function isInteractiveControl(el, stopAt) {
    while (el && el !== stopAt && el !== document) {
      var tag = el.tagName ? el.tagName.toUpperCase() : '';
      if (tag === 'BUTTON' || tag === 'A' || tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || tag === 'LABEL') {
        return true;
      }
      if (hasClass(el, 'tile-edit-controls')) return true;
      el = el.parentNode;
    }
    return false;
  }

  function sanitizeUrl(raw) {
    var val = (raw || '').trim();
    if (!val) return '';
    var lower = val.toLowerCase();
    if (lower.indexOf('javascript:') === 0 || lower.indexOf('data:') === 0 || lower.indexOf('vbscript:') === 0) {
      return '';
    }
    if (val.indexOf(':') === -1) {
      return 'https://' + val;
    }
    return val;
  }

  function loadSettings() {
    var base = clone(DEFAULT_SETTINGS);
    try {
      var raw = localStorage.getItem(SETTINGS_KEY);
      if (!raw) {
        for (var li = 0; li < LEGACY_KEYS.length; li++) {
          var oldRaw = localStorage.getItem(LEGACY_KEYS[li]);
          if (oldRaw) {
            var oldS = JSON.parse(oldRaw);
            if (typeof oldS.userName === 'string') base.userName = oldS.userName;
            if (oldS.theme === 'dark' || oldS.theme === 'light') base.theme = oldS.theme;
            if (oldS.glassMode === 'lite' || oldS.glassMode === 'blur') base.glassMode = oldS.glassMode;
            if (typeof oldS.quickNote === 'string') base.quickNote = oldS.quickNote;
            if (oldS.dayNotes && typeof oldS.dayNotes === 'object') base.dayNotes = oldS.dayNotes;
            if (oldS.todos && oldS.todos.length >= 0) base.todos = oldS.todos;
            if (oldS.shortcuts && oldS.shortcuts.length >= 0) base.shortcuts = oldS.shortcuts;
            if (oldS.nightFilter && typeof oldS.nightFilter === 'object') {
              base.nightFilter.enabled = !!oldS.nightFilter.enabled;
              if (typeof oldS.nightFilter.opacity === 'number') {
                base.nightFilter.opacity = Math.max(0, Math.min(80, oldS.nightFilter.opacity));
              }
              if (oldS.nightFilter.tone === 'dark' || oldS.nightFilter.tone === 'warm') {
                base.nightFilter.tone = oldS.nightFilter.tone;
              }
            }
            break;
          }
        }
        return base;
      }

      var s = JSON.parse(raw);
      if (typeof s.userName === 'string') base.userName = s.userName;
      if (s.theme === 'dark' || s.theme === 'light') base.theme = s.theme;
      if (s.glassMode === 'lite' || s.glassMode === 'blur') base.glassMode = s.glassMode;
      if (typeof s.schoolMode === 'boolean') base.schoolMode = s.schoolMode;
      if (typeof s.schoolSince === 'string') base.schoolSince = s.schoolSince;
      if (typeof s.schoolDim === 'boolean') base.schoolDim = s.schoolDim;
      if (typeof s.sleepMode === 'boolean') base.sleepMode = s.sleepMode;
      if (s.sleepTone === 'white' || s.sleepTone === 'red') base.sleepTone = s.sleepTone;
      if (s.sleepLevel === 'bright' || s.sleepLevel === 'dim' || s.sleepLevel === 'ultra') base.sleepLevel = s.sleepLevel;
      if (base.sleepMode) base.schoolMode = false;

      if (typeof s.quickNote === 'string') base.quickNote = s.quickNote;
      if (s.dayNotes && typeof s.dayNotes === 'object') base.dayNotes = s.dayNotes;
      if (s.todos && s.todos.length >= 0) base.todos = s.todos;
      if (s.shortcuts && s.shortcuts.length >= 0) base.shortcuts = s.shortcuts;

      if (s.nightFilter && typeof s.nightFilter === 'object') {
        base.nightFilter.enabled = !!s.nightFilter.enabled;
        if (typeof s.nightFilter.opacity === 'number') {
          base.nightFilter.opacity = Math.max(0, Math.min(80, s.nightFilter.opacity));
        }
        if (s.nightFilter.tone === 'dark' || s.nightFilter.tone === 'warm') {
          base.nightFilter.tone = s.nightFilter.tone;
        }
      }

      var k, i;
      if (s.widgetOrder && s.widgetOrder.length) {
        var mergedOrder = [];
        for (i = 0; i < s.widgetOrder.length; i++) {
          if (WIDGET_META[s.widgetOrder[i]] && mergedOrder.indexOf(s.widgetOrder[i]) === -1) {
            mergedOrder.push(s.widgetOrder[i]);
          }
        }
        for (i = 0; i < DEFAULT_WIDGET_ORDER.length; i++) {
          if (mergedOrder.indexOf(DEFAULT_WIDGET_ORDER[i]) === -1) {
            mergedOrder.push(DEFAULT_WIDGET_ORDER[i]);
          }
        }
        base.widgetOrder = mergedOrder;
      }

      if (s.widgetVisible) {
        for (k in base.widgetVisible) {
          if (typeof s.widgetVisible[k] === 'boolean') base.widgetVisible[k] = s.widgetVisible[k];
        }
      }
      if (s.widgetSize) {
        for (k in base.widgetSize) {
          if (s.widgetSize[k] === 1 || s.widgetSize[k] === 2 || s.widgetSize[k] === 4) {
            base.widgetSize[k] = s.widgetSize[k];
          }
        }
      }

      if (s.pageOrder && s.pageOrder.length) {
        var pOrder = [];
        for (i = 0; i < s.pageOrder.length; i++) {
          if (PAGE_META[s.pageOrder[i]] && pOrder.indexOf(s.pageOrder[i]) === -1) {
            pOrder.push(s.pageOrder[i]);
          }
        }
        for (i = 0; i < DEFAULT_PAGE_ORDER.length; i++) {
          if (pOrder.indexOf(DEFAULT_PAGE_ORDER[i]) === -1) pOrder.push(DEFAULT_PAGE_ORDER[i]);
        }
        base.pageOrder = pOrder;
      }
      if (s.pageVisible) {
        for (k in base.pageVisible) {
          if (typeof s.pageVisible[k] === 'boolean') base.pageVisible[k] = s.pageVisible[k];
        }
        base.pageVisible.pageHome = true;
      }
    } catch (e) {}
    return base;
  }

  function saveSettings() {
    try {
      localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
    } catch (e) {}
  }

  function getGreetingInfo(now) {
    var h = now.getHours();
    var name = (settings.userName || 'Arda').trim() || 'Arda';
    if (h >= 5 && h < 11) {
      return { phrase: 'Günaydın ' + name, pill: 'SABAH', slot: 'sabah', next: 'İyi öğlenler (11:00)' };
    }
    if (h >= 11 && h < 14) {
      return { phrase: 'İyi öğlenler ' + name, pill: 'ÖĞLE', slot: 'ogle', next: 'İyi günler (14:00)' };
    }
    if (h >= 14 && h < 17) {
      return { phrase: 'İyi günler ' + name, pill: 'GÜNDÜZ', slot: 'gunduz', next: 'İyi akşamlar (17:00)' };
    }
    if (h >= 17 && h < 23) {
      return { phrase: 'İyi akşamlar ' + name, pill: 'AKŞAM', slot: 'aksam', next: 'Gece modu (23:00)' };
    }
    return { phrase: 'İyi geceler ' + name, pill: 'GECE', slot: 'gece', next: 'Günaydın (05:00)' };
  }

  var settings = loadSettings();
  var nowRef = new Date();
  var viewYear = nowRef.getFullYear();
  var viewMonth = nowRef.getMonth();
  var lastMinuteKey = '';
  var lastDayRendered = nowRef.getDate();
  var selectedDateKey = getDateKey(nowRef.getFullYear(), nowRef.getMonth(), nowRef.getDate());
  var isEditing = false;
  var draggedWidgetId = null;

  var zoomedWidgetId = null;
  var zoomedNode = null;
  var zoomPlaceholder = null;
  var savedPageIdx = 0;

  var secTimer = null;
  var connTimer = null;
  var ecoMinuteTimeout = null;
  var shiftIdx = 0;
  var lastBatteryLabel = '—';

  var elGrid = document.getElementById('dashboardGrid');
  var elPagesContainer = document.getElementById('pagesContainer');
  var elPageTabs = document.getElementById('pageTabs');
  var elNightOverlay = document.getElementById('nightFilterOverlay');
  var elBtnToggleNight = document.getElementById('btnToggleNight');
  var elBtnFullscreen = document.getElementById('btnFullscreen');
  var elQuickNote = document.getElementById('quickNoteInput');
  var elQuickNoteSaved = document.getElementById('quickNoteSaved');
  var elSettingsModal = document.getElementById('settingsModal');
  var elWidgetLibModal = document.getElementById('widgetLibModal');
  var elShortcutModal = document.getElementById('shortcutModal');
  var elZoomOverlay = document.getElementById('widgetZoomOverlay');
  var elZoomHost = document.getElementById('widgetZoomHost');
  var elZoomTitle = document.getElementById('zoomTitle');
  var elBtnZoomJumpCalendar = document.getElementById('btnZoomJumpCalendar');
  var elSchoolOverlay = document.getElementById('schoolOverlay');
  var elSchoolSheet = document.getElementById('schoolSheet');
  var elSleepOverlay = document.getElementById('sleepOverlay');
  var elSleepSheet = document.getElementById('sleepSheet');

  var elHomeSec = document.getElementById('homeSec');
  var elBigSec = document.getElementById('bigSec');

  /* Tema & Cam Performans Modu */
  function applyVisualSettings() {
    document.body.classList.remove('theme-dark', 'theme-light', 'glass-lite', 'glass-blur');
    document.body.classList.add(settings.theme === 'light' ? 'theme-light' : 'theme-dark');
    document.body.classList.add(settings.glassMode === 'blur' ? 'glass-blur' : 'glass-lite');
    document.getElementById('themeSelect').value = settings.theme;
    document.getElementById('glassModeSelect').value = settings.glassMode;
  }

  /* Gece Loş Ekran Filtresi */
  function applyNightFilter() {
    var nf = settings.nightFilter;
    var active = nf.enabled && nf.opacity > 0;
    var alpha = nf.opacity / 100;

    if (active) {
      elNightOverlay.style.backgroundColor = (nf.tone === 'warm')
        ? 'rgba(38, 16, 0, ' + alpha + ')'
        : 'rgba(0, 0, 0, ' + alpha + ')';
      document.getElementById('nightStateChip').textContent = 'AÇIK • %' + nf.opacity;
      document.getElementById('nightStateChip').classList.add('chip-solid');
      document.getElementById('btnNightToggle').textContent = 'Filtreyi Kapat';
      elBtnToggleNight.classList.add('active-edit');
    } else {
      elNightOverlay.style.backgroundColor = 'transparent';
      document.getElementById('nightStateChip').textContent = 'KAPALI';
      document.getElementById('nightStateChip').classList.remove('chip-solid');
      document.getElementById('btnNightToggle').textContent = 'Filtreyi Aç';
      elBtnToggleNight.classList.remove('active-edit');
    }

    document.getElementById('nightOpacityVal').textContent = '%' + nf.opacity;
    document.getElementById('nightOpacityRange').value = nf.opacity;

    if (nf.tone === 'warm') {
      document.getElementById('btnToneWarm').classList.add('active');
      document.getElementById('btnToneDark').classList.remove('active');
    } else {
      document.getElementById('btnToneDark').classList.add('active');
      document.getElementById('btnToneWarm').classList.remove('active');
    }
  }

  function toggleNightFilterQuick() {
    if (!settings.nightFilter.enabled) {
      settings.nightFilter.enabled = true;
      if (settings.nightFilter.opacity === 0) settings.nightFilter.opacity = 40;
    } else {
      settings.nightFilter.enabled = false;
    }
    saveSettings();
    applyNightFilter();
  }

  /* Tam Ekran Durumu */
  function updateFullscreenBtn() {
    var isFs = document.fullscreenElement || document.webkitFullscreenElement;
    if (isFs) {
      elBtnFullscreen.classList.add('active-edit');
      elBtnFullscreen.title = 'Tam Ekrandan Çık';
    } else {
      elBtnFullscreen.classList.remove('active-edit');
      elBtnFullscreen.title = 'Tam Ekran';
    }
  }

  /* Saat + Saniye */
  function updateMinuteFields(now) {
    var tStr = pad2(now.getHours()) + ':' + pad2(now.getMinutes());
    var fullDate = now.getDate() + ' ' + MONTHS_TR[now.getMonth()] + ' ' + now.getFullYear() + ' ' + DAYS_TR[now.getDay()];
    var shortDate = now.getDate() + ' ' + MONTHS_TR[now.getMonth()] + ' ' + DAYS_TR[now.getDay()];

    document.getElementById('schoolClock').textContent = tStr;
    document.getElementById('schoolDate').textContent = fullDate;
    document.getElementById('sleepClock').textContent = tStr;
    document.getElementById('sleepDate').textContent = shortDate;

    if (settings.schoolMode || settings.sleepMode) return;

    var info = getGreetingInfo(now);
    var todayNote = settings.dayNotes[getDateKey(now.getFullYear(), now.getMonth(), now.getDate())];

    document.getElementById('homeTime').textContent = tStr;
    document.getElementById('homeDate').textContent = shortDate;
    document.getElementById('homePeriodPill').textContent = info.pill;
    document.getElementById('bigTime').textContent = tStr;
    document.getElementById('bigDate').textContent = fullDate;
    document.getElementById('bigGreeting').textContent = info.phrase;
    document.getElementById('bigPeriodPill').textContent = info.pill;

    document.getElementById('ambientPill').textContent = info.pill;
    document.getElementById('ambientGreeting').textContent = info.phrase;
    document.getElementById('ambientSub').textContent = todayNote
      ? ('Bugünün notu: ' + todayNote)
      : (shortDate + ' • Her şey hazır');

    document.getElementById('periodCurrentLabel').textContent = info.pill.charAt(0) + info.pill.slice(1).toLowerCase();
    document.getElementById('periodNextLabel').textContent = 'Sonraki: ' + info.next;
    var slots = document.querySelectorAll('#periodTrack span');
    for (var i = 0; i < slots.length; i++) {
      if (slots[i].getAttribute('data-slot') === info.slot) slots[i].classList.add('current');
      else slots[i].classList.remove('current');
    }

    if (now.getDate() !== lastDayRendered) {
      lastDayRendered = now.getDate();
      renderAllCalendars();
    }
  }

  function updateClock(force) {
    var now = new Date();
    var minKey = now.getFullYear() + '-' + now.getMonth() + '-' + now.getDate() + '-' + now.getHours() + '-' + now.getMinutes();

    if (!settings.schoolMode && !settings.sleepMode) {
      var secText = ':' + pad2(now.getSeconds());
      elHomeSec.textContent = secText;
      elBigSec.textContent = secText;
    }

    if (force || minKey !== lastMinuteKey) {
      lastMinuteKey = minKey;
      updateMinuteFields(now);
      if (settings.sleepMode) {
        shiftIdx = (shiftIdx + 1) % BURN_IN_SHIFTS.length;
        var pos = BURN_IN_SHIFTS[shiftIdx];
        elSleepSheet.style.transform = 'translate(' + pos[0] + 'px,' + pos[1] + 'px)';
      }
    }
  }

  /* Güç Dostu Zamanlayıcı Yönetimi */
  function stopAllTimers() {
    if (secTimer) {
      clearInterval(secTimer);
      secTimer = null;
    }
    if (connTimer) {
      clearInterval(connTimer);
      connTimer = null;
    }
    if (ecoMinuteTimeout) {
      clearTimeout(ecoMinuteTimeout);
      ecoMinuteTimeout = null;
    }
  }

  function scheduleNextEcoMinute() {
    if (ecoMinuteTimeout) clearTimeout(ecoMinuteTimeout);
    var now = new Date();
    var ms = (60 - now.getSeconds()) * 1000 - now.getMilliseconds() + 120;
    if (ms < 500) ms = 1000;
    ecoMinuteTimeout = setTimeout(function () {
      if (document.hidden) return;
      updateClock(true);
      if (settings.schoolMode || settings.sleepMode) {
        scheduleNextEcoMinute();
      }
    }, ms);
  }

  function restartTimers() {
    stopAllTimers();
    if (document.hidden) return;

    if (settings.schoolMode || settings.sleepMode) {
      updateClock(true);
      scheduleNextEcoMinute();
    } else {
      updateClock(true);
      secTimer = setInterval(function () { updateClock(false); }, 1000);
      connTimer = setInterval(updateConnectionStatus, 30000);
    }
  }

  /* Okul & Uyku Modu Görünümleri */
  function getCurrentPageIdx() {
    var w = elPagesContainer.clientWidth || 1;
    return Math.round(elPagesContainer.scrollLeft / w);
  }

  function syncEcoUI() {
    var anyPowerSave = settings.schoolMode || settings.sleepMode;
    if (anyPowerSave) document.body.classList.add('power-save');
    else document.body.classList.remove('power-save');

    if (settings.schoolMode) {
      elSchoolOverlay.classList.add('active');
      document.getElementById('schoolSince').textContent = 'Başlangıç: ' + (settings.schoolSince || '—');
      document.getElementById('schoolBattery').textContent = 'Pil: ' + lastBatteryLabel;
      if (settings.schoolDim) {
        elSchoolSheet.classList.add('dim-extra');
        document.getElementById('btnSchoolDim').textContent = 'Ekstra Karart: Açık';
      } else {
        elSchoolSheet.classList.remove('dim-extra');
        document.getElementById('btnSchoolDim').textContent = 'Ekstra Karart: Kapalı';
      }
    } else {
      elSchoolOverlay.classList.remove('active');
    }

    if (settings.sleepMode) {
      elSleepOverlay.classList.add('active');
      elSleepOverlay.classList.remove('tone-white', 'tone-red', 'level-bright', 'level-dim', 'level-ultra');
      elSleepOverlay.classList.add(settings.sleepTone === 'red' ? 'tone-red' : 'tone-white');
      elSleepOverlay.classList.add('level-' + settings.sleepLevel);

      document.getElementById('btnSleepTone').textContent = settings.sleepTone === 'red'
        ? 'Renk: Kırmızı'
        : 'Renk: Kısık Beyaz';

      var lvlLabel = 'Kısık';
      if (settings.sleepLevel === 'bright') lvlLabel = 'Normal';
      else if (settings.sleepLevel === 'ultra') lvlLabel = 'Çok Kısık';
      document.getElementById('btnSleepDim').textContent = 'Işık: ' + lvlLabel;
    } else {
      elSleepOverlay.classList.remove('active');
    }
  }

  function applySchoolMode(on) {
    if (on) {
      savedPageIdx = getCurrentPageIdx();
      closeWidgetZoom();
      setEditMode(false);
      var now = new Date();
      settings.schoolSince = pad2(now.getHours()) + ':' + pad2(now.getMinutes());
      settings.schoolMode = true;
      settings.sleepMode = false;
    } else {
      settings.schoolMode = false;
      settings.schoolSince = '';
    }
    saveSettings();
    syncEcoUI();
    restartTimers();
    if (!on && !settings.sleepMode) {
      updateConnectionStatus();
      setTimeout(function () { goToPageIndex(savedPageIdx); }, 10);
    }
  }

  function applySleepMode(on) {
    if (on) {
      savedPageIdx = getCurrentPageIdx();
      closeWidgetZoom();
      setEditMode(false);
      settings.sleepMode = true;
      settings.schoolMode = false;
      shiftIdx = 0;
      elSleepSheet.style.transform = 'translate(0px,0px)';
    } else {
      settings.sleepMode = false;
    }
    saveSettings();
    syncEcoUI();
    restartTimers();
    if (!on && !settings.schoolMode) {
      updateConnectionStatus();
      setTimeout(function () { goToPageIndex(savedPageIdx); }, 10);
    }
  }

  /* Herhangi Bir Widget'ı Tam Ekran Açma / Kapatma */
  function openWidgetZoom(id) {
    if (isEditing || settings.schoolMode || settings.sleepMode) return;
    if (!WIDGET_META[id] || id === 'school' || id === 'sleep') return;
    if (zoomedWidgetId === id) return;
    if (zoomedWidgetId) closeWidgetZoom();

    var node = elGrid.querySelector('[data-widget="' + id + '"]');
    if (!node || !node.parentNode) return;

    savedPageIdx = getCurrentPageIdx();
    zoomPlaceholder = document.createComment('zoom-ph');
    node.parentNode.insertBefore(zoomPlaceholder, node);

    zoomedNode = node;
    zoomedWidgetId = id;
    node.classList.add('is-zoomed');
    elZoomHost.appendChild(node);

    elZoomTitle.textContent = WIDGET_META[id].title;
    if (id === 'miniCalendar') elBtnZoomJumpCalendar.classList.add('visible');
    else elBtnZoomJumpCalendar.classList.remove('visible');

    document.body.classList.add('widget-zoomed');
    elZoomOverlay.classList.add('open');
    elZoomOverlay.setAttribute('aria-hidden', 'false');
    if (id === 'clock') updateClock(true);
  }

  function closeWidgetZoom() {
    if (!zoomedNode) return;

    zoomedNode.classList.remove('is-zoomed');
    if (zoomPlaceholder && zoomPlaceholder.parentNode) {
      zoomPlaceholder.parentNode.insertBefore(zoomedNode, zoomPlaceholder);
      zoomPlaceholder.parentNode.removeChild(zoomPlaceholder);
    } else {
      elGrid.appendChild(zoomedNode);
      applyWidgetsLayout();
    }

    zoomedNode = null;
    zoomedWidgetId = null;
    zoomPlaceholder = null;

    elZoomOverlay.classList.remove('open');
    elZoomOverlay.setAttribute('aria-hidden', 'true');
    document.body.classList.remove('widget-zoomed');

    if (!settings.schoolMode && !settings.sleepMode) {
      setTimeout(function () { goToPageIndex(savedPageIdx); }, 10);
    }
  }

  /* To-Do Listesi */
  function renderTodos() {
    var listEl = document.getElementById('todoList');
    listEl.innerHTML = '';

    var doneCount = 0;
    var i;
    for (i = 0; i < settings.todos.length; i++) {
      if (settings.todos[i].done) doneCount++;
    }
    document.getElementById('todoCountChip').textContent = doneCount + '/' + settings.todos.length;

    if (!settings.todos.length) {
      var empty = document.createElement('div');
      empty.className = 'empty-hint';
      empty.textContent = 'Henüz görev yok. Yukarıdan ekleyebilirsin.';
      listEl.appendChild(empty);
      return;
    }

    for (i = 0; i < settings.todos.length; i++) {
      var item = settings.todos[i];
      var row = document.createElement('div');
      row.className = 'todo-item' + (item.done ? ' done' : '');

      var btnCheck = document.createElement('button');
      btnCheck.type = 'button';
      btnCheck.className = 'todo-check';
      btnCheck.textContent = item.done ? '✓' : '';
      btnCheck.setAttribute('aria-label', 'Tamamlandı işaretle');

      var spanText = document.createElement('span');
      spanText.className = 'todo-text';
      spanText.textContent = item.text;

      var btnDel = document.createElement('button');
      btnDel.type = 'button';
      btnDel.className = 'todo-del';
      btnDel.textContent = '×';
      btnDel.setAttribute('aria-label', 'Görevi sil');

      (function (id) {
        btnCheck.addEventListener('click', function () {
          for (var j = 0; j < settings.todos.length; j++) {
            if (settings.todos[j].id === id) {
              settings.todos[j].done = !settings.todos[j].done;
              break;
            }
          }
          saveSettings();
          renderTodos();
        });
        btnDel.addEventListener('click', function () {
          var next = [];
          for (var j = 0; j < settings.todos.length; j++) {
            if (settings.todos[j].id !== id) next.push(settings.todos[j]);
          }
          settings.todos = next;
          saveSettings();
          renderTodos();
        });
      })(item.id);

      row.appendChild(btnCheck);
      row.appendChild(spanText);
      row.appendChild(btnDel);
      listEl.appendChild(row);
    }
  }

  function addTodo() {
    var input = document.getElementById('todoInput');
    var txt = input.value.trim();
    if (!txt) return;
    settings.todos.unshift({
      id: 'td_' + Date.now() + '_' + Math.floor(Math.random() * 1000),
      text: txt,
      done: false
    });
    input.value = '';
    saveSettings();
    renderTodos();
  }

  /* Özel Kısayollar */
  function renderShortcuts() {
    var grid = document.getElementById('shortcutsGrid');
    var manageList = document.getElementById('shortcutManageList');
    grid.innerHTML = '';
    manageList.innerHTML = '';

    if (!settings.shortcuts.length) {
      var emp = document.createElement('div');
      emp.className = 'empty-hint';
      emp.textContent = 'Kısayol yok. "+ Yönet" ile ekle.';
      grid.appendChild(emp);
      return;
    }

    for (var i = 0; i < settings.shortcuts.length; i++) {
      var sc = settings.shortcuts[i];
      var safeHref = sanitizeUrl(sc.url);
      if (!safeHref) continue;

      var a = document.createElement('a');
      a.className = 'shortcut-tile';
      a.href = safeHref;
      if (safeHref.indexOf('http://') === 0 || safeHref.indexOf('https://') === 0) {
        a.target = '_blank';
        a.rel = 'noopener noreferrer';
      }

      var badge = document.createElement('span');
      badge.className = 'shortcut-badge';
      badge.textContent = (sc.name || '?').charAt(0).toUpperCase();

      var lbl = document.createElement('span');
      lbl.className = 'shortcut-label';
      lbl.textContent = sc.name;

      a.appendChild(badge);
      a.appendChild(lbl);
      grid.appendChild(a);

      var mRow = document.createElement('div');
      mRow.className = 'lib-row';
      var mText = document.createElement('div');
      mText.className = 'lib-row-text';
      var mStrong = document.createElement('strong');
      mStrong.textContent = sc.name;
      var mUrl = document.createElement('span');
      mUrl.textContent = sc.url;
      mText.appendChild(mStrong);
      mText.appendChild(mUrl);

      var mDel = document.createElement('button');
      mDel.type = 'button';
      mDel.className = 'liquid-btn';
      mDel.textContent = 'Sil';
      (function (scId) {
        mDel.addEventListener('click', function () {
          var next = [];
          for (var j = 0; j < settings.shortcuts.length; j++) {
            if (settings.shortcuts[j].id !== scId) next.push(settings.shortcuts[j]);
          }
          settings.shortcuts = next;
          saveSettings();
          renderShortcuts();
        });
      })(sc.id);

      mRow.appendChild(mText);
      mRow.appendChild(mDel);
      manageList.appendChild(mRow);
    }
  }

  function addShortcut() {
    var nameInput = document.getElementById('shortcutNameInput');
    var urlInput = document.getElementById('shortcutUrlInput');
    var fb = document.getElementById('shortcutFeedback');
    var name = nameInput.value.trim();
    var cleanUrl = sanitizeUrl(urlInput.value);

    if (!name || !cleanUrl) {
      fb.textContent = 'Geçerli bir ad ve bağlantı gir.';
      return;
    }

    settings.shortcuts.push({
      id: 'sc_' + Date.now() + '_' + Math.floor(Math.random() * 1000),
      name: name,
      url: cleanUrl
    });
    nameInput.value = '';
    urlInput.value = '';
    fb.textContent = 'Kısayol eklendi.';
    saveSettings();
    renderShortcuts();
  }

  /* Pil & Bağlantı */
  function renderBatteryUnavailable() {
    lastBatteryLabel = 'Okunamıyor';
    document.getElementById('batteryLevelText').textContent = '—';
    document.getElementById('batteryStateText').textContent = 'Desteklenmiyor';
    document.getElementById('batteryBarFill').style.width = '0%';
    document.getElementById('schoolBattery').textContent = 'Pil: Okunamıyor';
  }

  function renderBattery(bat) {
    if (!bat) {
      renderBatteryUnavailable();
      return;
    }
    var pct = Math.round(bat.level * 100);
    lastBatteryLabel = '%' + pct + (bat.charging ? ' (Şarjda)' : '');
    document.getElementById('batteryLevelText').textContent = '%' + pct;
    document.getElementById('batteryStateText').textContent = bat.charging ? 'Şarj oluyor' : 'Pilde';
    document.getElementById('batteryBarFill').style.width = pct + '%';
    document.getElementById('schoolBattery').textContent = 'Pil: ' + lastBatteryLabel;
  }

  function initBattery() {
    if (!navigator.getBattery) {
      renderBatteryUnavailable();
      return;
    }
    try {
      var p = navigator.getBattery();
      if (p && typeof p.then === 'function') {
        p.then(function (bat) {
          renderBattery(bat);
          if (bat.addEventListener) {
            bat.addEventListener('levelchange', function () { renderBattery(bat); });
            bat.addEventListener('chargingchange', function () { renderBattery(bat); });
          }
        }, renderBatteryUnavailable);
      } else {
        renderBatteryUnavailable();
      }
    } catch (e) {
      renderBatteryUnavailable();
    }
  }

  function updateConnectionStatus() {
    var online = navigator.onLine !== false;
    var chip = document.getElementById('devOnlineChip');
    var typeEl = document.getElementById('connTypeText');
    var hintEl = document.getElementById('connHintText');

    if (!online) {
      chip.textContent = 'YOK';
      chip.classList.remove('chip-solid');
      typeEl.textContent = 'Çevrimdışı';
      hintEl.textContent = 'İnternet yok';
      return;
    }

    chip.textContent = 'AKTİF';
    chip.classList.add('chip-solid');

    var conn = navigator.connection || navigator.mozConnection || navigator.webkitConnection;
    var label = 'Çevrimiçi';
    var hint = 'Bağlı';
    if (conn) {
      if (conn.type === 'wifi') label = 'Wi-Fi';
      else if (conn.type === 'cellular') label = 'Mobil Veri';
      else if (conn.type === 'ethernet') label = 'Ethernet';
      else if (conn.effectiveType) label = String(conn.effectiveType).toUpperCase();

      if (typeof conn.downlink === 'number' && conn.downlink > 0) {
        hint = '~' + conn.downlink + ' Mbps';
      }
    }
    typeEl.textContent = label;
    hintEl.textContent = hint;
  }

  /* Takvim */
  function renderCalendar(year, month, gridEl, titleEl, isMini) {
    titleEl.textContent = MONTHS_TR[month] + ' ' + year;
    gridEl.innerHTML = '';

    var firstDay = (new Date(year, month, 1).getDay() + 6) % 7;
    var daysInMonth = new Date(year, month + 1, 0).getDate();
    var today = new Date();
    var i;

    for (i = 0; i < firstDay; i++) {
      var emp = document.createElement('div');
      emp.className = 'cal-day empty';
      gridEl.appendChild(emp);
    }

    for (var day = 1; day <= daysInMonth; day++) {
      var cell = document.createElement('div');
      cell.className = 'cal-day';
      cell.textContent = day;
      var key = getDateKey(year, month, day);
      if (day === today.getDate() && month === today.getMonth() && year === today.getFullYear()) {
        cell.classList.add('today');
      }
      if (settings.dayNotes[key]) {
        cell.classList.add('has-note');
      }
      if (!isMini) {
        if (key === selectedDateKey) cell.classList.add('selected');
        (function (d, k) {
          cell.addEventListener('click', function () {
            selectedDateKey = k;
            loadDayNote(d, month, year);
            renderAllCalendars();
          });
        })(day, key);
      }
      gridEl.appendChild(cell);
    }
  }

  function loadDayNote(d, m, y) {
    document.getElementById('selectedDateLabel').textContent = d + ' ' + MONTHS_TR[m] + ' ' + y + ' Notu';
    document.getElementById('dayNoteInput').value = settings.dayNotes[selectedDateKey] || '';
    document.getElementById('dayNoteStatus').textContent = '';
  }

  function renderAllCalendars() {
    var today = new Date();
    renderCalendar(today.getFullYear(), today.getMonth(), document.getElementById('miniCalGrid'), document.getElementById('miniCalTitle'), true);
    renderCalendar(viewYear, viewMonth, document.getElementById('calGrid'), document.getElementById('calTitle'), false);
  }

  /* Widget Yerleşimi & Düzenleme */
  function applyWidgetsLayout() {
    var hiddenCount = 0;
    for (var i = 0; i < settings.widgetOrder.length; i++) {
      var id = settings.widgetOrder[i];
      var node = elGrid.querySelector('[data-widget="' + id + '"]');
      if (!node) continue;

      if (zoomedNode !== node) elGrid.appendChild(node);
      node.setAttribute('data-size', String(settings.widgetSize[id] || 1));

      var isVis = settings.widgetVisible[id] !== false;
      if (isVis) node.classList.remove('widget-hidden');
      else {
        node.classList.add('widget-hidden');
        hiddenCount++;
      }

      node.setAttribute('draggable', isEditing ? 'true' : 'false');
      buildEditControls(node, id);
    }

    var countBadge = document.getElementById('widgetLibCount');
    countBadge.textContent = hiddenCount > 0 ? '(' + hiddenCount + ' gizli)' : '';
  }

  function buildEditControls(node, id) {
    var holder = node.querySelector('.tile-edit-controls');
    if (!holder) return;
    holder.innerHTML = '';

    var btnPrev = document.createElement('button');
    btnPrev.type = 'button';
    btnPrev.className = 'edit-chip-btn';
    btnPrev.title = 'Önceki';
    btnPrev.textContent = '←';
    btnPrev.addEventListener('click', function (e) {
      e.stopPropagation();
      moveWidget(id, -1);
    });

    var btnNext = document.createElement('button');
    btnNext.type = 'button';
    btnNext.className = 'edit-chip-btn';
    btnNext.title = 'Sonraki';
    btnNext.textContent = '→';
    btnNext.addEventListener('click', function (e) {
      e.stopPropagation();
      moveWidget(id, 1);
    });

    var curSz = settings.widgetSize[id] || 1;
    var btnSize = document.createElement('button');
    btnSize.type = 'button';
    btnSize.className = 'edit-chip-btn';
    btnSize.title = 'Boyut değiştir';
    btnSize.textContent = curSz + '×';
    btnSize.addEventListener('click', function (e) {
      e.stopPropagation();
      var nextSz = curSz === 1 ? 2 : (curSz === 2 ? 4 : 1);
      settings.widgetSize[id] = nextSz;
      saveSettings();
      applyWidgetsLayout();
    });

    var btnHide = document.createElement('button');
    btnHide.type = 'button';
    btnHide.className = 'edit-chip-btn';
    btnHide.title = 'Gizle';
    btnHide.textContent = '×';
    btnHide.addEventListener('click', function (e) {
      e.stopPropagation();
      settings.widgetVisible[id] = false;
      saveSettings();
      applyWidgetsLayout();
      renderWidgetLibrary();
    });

    holder.appendChild(btnPrev);
    holder.appendChild(btnNext);
    holder.appendChild(btnSize);
    holder.appendChild(btnHide);
  }

  function moveWidget(id, delta) {
    var order = settings.widgetOrder;
    var idx = order.indexOf(id);
    if (idx === -1) return;
    var target = idx + delta;
    while (target >= 0 && target < order.length && settings.widgetVisible[order[target]] === false) {
      target += delta;
    }
    if (target < 0 || target >= order.length) return;
    var temp = order[idx];
    order[idx] = order[target];
    order[target] = temp;
    saveSettings();
    applyWidgetsLayout();
  }

  function swapWidgets(fromId, toId) {
    if (!fromId || !toId || fromId === toId) return;
    var order = settings.widgetOrder;
    var iFrom = order.indexOf(fromId);
    var iTo = order.indexOf(toId);
    if (iFrom === -1 || iTo === -1) return;
    order.splice(iFrom, 1);
    order.splice(iTo, 0, fromId);
    saveSettings();
    applyWidgetsLayout();
  }

  function bindDragEvents() {
    var nodes = elGrid.querySelectorAll('[data-widget]');
    for (var i = 0; i < nodes.length; i++) {
      (function (tile) {
        tile.addEventListener('dragstart', function (e) {
          if (!isEditing) { e.preventDefault(); return; }
          draggedWidgetId = tile.getAttribute('data-widget');
          if (e.dataTransfer) {
            e.dataTransfer.effectAllowed = 'move';
            e.dataTransfer.setData('text/plain', draggedWidgetId);
          }
        });
        tile.addEventListener('dragover', function (e) {
          if (!isEditing || !draggedWidgetId) return;
          e.preventDefault();
          tile.classList.add('drag-over');
        });
        tile.addEventListener('dragleave', function () {
          tile.classList.remove('drag-over');
        });
        tile.addEventListener('drop', function (e) {
          if (!isEditing) return;
          e.preventDefault();
          tile.classList.remove('drag-over');
          swapWidgets(draggedWidgetId, tile.getAttribute('data-widget'));
          draggedWidgetId = null;
        });
        tile.addEventListener('dragend', function () {
          draggedWidgetId = null;
          var overs = elGrid.querySelectorAll('.drag-over');
          for (var j = 0; j < overs.length; j++) overs[j].classList.remove('drag-over');
        });
      })(nodes[i]);
    }
  }

  function setEditMode(active) {
    if (active) closeWidgetZoom();
    isEditing = active;
    if (active) document.body.classList.add('editing');
    else document.body.classList.remove('editing');

    var btn = document.getElementById('btnToggleEdit');
    btn.textContent = active ? 'Bitti' : 'Düzenle';
    if (active) btn.classList.add('active-edit');
    else btn.classList.remove('active-edit');

    applyWidgetsLayout();
  }

  function renderWidgetLibrary() {
    var list = document.getElementById('widgetLibList');
    list.innerHTML = '';
    for (var i = 0; i < settings.widgetOrder.length; i++) {
      var id = settings.widgetOrder[i];
      var meta = WIDGET_META[id];
      var visible = settings.widgetVisible[id] !== false;

      var row = document.createElement('div');
      row.className = 'lib-row';
      var info = document.createElement('div');
      info.className = 'lib-row-text';
      var st = document.createElement('strong');
      st.textContent = meta.title;
      var ds = document.createElement('span');
      ds.textContent = meta.desc;
      info.appendChild(st);
      info.appendChild(ds);

      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = visible ? 'liquid-btn' : 'liquid-btn primary-btn';
      btn.textContent = visible ? 'Çıkar' : '+ Ekle';
      (function (wId, isV) {
        btn.addEventListener('click', function () {
          settings.widgetVisible[wId] = !isV;
          saveSettings();
          applyWidgetsLayout();
          renderWidgetLibrary();
        });
      })(id, visible);

      row.appendChild(info);
      row.appendChild(btn);
      list.appendChild(row);
    }
  }

  /* Sayfalar */
  function getVisiblePages() {
    var out = [];
    for (var i = 0; i < settings.pageOrder.length; i++) {
      var pId = settings.pageOrder[i];
      if (settings.pageVisible[pId] !== false) out.push(pId);
    }
    return out;
  }

  function applyPagesLayout() {
    for (var i = 0; i < settings.pageOrder.length; i++) {
      var pId = settings.pageOrder[i];
      var pageEl = document.getElementById(pId);
      if (!pageEl) continue;
      elPagesContainer.appendChild(pageEl);
      if (settings.pageVisible[pId] !== false) pageEl.classList.remove('page-disabled');
      else pageEl.classList.add('page-disabled');
    }
    renderPageTabs();
    renderPageOrderSettings();
    updateActiveTab();
  }

  function renderPageTabs() {
    var visible = getVisiblePages();
    elPageTabs.innerHTML = '';
    for (var i = 0; i < visible.length; i++) {
      var tab = document.createElement('button');
      tab.type = 'button';
      tab.className = 'page-tab';
      tab.textContent = PAGE_META[visible[i]];
      (function (idx) {
        tab.addEventListener('click', function () {
          goToPageIndex(idx);
        });
      })(i);
      elPageTabs.appendChild(tab);
    }
  }

  function goToPageIndex(idx) {
    var visible = getVisiblePages();
    var target = Math.max(0, Math.min(visible.length - 1, idx));
    elPagesContainer.scrollLeft = target * elPagesContainer.clientWidth;
    updateActiveTab();
  }

  function goToPageById(pId) {
    var idx = getVisiblePages().indexOf(pId);
    if (idx !== -1) goToPageIndex(idx);
  }

  function updateActiveTab() {
    if (settings.schoolMode || settings.sleepMode || zoomedWidgetId) return;
    var w = elPagesContainer.clientWidth || 1;
    var activeIdx = Math.round(elPagesContainer.scrollLeft / w);
    var tabs = elPageTabs.querySelectorAll('.page-tab');
    for (var i = 0; i < tabs.length; i++) {
      if (i === activeIdx) tabs[i].classList.add('active');
      else tabs[i].classList.remove('active');
    }
  }

  function renderPageOrderSettings() {
    var box = document.getElementById('pageOrderList');
    box.innerHTML = '';
    for (var i = 0; i < settings.pageOrder.length; i++) {
      var pId = settings.pageOrder[i];
      var row = document.createElement('div');
      row.className = 'lib-row';
      var lbl = document.createElement('div');
      lbl.className = 'lib-row-text';
      var st = document.createElement('strong');
      st.textContent = PAGE_META[pId] + ' Sayfası';
      lbl.appendChild(st);

      var controls = document.createElement('div');
      controls.className = 'inline-btns';

      var bUp = document.createElement('button');
      bUp.type = 'button';
      bUp.className = 'liquid-btn';
      bUp.textContent = '↑';
      (function (idx) {
        bUp.addEventListener('click', function () {
          if (idx <= 0) return;
          var tmp = settings.pageOrder[idx];
          settings.pageOrder[idx] = settings.pageOrder[idx - 1];
          settings.pageOrder[idx - 1] = tmp;
          saveSettings();
          applyPagesLayout();
        });
      })(i);

      var bDn = document.createElement('button');
      bDn.type = 'button';
      bDn.className = 'liquid-btn';
      bDn.textContent = '↓';
      (function (idx) {
        bDn.addEventListener('click', function () {
          if (idx >= settings.pageOrder.length - 1) return;
          var tmp = settings.pageOrder[idx];
          settings.pageOrder[idx] = settings.pageOrder[idx + 1];
          settings.pageOrder[idx + 1] = tmp;
          saveSettings();
          applyPagesLayout();
        });
      })(i);

      controls.appendChild(bUp);
      controls.appendChild(bDn);

      if (pId !== 'pageHome') {
        var bToggle = document.createElement('button');
        bToggle.type = 'button';
        var on = settings.pageVisible[pId] !== false;
        bToggle.className = on ? 'liquid-btn' : 'liquid-btn primary-btn';
        bToggle.textContent = on ? 'Gizle' : 'Göster';
        (function (idKey, isOn) {
          bToggle.addEventListener('click', function () {
            settings.pageVisible[idKey] = !isOn;
            saveSettings();
            applyPagesLayout();
          });
        })(pId, on);
        controls.appendChild(bToggle);
      }

      row.appendChild(lbl);
      row.appendChild(controls);
      box.appendChild(row);
    }
  }

  function syncSettingsUI() {
    document.getElementById('userNameInput').value = settings.userName;
    document.getElementById('themeSelect').value = settings.theme;
    document.getElementById('glassModeSelect').value = settings.glassMode;
    elQuickNote.value = settings.quickNote || '';
  }

  /* Olay Dinleyicileri */
  function bindEvents() {
    /* Tek merkezden dokunulan widget'ı tam ekran açma */
    elGrid.addEventListener('click', function (e) {
      if (isEditing || settings.schoolMode || settings.sleepMode || zoomedWidgetId) return;
      var target = e.target;
      var tile = findAncestorByAttr(target, 'data-widget');
      if (!tile) return;
      var id = tile.getAttribute('data-widget');

      if (id === 'school') {
        if (!isInteractiveControl(target, tile)) applySchoolMode(true);
        return;
      }
      if (id === 'sleep') {
        if (!isInteractiveControl(target, tile)) applySleepMode(true);
        return;
      }

      var zoomBtn = findAncestorByClass(target, 'btn-card-zoom', tile);
      if (zoomBtn) {
        e.stopPropagation();
        openWidgetZoom(id);
        return;
      }
      if (isInteractiveControl(target, tile)) return;
      openWidgetZoom(id);
    });

    document.getElementById('btnCloseZoom').addEventListener('click', closeWidgetZoom);
    elBtnZoomJumpCalendar.addEventListener('click', function () {
      closeWidgetZoom();
      goToPageById('pageCalendar');
    });
    elZoomOverlay.addEventListener('click', function (e) {
      if (e.target === elZoomOverlay || e.target === elZoomHost) {
        closeWidgetZoom();
      }
    });

    /* Okul & Uyku butonları */
    document.getElementById('btnReturnHome').addEventListener('click', function () {
      applySchoolMode(false);
    });
    document.getElementById('btnSchoolDim').addEventListener('click', function () {
      settings.schoolDim = !settings.schoolDim;
      saveSettings();
      syncEcoUI();
    });

    document.getElementById('btnWakeUp').addEventListener('click', function () {
      applySleepMode(false);
    });
    document.getElementById('btnSleepTone').addEventListener('click', function () {
      settings.sleepTone = (settings.sleepTone === 'red') ? 'white' : 'red';
      saveSettings();
      syncEcoUI();
    });
    document.getElementById('btnSleepDim').addEventListener('click', function () {
      if (settings.sleepLevel === 'bright') settings.sleepLevel = 'dim';
      else if (settings.sleepLevel === 'dim') settings.sleepLevel = 'ultra';
      else settings.sleepLevel = 'bright';
      saveSettings();
      syncEcoUI();
    });

    /* Düzenleme & Üst Bar */
    document.getElementById('btnToggleEdit').addEventListener('click', function () {
      setEditMode(!isEditing);
    });
    document.getElementById('btnFinishEdit').addEventListener('click', function () {
      setEditMode(false);
    });
    document.getElementById('btnOpenWidgetLib').addEventListener('click', function () {
      renderWidgetLibrary();
      elWidgetLibModal.classList.add('open');
    });
    document.getElementById('btnCloseWidgetLib').addEventListener('click', function () {
      elWidgetLibModal.classList.remove('open');
    });

    elBtnToggleNight.addEventListener('click', toggleNightFilterQuick);
    document.getElementById('btnNightToggle').addEventListener('click', toggleNightFilterQuick);

    document.getElementById('btnToneDark').addEventListener('click', function () {
      settings.nightFilter.tone = 'dark';
      saveSettings();
      applyNightFilter();
    });
    document.getElementById('btnToneWarm').addEventListener('click', function () {
      settings.nightFilter.tone = 'warm';
      saveSettings();
      applyNightFilter();
    });
    document.getElementById('nightOpacityRange').addEventListener('input', function (e) {
      var val = parseInt(e.target.value, 10);
      if (isNaN(val)) val = 0;
      settings.nightFilter.opacity = Math.max(0, Math.min(80, val));
      settings.nightFilter.enabled = settings.nightFilter.opacity > 0;
      saveSettings();
      applyNightFilter();
    });

    document.getElementById('btnToggleTheme').addEventListener('click', function () {
      settings.theme = (settings.theme === 'dark') ? 'light' : 'dark';
      saveSettings();
      applyVisualSettings();
    });

    elBtnFullscreen.addEventListener('click', function () {
      var doc = document;
      var el = doc.documentElement;
      var isFs = doc.fullscreenElement || doc.webkitFullscreenElement;
      if (!isFs) {
        if (el.requestFullscreen) safePromise(el.requestFullscreen());
        else if (el.webkitRequestFullscreen) el.webkitRequestFullscreen();
      } else {
        if (doc.exitFullscreen) safePromise(doc.exitFullscreen());
        else if (doc.webkitExitFullscreen) doc.webkitExitFullscreen();
      }
    });
    document.addEventListener('fullscreenchange', updateFullscreenBtn);
    document.addEventListener('webkitfullscreenchange', updateFullscreenBtn);

    document.getElementById('btnOpenSettings').addEventListener('click', function () {
      syncSettingsUI();
      elSettingsModal.classList.add('open');
    });
    document.getElementById('btnCloseSettings').addEventListener('click', function () {
      elSettingsModal.classList.remove('open');
    });

    document.getElementById('btnOpenShortcutModal').addEventListener('click', function () {
      document.getElementById('shortcutFeedback').textContent = '';
      renderShortcuts();
      elShortcutModal.classList.add('open');
    });
    document.getElementById('btnCloseShortcutModal').addEventListener('click', function () {
      elShortcutModal.classList.remove('open');
    });
    document.getElementById('btnSaveShortcut').addEventListener('click', addShortcut);

    var modals = [elSettingsModal, elWidgetLibModal, elShortcutModal];
    for (var m = 0; m < modals.length; m++) {
      (function (mod) {
        mod.addEventListener('click', function (e) {
          if (e.target === mod) mod.classList.remove('open');
        });
      })(modals[m]);
    }

    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' || e.keyCode === 27) {
        if (hasClass(elShortcutModal, 'open')) elShortcutModal.classList.remove('open');
        else if (hasClass(elWidgetLibModal, 'open')) elWidgetLibModal.classList.remove('open');
        else if (hasClass(elSettingsModal, 'open')) elSettingsModal.classList.remove('open');
        else if (zoomedWidgetId) closeWidgetZoom();
      }
    });

    var scrollTimer = null;
    elPagesContainer.addEventListener('scroll', function () {
      if (scrollTimer) clearTimeout(scrollTimer);
      scrollTimer = setTimeout(updateActiveTab, 80);
    });
    window.addEventListener('resize', updateActiveTab);

    /* To-Do */
    document.getElementById('btnAddTodo').addEventListener('click', addTodo);
    document.getElementById('todoInput').addEventListener('keydown', function (e) {
      if (e.keyCode === 13 || e.key === 'Enter') addTodo();
    });
    document.getElementById('btnClearDoneTodos').addEventListener('click', function () {
      var next = [];
      for (var i = 0; i < settings.todos.length; i++) {
        if (!settings.todos[i].done) next.push(settings.todos[i]);
      }
      settings.todos = next;
      saveSettings();
      renderTodos();
    });

    /* Takvim */
    document.getElementById('btnJumpCalendar').addEventListener('click', function () {
      goToPageById('pageCalendar');
    });
    document.getElementById('calPrev').addEventListener('click', function () {
      viewMonth--;
      if (viewMonth < 0) { viewMonth = 11; viewYear--; }
      renderAllCalendars();
    });
    document.getElementById('calNext').addEventListener('click', function () {
      viewMonth++;
      if (viewMonth > 11) { viewMonth = 0; viewYear++; }
      renderAllCalendars();
    });
    document.getElementById('btnSaveDayNote').addEventListener('click', function () {
      var val = document.getElementById('dayNoteInput').value.trim();
      if (val) {
        settings.dayNotes[selectedDateKey] = val;
        document.getElementById('dayNoteStatus').textContent = 'Not kaydedildi.';
      } else {
        delete settings.dayNotes[selectedDateKey];
        document.getElementById('dayNoteStatus').textContent = 'Not silindi.';
      }
      saveSettings();
      updateClock(true);
      renderAllCalendars();
    });
    document.getElementById('btnDeleteDayNote').addEventListener('click', function () {
      delete settings.dayNotes[selectedDateKey];
      document.getElementById('dayNoteInput').value = '';
      document.getElementById('dayNoteStatus').textContent = 'Not silindi.';
      saveSettings();
      updateClock(true);
      renderAllCalendars();
    });

    /* Hızlı Not */
    var noteTimer = null;
    elQuickNote.addEventListener('input', function () {
      elQuickNoteSaved.textContent = 'YAZILIYOR...';
      if (noteTimer) clearTimeout(noteTimer);
      noteTimer = setTimeout(function () {
        settings.quickNote = elQuickNote.value;
        saveSettings();
        elQuickNoteSaved.textContent = 'KAYDEDİLDİ';
      }, 320);
    });

    /* Ayarlar */
    document.getElementById('userNameInput').addEventListener('input', function (e) {
      settings.userName = e.target.value;
      saveSettings();
      updateClock(true);
    });
    document.getElementById('themeSelect').addEventListener('change', function (e) {
      settings.theme = e.target.value;
      saveSettings();
      applyVisualSettings();
    });
    document.getElementById('glassModeSelect').addEventListener('change', function (e) {
      settings.glassMode = e.target.value;
      saveSettings();
      applyVisualSettings();
    });

    document.getElementById('btnResetAll').addEventListener('click', function () {
      if (confirm('Tüm ayarlar, görevler, kısayollar ve düzen sıfırlansın mı?')) {
        closeWidgetZoom();
        localStorage.removeItem(SETTINGS_KEY);
        for (var k = 0; k < LEGACY_KEYS.length; k++) {
          localStorage.removeItem(LEGACY_KEYS[k]);
        }
        settings = clone(DEFAULT_SETTINGS);
        applyVisualSettings();
        applyNightFilter();
        applyWidgetsLayout();
        applyPagesLayout();
        syncEcoUI();
        renderTodos();
        renderShortcuts();
        renderAllCalendars();
        syncSettingsUI();
        updateConnectionStatus();
        restartTimers();
        elSettingsModal.classList.remove('open');
      }
    });

    window.addEventListener('online', updateConnectionStatus);
    window.addEventListener('offline', updateConnectionStatus);
    document.addEventListener('visibilitychange', function () {
      if (document.hidden) {
        stopAllTimers();
      } else {
        updateConnectionStatus();
        restartTimers();
      }
    });
  }

  /* Başlangıç */
  applyVisualSettings();
  applyNightFilter();
  applyWidgetsLayout();
  applyPagesLayout();
  bindDragEvents();
  renderTodos();
  renderShortcuts();
  renderAllCalendars();
  loadDayNote(nowRef.getDate(), nowRef.getMonth(), nowRef.getFullYear());
  syncSettingsUI();
  updateConnectionStatus();
  initBattery();
  syncEcoUI();
  bindEvents();
  restartTimers();

  if ('serviceWorker' in navigator) {
    var regSw = function () {
      safePromise(navigator.serviceWorker.register('./sw.js'));
    };
    if (document.readyState === 'complete') regSw();
    else window.addEventListener('load', regSw);
  }
})();
