window.VisionEngine = (function () {
  var BANK_KEY = 'ardaHomeFaceBank_v2';
  var WORK_W = 160;
  var WORK_H = 120;
  var DESC_SIZE = 36;
  var MAX_SAMPLES = 10;

  var videoEl = null;
  var workCanvas = null;
  var workCtx = null;
  var descCanvas = null;
  var descCtx = null;

  var stream = null;
  var timerId = null;
  var running = false;

  // Durum makinesi: READY -> COOLDOWN -> WAIT_LEAVE -> READY
  var state = 'READY';
  var lastTriggerTime = 0;
  var lastSeenAnyTime = 0;
  var confirmStreak = 0;
  var unknownStreak = 0;
  var prevSmall = null;

  var config = {
    mode: 'strict',      // 'strict' (Kimlik Doğrulama) veya 'presence' (Hızlı Varlık)
    threshold: 70,       // %45 - %92 arası doğrulama eşiği
    sensitivity: 6,      // 1 - 10 arası giriş hassasiyeti
    cooldownSec: 22      // İki karşılama arası bekleme süresi
  };

  var faceBank = loadBank();
  var onDetectCb = null;
  var onStatusCb = null;
  var onLiveCb = null;

  function loadBank() {
    try {
      var raw = localStorage.getItem(BANK_KEY);
      if (!raw) return [];
      var arr = JSON.parse(raw);
      if (arr && arr.length) return arr;
    } catch (e) {}
    return [];
  }

  function saveBank() {
    try {
      localStorage.setItem(BANK_KEY, JSON.stringify(faceBank));
    } catch (e) {}
  }

  function init(opts) {
    videoEl = opts.videoEl;
    workCanvas = opts.workCanvas;
    descCanvas = opts.descCanvas;
    workCtx = workCanvas.getContext('2d');
    descCtx = descCanvas.getContext('2d');
    onDetectCb = opts.onDetect || function () {};
    onStatusCb = opts.onStatus || function () {};
    onLiveCb = opts.onLive || function () {};
  }

  function setConfig(conf) {
    if (conf.mode === 'strict' || conf.mode === 'presence') config.mode = conf.mode;
    if (typeof conf.threshold === 'number') config.threshold = Math.max(45, Math.min(92, conf.threshold));
    if (typeof conf.sensitivity === 'number') config.sensitivity = Math.max(1, Math.min(10, conf.sensitivity));
    if (typeof conf.cooldownSec === 'number') config.cooldownSec = Math.max(10, Math.min(120, conf.cooldownSec));
  }

  function getSampleCount() {
    return faceBank.length;
  }

  function clearBank() {
    faceBank = [];
    saveBank();
    confirmStreak = 0;
    unknownStreak = 0;
  }

  function ensurePlaying() {
    if (videoEl && stream && videoEl.paused) {
      var p = videoEl.play();
      if (p && p.catch) p.catch(function () {});
    }
  }

  function start(onReady) {
    if (running) {
      ensurePlaying();
      if (onReady) onReady(true);
      return;
    }
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      onStatusCb('error', 'Kamera API yok (localhost veya HTTPS gerekir).');
      if (onReady) onReady(false);
      return;
    }

    onStatusCb('loading', 'Kamera izni bekleniyor...');

    navigator.mediaDevices.getUserMedia({
      video: {
        facingMode: 'user',
        width: { ideal: 320 },
        height: { ideal: 240 }
      },
      audio: false
    }).then(function (mediaStream) {
      stream = mediaStream;
      videoEl.srcObject = stream;
      ensurePlaying();

      running = true;
      state = 'READY';
      confirmStreak = 0;
      unknownStreak = 0;
      prevSmall = null;
      lastSeenAnyTime = Date.now();

      timerId = setInterval(processLoop, 520);
      onStatusCb('active', faceBank.length > 0 ? 'Kamera aktif • Yüz bekleniyor' : 'Kamera aktif • Önce yüzünü tanıt');
      if (onReady) onReady(true);
    }).catch(function (err) {
      var msg = 'Kamera açılamadı (HTTPS / localhost kontrol et).';
      if (err && err.name === 'NotAllowedError') {
        msg = 'Kamera izni reddedildi. Tarayıcıdan izin ver.';
      }
      onStatusCb('error', msg);
      if (onReady) onReady(false);
    });
  }

  function stop() {
    running = false;
    if (timerId) {
      clearInterval(timerId);
      timerId = null;
    }
    if (stream) {
      var tracks = stream.getTracks();
      for (var i = 0; i < tracks.length; i++) {
        tracks[i].stop();
      }
      stream = null;
    }
    if (videoEl) {
      videoEl.srcObject = null;
    }
    prevSmall = null;
    confirmStreak = 0;
    onStatusCb('idle', 'Kamera beklemede');
    onLiveCb({ score: 0, faceFound: false, state: 'idle' });
  }

  // Sıfır ortalama ve birim norm (Pearson korelasyonuna hazır)
  function normalizeZeroMeanUnit(vec) {
    var n = vec.length;
    var sum = 0;
    var i;
    for (i = 0; i < n; i++) sum += vec[i];
    var mean = sum / n;
    var sq = 0;
    var out = new Array(n);
    for (i = 0; i < n; i++) {
      var v = vec[i] - mean;
      out[i] = v;
      sq += v * v;
    }
    var norm = Math.sqrt(sq);
    if (norm < 1e-6) {
      for (i = 0; i < n; i++) out[i] = 0;
      return out;
    }
    for (i = 0; i < n; i++) {
      out[i] = Math.round((out[i] / norm) * 10000) / 10000;
    }
    return out;
  }

  function dotProduct(a, b) {
    var sum = 0;
    for (var i = 0; i < a.length; i++) {
      sum += a[i] * b[i];
    }
    return sum;
  }

  // Kareden yüz tespiti, kalite puanı ve descriptor çıkarma
  function inspectCurrentFrame(forEnrollment) {
    if (!running || !videoEl || videoEl.readyState < 2 || !videoEl.videoWidth) {
      return { ok: false, faceFound: false, quality: 0, message: 'Kamera hazırlanıyor...' };
    }

    // Aynalayarak çiz (önizleme ile sağ/sol birebir uyuşsun)
    workCtx.save();
    workCtx.scale(-1, 1);
    workCtx.drawImage(videoEl, -WORK_W, 0, WORK_W, WORK_H);
    workCtx.restore();

    var data = workCtx.getImageData(0, 0, WORK_W, WORK_H).data;

    var xStart = forEnrollment ? 24 : 10;
    var xEnd = forEnrollment ? 136 : 150;
    var yStart = forEnrollment ? 6 : 4;
    var yEnd = forEnrollment ? 114 : 116;

    var skinX = [];
    var skinY = [];
    var cbSum = 0;
    var crSum = 0;
    var ovalLumSum = 0;
    var ovalLumSq = 0;
    var ovalCount = 0;
    var ovalSkin = 0;
    var motionCount = 0;
    var currSmall = [];

    var step = 2;
    for (var y = yStart; y < yEnd; y += step) {
      for (var x = xStart; x < xEnd; x += step) {
        var idx = (y * WORK_W + x) * 4;
        var r = data[idx];
        var g = data[idx + 1];
        var b = data[idx + 2];
        var lum = 0.299 * r + 0.587 * g + 0.114 * b;

        if (!forEnrollment && x % 8 === 0 && y % 8 === 0) {
          currSmall.push(lum);
        }

        var cb = 128 - 0.168736 * r - 0.331264 * g + 0.5 * b;
        var cr = 128 + 0.5 * r - 0.418688 * g - 0.081312 * b;
        var isSkin = (lum > 38 && lum < 242 && cb >= 74 && cb <= 130 && cr >= 130 && cr <= 180);

        if (isSkin) {
          skinX.push(x);
          skinY.push(y);
          cbSum += cb;
          crSum += cr;
        }

        // Rehber oval içi ışık ve yüz yoğunluğu
        var nx = (x - WORK_W * 0.5) / (WORK_W * 0.29);
        var ny = (y - WORK_H * 0.5) / (WORK_H * 0.38);
        if (nx * nx + ny * ny <= 1) {
          ovalCount++;
          ovalLumSum += lum;
          ovalLumSq += lum * lum;
          if (isSkin) ovalSkin++;
        }
      }
    }

    if (!forEnrollment && prevSmall && prevSmall.length === currSmall.length) {
      for (var m = 0; m < currSmall.length; m++) {
        if (Math.abs(currSmall[m] - prevSmall[m]) > 22) motionCount++;
      }
    }
    var motionRatio = (currSmall.length > 0) ? (motionCount / currSmall.length) : 0;
    if (!forEnrollment) prevSmall = currSmall;

    var ovalMean = ovalCount ? (ovalLumSum / ovalCount) : 0;
    var ovalVar = ovalCount ? Math.max(0, (ovalLumSq / ovalCount) - ovalMean * ovalMean) : 0;
    var ovalStd = Math.sqrt(ovalVar);
    var ovalSkinRatio = ovalCount ? (ovalSkin / ovalCount) : 0;

    if (ovalMean < 40) {
      return { ok: false, faceFound: false, quality: 12, motionRatio: motionRatio, message: 'Ortam çok karanlık, ışığı aç.' };
    }
    if (ovalMean > 228) {
      return { ok: false, faceFound: false, quality: 18, motionRatio: motionRatio, message: 'Işık çok parlak, açıyı değiştir.' };
    }

    var minSkinPixels = forEnrollment ? 150 : 75;
    if (skinX.length < minSkinPixels) {
      return { ok: false, faceFound: false, quality: Math.round(Math.min(40, ovalSkinRatio * 140)), motionRatio: motionRatio, message: 'Yüzünü çerçevenin içine yerleştir.' };
    }

    // Boyun/el gürültüsünü azaltmak için kırpılmış centroid
    var sumX = 0, sumY = 0, i;
    for (i = 0; i < skinX.length; i++) {
      sumX += skinX[i];
      sumY += skinY[i];
    }
    var meanX = sumX / skinX.length;
    var meanY = sumY / skinY.length;

    var varX = 0, varY = 0;
    for (i = 0; i < skinX.length; i++) {
      varX += (skinX[i] - meanX) * (skinX[i] - meanX);
      varY += (skinY[i] - meanY) * (skinY[i] - meanY);
    }
    var stdX = Math.sqrt(varX / skinX.length);
    var stdY = Math.sqrt(varY / skinY.length);

    var tx = 0, ty = 0, tCount = 0;
    for (i = 0; i < skinX.length; i++) {
      if (Math.abs(skinX[i] - meanX) <= stdX * 2.0 && Math.abs(skinY[i] - meanY) <= stdY * 2.0) {
        tx += skinX[i];
        ty += skinY[i];
        tCount++;
      }
    }
    var cx = tCount ? (tx / tCount) : meanX;
    var cy = tCount ? (ty / tCount) : meanY;

    var side = Math.round(Math.max(stdX * 4.4, stdY * 3.8));
    side = Math.max(46, Math.min(106, side));
    var cropX = Math.round(cx - side / 2);
    // Boyun etkisi için merkezi hafif yukarı al
    var cropY = Math.round(cy - side * 0.54);
    cropX = Math.max(0, Math.min(WORK_W - side, cropX));
    cropY = Math.max(0, Math.min(WORK_H - side, cropY));

    // Kırpılan yüzü 36x36 kanvasa çiz ve normalize et
    descCtx.drawImage(workCanvas, cropX, cropY, side, side, 0, 0, DESC_SIZE, DESC_SIZE);
    var dImg = descCtx.getImageData(0, 0, DESC_SIZE, DESC_SIZE).data;
    var nPix = DESC_SIZE * DESC_SIZE;
    var grayRaw = new Array(nPix);
    var gSum = 0;
    var gSq = 0;

    for (i = 0; i < nPix; i++) {
      var di = i * 4;
      var lumD = 0.299 * dImg[di] + 0.587 * dImg[di + 1] + 0.114 * dImg[di + 2];
      grayRaw[i] = lumD;
      gSum += lumD;
      gSq += lumD * lumD;
    }

    var gMean = gSum / nPix;
    var gStd = Math.sqrt(Math.max(1, (gSq / nPix) - gMean * gMean));

    if (forEnrollment && (ovalSkinRatio < 0.20 || gStd < 16)) {
      return {
        ok: false,
        faceFound: true,
        quality: Math.round(Math.min(55, ovalSkinRatio * 120 + gStd)),
        motionRatio: motionRatio,
        message: 'Biraz daha yaklaş ve yüzünün net aydınlandığından emin ol.'
      };
    }

    // Kontrast dengeleme (ışık değişimlerine dayanıklılık için)
    var gray = new Array(nPix);
    for (i = 0; i < nPix; i++) {
      var normVal = ((grayRaw[i] - gMean) / (gStd * 2.2)) * 127 + 128;
      gray[i] = Math.max(0, Math.min(255, normVal));
    }

    // 1) Sobel Kenar Yönelim Haritası (6x6 hücre x 4 yön = 144 özellik)
    var edges = new Array(144);
    for (i = 0; i < 144; i++) edges[i] = 0;

    for (var py = 1; py < DESC_SIZE - 1; py++) {
      for (var px = 1; px < DESC_SIZE - 1; px++) {
        var tl = gray[(py - 1) * DESC_SIZE + (px - 1)];
        var tc = gray[(py - 1) * DESC_SIZE + px];
        var tr = gray[(py - 1) * DESC_SIZE + (px + 1)];
        var ml = gray[py * DESC_SIZE + (px - 1)];
        var mr = gray[py * DESC_SIZE + (px + 1)];
        var bl = gray[(py + 1) * DESC_SIZE + (px - 1)];
        var bc = gray[(py + 1) * DESC_SIZE + px];
        var br = gray[(py + 1) * DESC_SIZE + (px + 1)];

        var gx = -tl + tr - 2 * ml + 2 * mr - bl + br;
        var gy = -tl - 2 * tc - tr + bl + 2 * bc + br;
        var mag = Math.sqrt(gx * gx + gy * gy);
        if (mag < 2) continue;

        var ang = Math.atan2(gy, gx);
        if (ang < 0) ang += Math.PI;
        var fBin = (ang / Math.PI) * 4;
        var b0 = Math.floor(fBin) % 4;
        var b1 = (b0 + 1) % 4;
        var w1 = fBin - Math.floor(fBin);

        var cellX = Math.floor(px / 6);
        var cellY = Math.floor(py / 6);
        var offset = (cellY * 6 + cellX) * 4;
        edges[offset + b0] += mag * (1 - w1);
        edges[offset + b1] += mag * w1;
      }
    }
    for (i = 0; i < 144; i++) {
      edges[i] = Math.sqrt(edges[i]);
    }

    // 2) Normalize Parlaklık Haritası (12x12 = 144 blok)
    var luma = new Array(144);
    for (var by = 0; by < 12; by++) {
      for (var bx = 0; bx < 12; bx++) {
        var bSum = 0;
        for (var sy = 0; sy < 3; sy++) {
          for (var sx = 0; sx < 3; sx++) {
            bSum += gray[(by * 3 + sy) * DESC_SIZE + (bx * 3 + sx)];
          }
        }
        luma[by * 12 + bx] = bSum / 9;
      }
    }

    var descriptor = {
      edges: normalizeZeroMeanUnit(edges),
      luma: normalizeZeroMeanUnit(luma),
      cb: Math.round((cbSum / skinX.length) * 10) / 10,
      cr: Math.round((crSum / skinX.length) * 10) / 10
    };

    var lightScore = Math.max(0, 1 - Math.abs(ovalMean - 135) / 110);
    var sizeScore = Math.min(1, ovalSkinRatio / 0.48);
    var sharpScore = Math.min(1, gStd / 42);
    var quality = Math.round((lightScore * 0.35 + sizeScore * 0.40 + sharpScore * 0.25) * 100);

    return {
      ok: true,
      faceFound: true,
      quality: Math.max(40, Math.min(100, quality)),
      motionRatio: motionRatio,
      ovalSkinRatio: ovalSkinRatio,
      descriptor: descriptor,
      message: quality >= 72 ? 'Harika! Poz net, kaydedebilirsin.' : 'Yüz algılandı • Daha net ışık daha iyi sonuç verir.'
    };
  }

  function comparePair(a, b) {
    var edgeCorr = dotProduct(a.edges, b.edges);
    var lumaCorr = dotProduct(a.luma, b.luma);
    var raw = edgeCorr * 0.56 + lumaCorr * 0.44;
    if (raw < 0) return 0;

    var cbDiff = a.cb - b.cb;
    var crDiff = a.cr - b.cr;
    var toneDist = Math.sqrt(cbDiff * cbDiff + crDiff * crDiff);
    var toneFactor = toneDist <= 14 ? 1 : Math.max(0.62, 1 - (toneDist - 14) * 0.016);

    return Math.round(Math.max(0, Math.min(1, raw * toneFactor)) * 100);
  }

  function scoreAgainstBank(descriptor) {
    if (!faceBank.length || !descriptor) return 0;
    var scores = [];
    for (var i = 0; i < faceBank.length; i++) {
      scores.push(comparePair(descriptor, faceBank[i]));
    }
    scores.sort(function (x, y) { return y - x; });
    if (scores.length === 1) return scores[0];
    return Math.round(scores[0] * 0.65 + scores[1] * 0.35);
  }

  // Kayıt sihirbazı: örnek kaydetme
  function captureSample(resetFirst) {
    var res = inspectCurrentFrame(true);
    if (!res.ok || !res.descriptor) {
      return { ok: false, message: res.message, count: faceBank.length };
    }
    if (resetFirst) {
      faceBank = [];
    }
    if (faceBank.length >= MAX_SAMPLES) {
      faceBank.shift();
    }
    faceBank.push(res.descriptor);
    saveBank();
    return {
      ok: true,
      count: faceBank.length,
      quality: res.quality,
      message: 'Örnek kaydedildi (' + faceBank.length + ')'
    };
  }

  // Kayıtlı örneklerin kendi iç tutarlılığı ve önerilen eşik
  function evaluateBankQuality() {
    if (faceBank.length < 2) {
      return { consistency: 75, recommended: 68 };
    }
    var sum = 0;
    var count = 0;
    for (var i = 0; i < faceBank.length; i++) {
      var bestOther = 0;
      for (var j = 0; j < faceBank.length; j++) {
        if (i === j) continue;
        var s = comparePair(faceBank[i], faceBank[j]);
        if (s > bestOther) bestOther = s;
      }
      sum += bestOther;
      count++;
    }
    var avg = Math.round(sum / count);
    var rec = Math.max(55, Math.min(82, avg - 12));
    return { consistency: avg, recommended: rec };
  }

  function processLoop() {
    if (!running) return;

    var res = inspectCurrentFrame(false);
    var now = Date.now();
    var cooldownMs = config.cooldownSec * 1000;
    var absentMs = 6000;

    var minMotion = Math.max(0.03, 0.14 - (config.sensitivity - 1) * 0.011);
    var isPresent = res.faceFound && (res.ovalSkinRatio > 0.10 || res.motionRatio > minMotion);

    if (isPresent) {
      lastSeenAnyTime = now;
    }

    var matchScore = 0;
    if (res.descriptor && faceBank.length > 0) {
      matchScore = scoreAgainstBank(res.descriptor);
    }

    // Canlı geri bildirim
    onLiveCb({
      score: matchScore,
      faceFound: res.faceFound,
      quality: res.quality || 0,
      hint: res.message || '',
      state: state
    });

    if (state === 'READY') {
      if (config.mode === 'strict' && faceBank.length > 0) {
        if (res.faceFound && matchScore >= config.threshold) {
          confirmStreak++;
          unknownStreak = 0;
          onStatusCb('active', 'Doğrulanıyor... (%' + matchScore + ')');
          if (confirmStreak >= 2) {
            state = 'COOLDOWN';
            lastTriggerTime = now;
            confirmStreak = 0;
            onStatusCb('match', 'Arda doğrulandı (%' + matchScore + ')');
            onDetectCb({ mode: 'strict', score: matchScore });
          }
        } else if (res.faceFound && res.ovalSkinRatio > 0.16) {
          confirmStreak = 0;
          unknownStreak++;
          if (unknownStreak >= 3) {
            onStatusCb('active', 'Farklı kişi veya açı (%' + matchScore + ')');
          }
        } else {
          confirmStreak = 0;
          unknownStreak = 0;
          onStatusCb('active', 'Kamera aktif • Yüz bekleniyor');
        }
      } else {
        // Hızlı varlık modu (kayıt yoksa veya presence seçiliyse)
        if (isPresent && res.motionRatio > minMotion * 0.7) {
          confirmStreak++;
          if (confirmStreak >= 2) {
            state = 'COOLDOWN';
            lastTriggerTime = now;
            confirmStreak = 0;
            onStatusCb('match', 'Giriş algılandı');
            onDetectCb({ mode: 'presence', score: matchScore });
          }
        } else {
          confirmStreak = 0;
          onStatusCb('active', faceBank.length === 0 ? 'Kayıt yok • Hızlı mod aktif' : 'Kamera aktif • Giriş bekleniyor');
        }
      }
    } else if (state === 'COOLDOWN') {
      if (now - lastTriggerTime > cooldownMs) {
        state = 'WAIT_LEAVE';
        onStatusCb('active', 'Odadan çıkış bekleniyor...');
      }
    } else if (state === 'WAIT_LEAVE') {
      if (now - lastSeenAnyTime > absentMs) {
        state = 'READY';
        confirmStreak = 0;
        unknownStreak = 0;
        onStatusCb('active', 'Kamera aktif • Yüz bekleniyor');
      }
    }
  }

  return {
    init: init,
    start: start,
    stop: stop,
    setConfig: setConfig,
    inspectCurrentFrame: inspectCurrentFrame,
    captureSample: captureSample,
    evaluateBankQuality: evaluateBankQuality,
    getSampleCount: getSampleCount,
    clearBank: clearBank,
    isRunning: function () { return running; },
    ensurePlaying: ensurePlaying
  };
})();
