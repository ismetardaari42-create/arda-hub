(function () {
  var SETTINGS_KEY = 'ardaHomeSettings_v2';

  var MONTHS_TR = [
    'Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran',
    'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık'
  ];

  var DAYS_TR = [
    'Pazar', 'Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi'
  ];

  var WIDGET_META = {
    greeting:     { title: 'Akıllı Karşılama',    desc: 'Vakte göre dönen mesajlar',           defaultSize: 2 },
    clock:        { title: 'Saat & Tarih',        desc: 'Büyük siyah-beyaz saat kartı',        defaultSize: 1 },
    school:       { title: 'Okul Modu',           desc: 'Tek dokunuşla Okuldayım / Evdeyim',   defaultSize: 1 },
    camera:       { title: 'Kamera & Yüz Kilidi', desc: 'Canlı önizleme ve benzerlik çubuğu',  defaultSize: 2 },
    status:       { title: 'Kimlik Özeti',        desc: 'Eşik, mod ve son giriş saati',        defaultSize: 1 },
    period:       { title: 'Vakit Çizelgesi',     desc: 'Sabah / Öğle / Akşam / Gece akışı',   defaultSize: 1 },
    miniCalendar: { title: 'Mini Takvim',         desc: 'Aylık görünüm ve not işaretleri',     defaultSize: 2 },
    quickNote:    { title: 'Hızlı Not',           desc: 'Otomatik kaydedilen kısa not alanı',  defaultSize: 2 }
  };

  var PAGE_META = {
    pageHome:     'Ana',
    pageCalendar: 'Takvim',
    pageClock:    'Saat'
  };

  var ENROLL_STEPS = [
    { title: 'Düz Bak',        hint: 'Yüzünü çerçevenin içine ortala ve karşıya nötr bak.' },
    { title: 'Hafif Sola Dön', hint: 'Başını biraz sola çevir; çerçevenin içinde kal.' },
    { title: 'Hafif Sağa Dön', hint: 'Başını biraz sağa çevir; gözlerin kamerada olsun.' },
    { title: 'Biraz Yaklaş',   hint: 'Kameraya hafif yaklaş ve yüzünün aydınlık kalmasını sağla.' },
    { title: 'Doğal İfade',    hint: 'Rahat bir ifadeyle veya hafif gülümseyerek karşıya bak.' }
  ];

  var DEFAULT_WIDGET_ORDER = ['greeting', 'clock', 'school', 'camera', 'status', 'period', 'miniCalendar', 'quickNote'];
  var DEFAULT_PAGE_ORDER = ['pageHome', 'pageCalendar', 'pageClock'];

  var DEFAULT_SETTINGS = {
    userName: 'Arda',
    theme: 'dark',
    schoolMode: false,
    welcomeDuration: 6,
    detectMode: 'strict',
    threshold: 70,
    sensitivity: 6,
    cooldownSec: 22,
    quickNote: '',
    lastSeen: '',
    dayNotes: {},
    widgetOrder: DEFAULT_WIDGET_ORDER.slice(),
    widgetVisible: {
      greeting: true,
      clock: true,
      school: true,
      camera: true,
      status: true,
      period: true,
      miniCalendar: true,
      quickNote: true
    },
    widgetSize: {
      greeting: 2,
      clock: 1,
      school: 1,
      camera: 2,
      status: 1,
      period: 1,
      miniCalendar: 2,
      quickNote: 2
    },
    pageOrder: DEFAULT_PAGE_ORDER.slice(),
    pageVisible: {
      pageHome: true,
      pageCalendar: true,
      pageClock: true
    }
  };

  function safePromise(p) {
    if (p && typeof p.catch === 'function') {
      p.catch(function () {});
    }
  }

  function clone(obj) {
    return JSON.parse(JSON.stringify(obj));
  }

  function loadSettings() {
    var base = clone(DEFAULT_SETTINGS);
    try {
      var raw = localStorage.getItem(SETTINGS_KEY);
      if (!raw) return base;
      var s = JSON.parse(raw);
      if (typeof s.userName === 'string') base.userName = s.userName;
      if (s.theme === 'dark' || s.theme === 'light') base.theme = s.theme;
      if (typeof s.schoolMode === 'boolean') base.schoolMode = s.schoolMode;
      if (typeof s.welcomeDuration === 'number') base.welcomeDuration = s.welcomeDuration;
      if (s.detectMode === 'strict' || s.detectMode === 'presence') base.detectMode = s.detectMode;
      if (typeof s.threshold === 'number') base.threshold = s.threshold;
      if (typeof s.sensitivity === 'number') base.sensitivity = s.sensitivity;
      if (typeof s.cooldownSec === 'number') base.cooldownSec = s.cooldownSec;
      if (typeof s.quickNote === 'string') base.quickNote = s.quickNote;
      if (typeof s.lastSeen === 'string') base.lastSeen = s.lastSeen;
      if (s.dayNotes && typeof s.dayNotes === 'object') base.dayNotes = s.dayNotes;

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
          if (s.widgetSize[k] === 1 || s.widgetSize[k] === 2) base.widgetSize[k] = s.widgetSize[k];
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

  function pad2(n) {
    return n < 10 ? '0' + n : '' + n;
  }

  function getDateKey(y, m, d) {
    return y + '-' + (m + 1) + '-' + d;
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
    if (h >= 17 && h <= 19) {
      return { phrase: 'İyi akşamlar ' + name, pill: 'AKŞAM', slot: 'aksam', next: 'Gece modu (23:00)' };
    }
    if (h > 19 && h < 23) {
      return { phrase: 'İyi akşamlar ' + name, pill: 'AKŞAM', slot: 'aksam', next: 'İyi geceler (23:00)' };
    }
    return { phrase: 'İyi geceler ' + name, pill: 'GECE', slot: 'gece', next: 'Günaydın (05:00)' };
  }

  var settings = loadSettings();
  var nowRef = new Date();
  var viewYear = nowRef.getFullYear();
  var viewMonth = nowRef.getMonth();
  var lastDayRendered = nowRef.getDate();
  var selectedDateKey = getDateKey(nowRef.getFullYear(), nowRef.getMonth(), nowRef.getDate());
  var welcomeTimer = null;
  var greetIdx = 0;
  var isEditing = false;
  var draggedWidgetId = null;

  var enrollActive = false;
  var enrollExtraMode = false;
  var enrollStepIdx = 0;
  var enrollMonitorTimer = null;

  var elGrid = document.getElementById('dashboardGrid');
  var elPagesContainer = document.getElementById('pagesContainer');
  var elPageTabs = document.getElementById('pageTabs');
  var elCameraVideo = document.getElementById('cameraVideo');
  var elCameraHost = document.getElementById('cameraTileVideoHost');
  var elLiveOval = document.getElementById('liveGuideOval');
  var elCamStatusText = document.getElementById('camStatusText');
  var elCamBadge = document.getElementById('camBadge');
  var elCamMatchFill = document.getElementById('camMatchFill');
  var elCamMatchText = document.getElementById('camMatchText');
  var elBtnQuickCam = document.getElementById('btnQuickCam');
  var elBtnFullscreen = document.getElementById('btnFullscreen');
  var elSchoolTileCard = document.getElementById('schoolTileCard');
  var elSchoolTileState = document.getElementById('schoolTileState');
  var elSchoolTileSub = document.getElementById('schoolTileSub');
  var elSchoolOverlay = document.getElementById('schoolOverlay');
  var elWelcomeOverlay = document.getElementById('welcomeOverlay');
  var elWelcomeProgressBar = document.getElementById('welcomeProgressBar');
  var elQuickNote = document.getElementById('quickNoteInput');
  var elQuickNoteSaved = document.getElementById('quickNoteSaved');
  var elSettingsModal = document.getElementById('settingsModal');
  var elWidgetLibModal = document.getElementById('widgetLibModal');
  var elEnrollModal = document.getElementById('enrollModal');
  var elEnrollVideoSlot = document.getElementById('enrollVideoSlot');

  function applyTheme() {
    document.body.classList.remove('theme-dark', 'theme-light');
    document.body.classList.add(settings.theme === 'light' ? 'theme-light' : 'theme-dark');
    var themeSelect = document.getElementById('themeSelect');
    if (themeSelect) themeSelect.value = settings.theme;
  }

  function updateFullscreenBtn() {
    if (!elBtnFullscreen) return;
    var isFs = document.fullscreenElement || document.webkitFullscreenElement;
    if (isFs) {
      elBtnFullscreen.classList.add('active-edit');
      elBtnFullscreen.title = 'Tam Ekrandan Çık';
    } else {
      elBtnFullscreen.classList.remove('active-edit');
      elBtnFullscreen.title = 'Tam Ekran';
    }
  }

  function updateClock() {
    var now = new Date();
    var tStr = pad2(now.getHours()) + ':' + pad2(now.getMinutes());
    var fullDate = now.getDate() + ' ' + MONTHS_TR[now.getMonth()] + ' ' + now.getFullYear() + ' ' + DAYS_TR[now.getDay()];
    var shortDate = now.getDate() + ' ' + MONTHS_TR[now.getMonth()] + ' ' + DAYS_TR[now.getDay()];
    var info = getGreetingInfo(now);

    document.getElementById('homeTime').textContent = tStr;
    document.getElementById('homeDate').textContent = shortDate;
    document.getElementById('homePeriodPill').textContent = info.pill;
    document.getElementById('bigTime').textContent = tStr;
    document.getElementById('bigDate').textContent = fullDate;
    document.getElementById('bigGreeting').textContent = info.phrase;
    document.getElementById('bigPeriodPill').textContent = info.pill;
    document.getElementById('schoolClock').textContent = tStr;
    document.getElementById('schoolDate').textContent = fullDate;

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

  function rotateAmbientGreeting() {
    var now = new Date();
    var info = getGreetingInfo(now);
    var name = (settings.userName || 'Arda').trim() || 'Arda';
    var todayNote = settings.dayNotes[getDateKey(now.getFullYear(), now.getMonth(), now.getDate())];
    var list = [
      { pill: info.pill, main: info.phrase, sub: 'Saat ' + pad2(now.getHours()) + ':' + pad2(now.getMinutes()) + ' • ' + DAYS_TR[now.getDay()] },
      { pill: 'EVDE', main: 'Hoş geldin ' + name, sub: todayNote ? ('Bugün: ' + todayNote) : 'Her şey kontrol altında' },
      { pill: 'AKILLI PANEL', main: 'Merhaba ' + name, sub: VisionEngine.getSampleCount() > 0 ? ('Kimlik kilidi aktif (' + VisionEngine.getSampleCount() + ' örnek)') : 'Yüzünü tanıtıp kilidi aktifleştirebilirsin' }
    ];

    greetIdx = (greetIdx + 1) % list.length;
    var next = list[greetIdx];
    var elMain = document.getElementById('ambientGreeting');
    var elSub = document.getElementById('ambientSub');
    elMain.classList.add('fade-out');
    elSub.classList.add('fade-out');
    setTimeout(function () {
      document.getElementById('ambientPill').textContent = next.pill;
      elMain.textContent = next.main;
      elSub.textContent = next.sub;
      elMain.classList.remove('fade-out');
      elSub.classList.remove('fade-out');
    }, 400);
  }

  function showWelcome(meta) {
    if (settings.schoolMode || enrollActive) return;
    var now = new Date();
    var info = getGreetingInfo(now);
    var name = (settings.userName || 'Arda').trim() || 'Arda';
    var timeStr = pad2(now.getHours()) + ':' + pad2(now.getMinutes());

    if (meta && meta.real) {
      settings.lastSeen = timeStr;
      saveSettings();
      updateStatusTile();
    }

    var pillText = info.pill;
    if (meta && meta.mode === 'strict' && meta.score) {
      pillText = 'DOĞRULANDI • %' + meta.score;
    } else if (meta && !meta.real) {
      pillText = 'TEST ÖNİZLEME • ' + info.pill;
    }

    document.getElementById('welcomePill').textContent = pillText;
    document.getElementById('welcomeTitle').textContent = 'Merhaba ' + name + ', hoş geldin!';
    document.getElementById('welcomeSubtitle').textContent = info.phrase + ' • ' + timeStr;

    var dur = Math.max(2, Math.min(20, settings.welcomeDuration));
    elWelcomeProgressBar.style.transition = 'none';
    elWelcomeProgressBar.style.transform = 'scaleX(1)';
    elWelcomeOverlay.classList.add('visible');

    setTimeout(function () {
      elWelcomeProgressBar.style.transition = 'transform ' + dur + 's linear';
      elWelcomeProgressBar.style.transform = 'scaleX(0)';
    }, 30);

    if (welcomeTimer) clearTimeout(welcomeTimer);
    welcomeTimer = setTimeout(function () {
      elWelcomeOverlay.classList.remove('visible');
    }, dur * 1000);
  }

  function updateStatusTile() {
    var modeText = (settings.detectMode === 'strict' && VisionEngine.getSampleCount() > 0)
      ? 'Kimlik Doğrulama'
      : 'Hızlı Varlık';
    document.getElementById('statusModeLabel').textContent = modeText;
    document.getElementById('statusThresholdLabel').textContent = '%' + settings.threshold;
    document.getElementById('statusLastSeen').textContent = settings.lastSeen || '—';

    var count = VisionEngine.getSampleCount();
    document.getElementById('settingsEnrollCount').textContent = 'Kayıtlı yüz örneği: ' + count + ' / 10';
    document.getElementById('settingsEnrollHint').textContent = count > 0
      ? 'Farklı ışıklar için "+ Ek Örnek" ekleyerek doğruluğu artırabilirsin.'
      : 'Sadece sayısal özellik vektörü saklanır; fotoğraf kaydedilmez.';
  }

  function applySchoolMode(on) {
    settings.schoolMode = on;
    saveSettings();
    if (on) {
      elSchoolTileCard.classList.add('tile-active');
      elSchoolTileState.textContent = 'Okuldayım';
      elSchoolTileSub.textContent = 'Kamera kapalı • Dönünce dokun';
      elSchoolOverlay.classList.add('active');
      elWelcomeOverlay.classList.remove('visible');
      VisionEngine.stop();
    } else {
      elSchoolTileCard.classList.remove('tile-active');
      elSchoolTileState.textContent = 'Evdeyim';
      elSchoolTileSub.textContent = 'Okul modunu açmak için dokun';
      elSchoolOverlay.classList.remove('active');
      VisionEngine.start();
    }
  }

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

  function applyWidgetsLayout() {
    var hiddenCount = 0;
    for (var i = 0; i < settings.widgetOrder.length; i++) {
      var id = settings.widgetOrder[i];
      var node = elGrid.querySelector('[data-widget="' + id + '"]');
      if (!node) continue;

      elGrid.appendChild(node);
      node.setAttribute('data-size', String(settings.widgetSize[id] || 1));

      var isVis = settings.widgetVisible[id] !== false;
      if (id === 'camera') {
        node.classList.remove('widget-hidden');
        if (isVis) node.classList.remove('widget-stealth');
        else node.classList.add('widget-stealth');
      } else {
        if (isVis) node.classList.remove('widget-hidden');
        else node.classList.add('widget-hidden');
      }
      if (!isVis) hiddenCount++;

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
    btnPrev.title = 'Önceki konuma al';
    btnPrev.textContent = '←';
    btnPrev.addEventListener('click', function (e) {
      e.stopPropagation();
      moveWidget(id, -1);
    });

    var btnNext = document.createElement('button');
    btnNext.type = 'button';
    btnNext.className = 'edit-chip-btn';
    btnNext.title = 'Sonraki konuma al';
    btnNext.textContent = '→';
    btnNext.addEventListener('click', function (e) {
      e.stopPropagation();
      moveWidget(id, 1);
    });

    var btnSize = document.createElement('button');
    btnSize.type = 'button';
    btnSize.className = 'edit-chip-btn';
    btnSize.title = 'Boyut değiştir';
    btnSize.textContent = (settings.widgetSize[id] === 2) ? '1×' : '2×';
    btnSize.addEventListener('click', function (e) {
      e.stopPropagation();
      settings.widgetSize[id] = (settings.widgetSize[id] === 2) ? 1 : 2;
      saveSettings();
      applyWidgetsLayout();
    });

    var btnHide = document.createElement('button');
    btnHide.type = 'button';
    btnHide.className = 'edit-chip-btn';
    btnHide.title = 'Ekrandan kaldır';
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
          var targetId = tile.getAttribute('data-widget');
          swapWidgets(draggedWidgetId, targetId);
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
      info.innerHTML = '<strong>' + meta.title + '</strong><span>' + meta.desc + '</span>';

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
      lbl.innerHTML = '<strong>' + PAGE_META[pId] + ' Sayfası</strong>';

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

  function openEnrollWizard(isExtraSample) {
    enrollActive = true;
    enrollExtraMode = !!isExtraSample;
    enrollStepIdx = 0;

    elSettingsModal.classList.remove('open');
    document.getElementById('enrollCaptureView').classList.remove('hidden-block');
    document.getElementById('enrollResultPanel').classList.add('hidden-block');
    elEnrollModal.classList.add('open');

    elEnrollVideoSlot.appendChild(elCameraVideo);
    VisionEngine.ensurePlaying();

    updateEnrollStepUI();
    VisionEngine.start(function (ok) {
      if (ok) {
        VisionEngine.ensurePlaying();
        if (enrollMonitorTimer) clearInterval(enrollMonitorTimer);
        enrollMonitorTimer = setInterval(pollEnrollQuality, 260);
      } else {
        document.getElementById('enrollQualityText').textContent = 'Kamera başlatılamadı.';
      }
    });
  }

  function closeEnrollWizard() {
    enrollActive = false;
    if (enrollMonitorTimer) {
      clearInterval(enrollMonitorTimer);
      enrollMonitorTimer = null;
    }
    elCameraHost.appendChild(elCameraVideo);
    VisionEngine.ensurePlaying();
    elEnrollModal.classList.remove('open');
    updateStatusTile();
  }

  function updateEnrollStepUI() {
    var dots = document.getElementById('enrollStepsDots');
    dots.innerHTML = '';

    if (enrollExtraMode) {
      document.getElementById('enrollStepLabel').textContent = 'Ek Işık Örneği Ekle';
      document.getElementById('enrollStepHint').textContent = 'Şu anki oda ışığında kameraya rahatça bak.';
      document.getElementById('btnCaptureSample').textContent = 'Ek Örneği Kaydet';
      return;
    }

    for (var i = 0; i < ENROLL_STEPS.length; i++) {
      var d = document.createElement('span');
      d.className = 'enroll-dot';
      if (i < enrollStepIdx) d.classList.add('done');
      else if (i === enrollStepIdx) d.classList.add('active');
      dots.appendChild(d);
    }
    var st = ENROLL_STEPS[enrollStepIdx];
    document.getElementById('enrollStepLabel').textContent = (enrollStepIdx + 1) + '/5 — ' + st.title;
    document.getElementById('enrollStepHint').textContent = st.hint;
    document.getElementById('btnCaptureSample').textContent = 'Örneği Yakala (' + (enrollStepIdx + 1) + '/5)';
  }

  function pollEnrollQuality() {
    if (!enrollActive) return;
    var check = VisionEngine.inspectCurrentFrame(true);
    var bar = document.getElementById('enrollQualityBar');
    var txt = document.getElementById('enrollQualityText');
    var oval = document.getElementById('enrollLiveOval');
    bar.style.width = (check.quality || 0) + '%';
    txt.textContent = check.message;
    if (check.ok && check.quality >= 60) oval.classList.add('ready');
    else oval.classList.remove('ready');
  }

  function handleCaptureClick() {
    var isFirstReset = (!enrollExtraMode && enrollStepIdx === 0);
    var cap = VisionEngine.captureSample(isFirstReset);
    if (!cap.ok) {
      document.getElementById('enrollQualityText').textContent = cap.message;
      return;
    }

    if (enrollExtraMode || enrollStepIdx >= ENROLL_STEPS.length - 1) {
      if (enrollMonitorTimer) {
        clearInterval(enrollMonitorTimer);
        enrollMonitorTimer = null;
      }
      var evalRes = VisionEngine.evaluateBankQuality();
      settings.threshold = evalRes.recommended;
      settings.detectMode = 'strict';
      saveSettings();
      VisionEngine.setConfig({ mode: 'strict', threshold: evalRes.recommended });
      syncSettingsUI();
      updateStatusTile();

      document.getElementById('enrollCaptureView').classList.add('hidden-block');
      document.getElementById('enrollResultPanel').classList.remove('hidden-block');
      document.getElementById('enrollResultTitle').textContent = VisionEngine.getSampleCount() + ' Örnek Kaydedildi!';
      document.getElementById('enrollResultDesc').textContent =
        'Pozların iç tutarlılığı %' + evalRes.consistency + ' olarak ölçüldü. Önerilen doğrulama eşiği otomatik %' + evalRes.recommended + ' ayarlandı. Farklı ışıkta denemek istersen Ek Işık Örneği ekleyebilirsin.';
      return;
    }

    enrollStepIdx++;
    updateEnrollStepUI();
  }

  function syncSettingsUI() {
    document.getElementById('userNameInput').value = settings.userName;
    document.getElementById('themeSelect').value = settings.theme;
    document.getElementById('welcomeDurationInput').value = settings.welcomeDuration;
    document.getElementById('detectModeSelect').value = settings.detectMode;
    document.getElementById('thresholdRange').value = settings.threshold;
    document.getElementById('thresholdVal').textContent = '%' + settings.threshold;
    document.getElementById('sensitivityRange').value = settings.sensitivity;
    document.getElementById('sensitivityVal').textContent = settings.sensitivity;
    document.getElementById('cooldownRange').value = settings.cooldownSec;
    document.getElementById('cooldownVal').textContent = settings.cooldownSec;
    elQuickNote.value = settings.quickNote || '';
    updateStatusTile();
  }

  function bindEvents() {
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

    document.getElementById('btnToggleTheme').addEventListener('click', function () {
      settings.theme = (settings.theme === 'dark') ? 'light' : 'dark';
      saveSettings();
      applyTheme();
    });

    if (elBtnFullscreen) {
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
    }

    document.getElementById('btnOpenSettings').addEventListener('click', function () {
      syncSettingsUI();
      elSettingsModal.classList.add('open');
    });
    document.getElementById('btnCloseSettings').addEventListener('click', function () {
      elSettingsModal.classList.remove('open');
    });

    var modals = [elSettingsModal, elWidgetLibModal];
    for (var m = 0; m < modals.length; m++) {
      (function (mod) {
        mod.addEventListener('click', function (e) {
          if (e.target === mod) mod.classList.remove('open');
        });
      })(modals[m]);
    }

    var scrollTimer = null;
    elPagesContainer.addEventListener('scroll', function () {
      if (scrollTimer) clearTimeout(scrollTimer);
      scrollTimer = setTimeout(updateActiveTab, 70);
    });
    window.addEventListener('resize', updateActiveTab);

    elSchoolTileCard.addEventListener('click', function () {
      if (isEditing) return;
      applySchoolMode(!settings.schoolMode);
    });
    document.getElementById('btnReturnHome').addEventListener('click', function () {
      applySchoolMode(false);
    });

    elBtnQuickCam.addEventListener('click', function () {
      if (VisionEngine.isRunning()) VisionEngine.stop();
      else VisionEngine.start();
    });

    document.getElementById('btnOpenEnroll').addEventListener('click', function () {
      openEnrollWizard(false);
    });
    document.getElementById('btnSettingsStartEnroll').addEventListener('click', function () {
      openEnrollWizard(false);
    });
    document.getElementById('btnSettingsAddSample').addEventListener('click', function () {
      openEnrollWizard(true);
    });
    document.getElementById('btnAddExtraSample').addEventListener('click', function () {
      openEnrollWizard(true);
    });
    document.getElementById('btnCaptureSample').addEventListener('click', handleCaptureClick);
    document.getElementById('btnCancelEnroll').addEventListener('click', closeEnrollWizard);
    document.getElementById('btnCloseEnrollModal').addEventListener('click', closeEnrollWizard);
    document.getElementById('btnApplyEnroll').addEventListener('click', closeEnrollWizard);

    function clearFaceAction() {
      VisionEngine.clearBank();
      updateStatusTile();
    }
    document.getElementById('btnSettingsClearEnroll').addEventListener('click', clearFaceAction);
    document.getElementById('btnClearSamplesEnroll').addEventListener('click', function () {
      clearFaceAction();
      closeEnrollWizard();
    });

    document.getElementById('btnTestWelcome').addEventListener('click', function () {
      showWelcome({ real: false, mode: settings.detectMode, score: settings.threshold + 12 });
    });
    elWelcomeOverlay.addEventListener('click', function () {
      elWelcomeOverlay.classList.remove('visible');
    });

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
      renderAllCalendars();
    });
    document.getElementById('btnDeleteDayNote').addEventListener('click', function () {
      delete settings.dayNotes[selectedDateKey];
      document.getElementById('dayNoteInput').value = '';
      document.getElementById('dayNoteStatus').textContent = 'Not silindi.';
      saveSettings();
      renderAllCalendars();
    });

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

    document.getElementById('userNameInput').addEventListener('input', function (e) {
      settings.userName = e.target.value;
      saveSettings();
      updateClock();
    });
    document.getElementById('themeSelect').addEventListener('change', function (e) {
      settings.theme = e.target.value;
      saveSettings();
      applyTheme();
    });
    document.getElementById('welcomeDurationInput').addEventListener('change', function (e) {
      var n = parseInt(e.target.value, 10);
      if (isNaN(n)) n = 6;
      settings.welcomeDuration = Math.max(2, Math.min(20, n));
      e.target.value = settings.welcomeDuration;
      saveSettings();
    });
    document.getElementById('detectModeSelect').addEventListener('change', function (e) {
      settings.detectMode = e.target.value;
      VisionEngine.setConfig({ mode: settings.detectMode });
      saveSettings();
      updateStatusTile();
    });
    document.getElementById('thresholdRange').addEventListener('input', function (e) {
      var v = parseInt(e.target.value, 10);
      settings.threshold = v;
      document.getElementById('thresholdVal').textContent = '%' + v;
      VisionEngine.setConfig({ threshold: v });
      saveSettings();
      updateStatusTile();
    });
    document.getElementById('sensitivityRange').addEventListener('input', function (e) {
      var v = parseInt(e.target.value, 10);
      settings.sensitivity = v;
      document.getElementById('sensitivityVal').textContent = v;
      VisionEngine.setConfig({ sensitivity: v });
      saveSettings();
    });
    document.getElementById('cooldownRange').addEventListener('input', function (e) {
      var v = parseInt(e.target.value, 10);
      settings.cooldownSec = v;
      document.getElementById('cooldownVal').textContent = v;
      VisionEngine.setConfig({ cooldownSec: v });
      saveSettings();
    });

    document.getElementById('btnResetAll').addEventListener('click', function () {
      if (confirm('Tüm ayarlar, düzen ve yüz kayıtları sıfırlansın mı?')) {
        localStorage.removeItem(SETTINGS_KEY);
        VisionEngine.clearBank();
        settings = clone(DEFAULT_SETTINGS);
        applyTheme();
        applyWidgetsLayout();
        applyPagesLayout();
        renderAllCalendars();
        syncSettingsUI();
        updateClock();
        elSettingsModal.classList.remove('open');
      }
    });
  }

  VisionEngine.init({
    videoEl: elCameraVideo,
    workCanvas: document.getElementById('visionCanvas'),
    descCanvas: document.getElementById('descCanvas'),
    onDetect: function (info) {
      showWelcome({ real: true, mode: info.mode, score: info.score });
    },
    onStatus: function (code, msg) {
      elCamStatusText.textContent = msg;
      elCamBadge.className = 'status-chip';
      if (code === 'match') {
        elCamBadge.textContent = 'DOĞRULANDI';
        elCamBadge.classList.add('chip-solid');
        elBtnQuickCam.textContent = 'Kamerayı Kapat';
      } else if (code === 'active') {
        elCamBadge.textContent = 'AKTİF';
        elBtnQuickCam.textContent = 'Kamerayı Kapat';
      } else if (code === 'error') {
        elCamBadge.textContent = 'HATA';
        elBtnQuickCam.textContent = 'Kamerayı Aç';
      } else if (code === 'loading') {
        elCamBadge.textContent = 'AÇILIYOR';
      } else {
        elCamBadge.textContent = 'BEKLEMEDE';
        elBtnQuickCam.textContent = 'Kamerayı Aç';
      }
    },
    onLive: function (live) {
      var s = live.score || 0;
      elCamMatchFill.style.width = s + '%';
      elCamMatchText.textContent = '%' + s;
      if (live.faceFound && s >= settings.threshold && VisionEngine.getSampleCount() > 0) {
        elLiveOval.classList.add('match-ok');
      } else {
        elLiveOval.classList.remove('match-ok');
      }
    }
  });

  VisionEngine.setConfig({
    mode: settings.detectMode,
    threshold: settings.threshold,
    sensitivity: settings.sensitivity,
    cooldownSec: settings.cooldownSec
  });

  applyTheme();
  applyWidgetsLayout();
  applyPagesLayout();
  bindDragEvents();
  renderAllCalendars();
  loadDayNote(nowRef.getDate(), nowRef.getMonth(), nowRef.getFullYear());
  updateClock();
  syncSettingsUI();
  bindEvents();

  if (settings.schoolMode) {
    elSchoolTileCard.classList.add('tile-active');
    elSchoolTileState.textContent = 'Okuldayım';
    elSchoolTileSub.textContent = 'Kamera kapalı • Dönünce dokun';
    elSchoolOverlay.classList.add('active');
  }

  setInterval(updateClock, 1000);
  setInterval(rotateAmbientGreeting, 7000);

  if ('serviceWorker' in navigator) {
    var regSw = function () {
      safePromise(navigator.serviceWorker.register('./sw.js'));
    };
    if (document.readyState === 'complete') regSw();
    else window.addEventListener('load', regSw);
  }
})();
