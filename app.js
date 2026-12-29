/* ==========================================================================
   MARK & MASHA OS • Release 2027
   Основная логика, интерактив, Web Audio SFX, виниловый плеер и пасхалки
   100% автономно без внешних библиотек и без ES-модулей (работает на file:///)
   ========================================================================== */

(function () {
  "use strict";

  var DATA = window.APP_DATA;
  if (!DATA) return;

  /* ------------------------------------------------------------------------
     УТИЛИТЫ И ХРАНИЛИЩЕ
     ------------------------------------------------------------------------ */
  var STORAGE_DATES_KEY = "mm2027_dates_state_v1";
  var STORAGE_CUSTOM_CONFLICT_KEY = "mm2027_custom_conflicts_v1";

  function safeReadStorage(key, fallback) {
    try {
      var raw = window.localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch (e) {
      return fallback;
    }
  }

  function safeWriteStorage(key, value) {
    try {
      window.localStorage.setItem(key, JSON.stringify(value));
    } catch (e) {
      // Игнорируем ограничения приватного режима / file://
    }
  }

  function $(id) {
    return document.getElementById(id);
  }

  function pad2(num) {
    return num < 10 ? "0" + num : String(num);
  }

  /* ------------------------------------------------------------------------
     ПАСХАЛКА В DEVTOOLS CONSOLE (F12)
     ------------------------------------------------------------------------ */
  function printConsoleEasterEgg() {
    var heart = [
      "      ***       ***      ",
      "    *******   *******    ",
      "   ********* *********   ",
      "   *******************   ",
      "    *****************    ",
      "      *************      ",
      "        *********        ",
      "          *****          ",
      "            *            "
    ].join("\n");

    try {
      console.log(
        "%c" + heart + "\n%cMARK & MASHA OS • RELEASE 2027\n%c" + DATA.easterEggs.consoleMessage,
        "color: #E5C17B; font-weight: bold; font-family: monospace; line-height: 1.15;",
        "color: #7C83FD; font-size: 14px; font-weight: bold; font-family: monospace; padding: 6px 0;",
        "color: #F6E2B3; background: #11131A; font-size: 13px; padding: 10px 14px; border-radius: 8px; border: 1px solid #E5C17B; line-height: 1.55;"
      );
    } catch (e) {
      // noop
    }
  }

  /* ------------------------------------------------------------------------
     УВЕДОМЛЕНИЯ (TOASTS)
     ------------------------------------------------------------------------ */
  function showToast(message, duration) {
    var container = $("toastContainer");
    if (!container) return;
    var toast = document.createElement("div");
    toast.className = "toast-pill";
    toast.textContent = message;
    container.appendChild(toast);

    setTimeout(function () {
      toast.classList.add("is-out");
      setTimeout(function () {
        if (toast.parentNode) toast.parentNode.removeChild(toast);
      }, 320);
    }, duration || 3600);
  }

  /* ------------------------------------------------------------------------
     СИСТЕМНЫЕ ТАКТИЛЬНЫЕ ЗВУКИ (WEB AUDIO API)
     ------------------------------------------------------------------------ */
  var sfx = {
    ctx: null,
    muted: false,
    lastScratchTs: 0,

    ensureContext: function () {
      if (this.muted) return null;
      var AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;
      if (!this.ctx) {
        this.ctx = new AudioCtx();
      }
      if (this.ctx.state === "suspended") {
        this.ctx.resume().catch(function () {});
      }
      return this.ctx;
    },

    playTypeTick: function () {
      var ctx = this.ensureContext();
      if (!ctx) return;
      var now = ctx.currentTime;
      var osc = ctx.createOscillator();
      var gain = ctx.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(620 + Math.random() * 240, now);
      osc.frequency.exponentialRampToValueAtTime(180, now + 0.024);
      gain.gain.setValueAtTime(0.028, now);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.028);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.03);
    },

    playClick: function (pitch) {
      var ctx = this.ensureContext();
      if (!ctx) return;
      var now = ctx.currentTime;
      var osc = ctx.createOscillator();
      var gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(pitch || 540, now);
      osc.frequency.exponentialRampToValueAtTime((pitch || 540) * 0.55, now + 0.045);
      gain.gain.setValueAtTime(0.055, now);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.05);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.055);
    },

    playScratch: function () {
      var ts = Date.now();
      if (ts - this.lastScratchTs < 65) return;
      this.lastScratchTs = ts;
      var ctx = this.ensureContext();
      if (!ctx) return;

      var bufferSize = Math.floor(ctx.sampleRate * 0.045);
      var buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      var output = buffer.getChannelData(0);
      for (var i = 0; i < bufferSize; i++) {
        output[i] = (Math.random() * 2 - 1) * (1 - i / bufferSize);
      }

      var noise = ctx.createBufferSource();
      noise.buffer = buffer;

      var filter = ctx.createBiquadFilter();
      filter.type = "bandpass";
      filter.frequency.value = 2400 + Math.random() * 900;
      filter.Q.value = 1.4;

      var gain = ctx.createGain();
      gain.gain.setValueAtTime(0.045, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.045);

      noise.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      noise.start();
    },

    playRouletteTick: function (progress) {
      var ctx = this.ensureContext();
      if (!ctx) return;
      var now = ctx.currentTime;
      var osc = ctx.createOscillator();
      var gain = ctx.createGain();
      osc.type = "triangle";
      var freq = 760 - (progress || 0) * 240;
      osc.frequency.setValueAtTime(freq, now);
      osc.frequency.exponentialRampToValueAtTime(220, now + 0.032);
      gain.gain.setValueAtTime(0.06, now);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.036);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.04);
    },

    playChord: function () {
      var ctx = this.ensureContext();
      if (!ctx) return;
      var now = ctx.currentTime;
      // Тёплый мажорный нонаккорд (Cmaj9)
      var notes = [261.63, 329.63, 392.0, 493.88, 587.33];
      notes.forEach(function (freq, idx) {
        var osc = ctx.createOscillator();
        var gain = ctx.createGain();
        osc.type = idx % 2 === 0 ? "sine" : "triangle";
        var start = now + idx * 0.055;
        osc.frequency.setValueAtTime(freq, start);
        gain.gain.setValueAtTime(0.0001, start);
        gain.gain.linearRampToValueAtTime(0.052, start + 0.05);
        gain.gain.exponentialRampToValueAtTime(0.0001, start + 1.35);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(start);
        osc.stop(start + 1.4);
      });
    },

    playFirework: function () {
      var ctx = this.ensureContext();
      if (!ctx) return;
      var now = ctx.currentTime;

      // Мягкий салютный хлопок + золотой перезвон
      var bufSize = Math.floor(ctx.sampleRate * 0.16);
      var buf = ctx.createBuffer(1, bufSize, ctx.sampleRate);
      var data = buf.getChannelData(0);
      for (var i = 0; i < bufSize; i++) {
        data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / bufSize, 2.2);
      }
      var src = ctx.createBufferSource();
      src.buffer = buf;

      var lp = ctx.createBiquadFilter();
      lp.type = "lowpass";
      lp.frequency.setValueAtTime(1100, now);
      lp.frequency.exponentialRampToValueAtTime(240, now + 0.16);

      var g = ctx.createGain();
      g.gain.setValueAtTime(0.09, now);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.16);

      src.connect(lp);
      lp.connect(g);
      g.connect(ctx.destination);
      src.start(now);

      [880, 1174.66, 1318.51].forEach(function (f, i) {
        var osc = ctx.createOscillator();
        var og = ctx.createGain();
        osc.type = "sine";
        var st = now + 0.06 + i * 0.06;
        osc.frequency.setValueAtTime(f, st);
        og.gain.setValueAtTime(0.025, st);
        og.gain.exponentialRampToValueAtTime(0.0001, st + 0.55);
        osc.connect(og);
        og.connect(ctx.destination);
        osc.start(st);
        osc.stop(st + 0.58);
      });
    },

    playCorgiBark: function () {
      var ctx = this.ensureContext();
      if (!ctx) return;
      var now = ctx.currentTime;
      [0, 0.16].forEach(function (offset) {
        var osc = ctx.createOscillator();
        var gain = ctx.createGain();
        osc.type = "triangle";
        osc.frequency.setValueAtTime(520, now + offset);
        osc.frequency.exponentialRampToValueAtTime(780, now + offset + 0.05);
        osc.frequency.exponentialRampToValueAtTime(420, now + offset + 0.11);
        gain.gain.setValueAtTime(0.065, now + offset);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + offset + 0.12);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now + offset);
        osc.stop(now + offset + 0.13);
      });
    }
  };

  /* ------------------------------------------------------------------------
     ВИНИЛОВЫЙ ПРОИГРЫВАТЕЛЬ + FALLBACK WEB AUDIO ЭМБИЕНТ С ПОТРЕСКИВАНИЕМ
     Строго БЕЗ createMediaElementSource для <audio id="bgAudio">!
     ------------------------------------------------------------------------ */
  var vinylPlayer = {
    audioEl: null,
    isPlaying: false,
    usingFallback: false,
    audioFailed: false,
    volume: 0.6,
    ambientCtx: null,
    ambientMaster: null,
    ambientNodes: [],
    chordTimer: null,
    eqBars: [],

    init: function () {
      var self = this;
      this.audioEl = $("bgAudio");
      var volumeSlider = $("vinylVolumeSlider");
      var playBtn = $("vinylPlayBtn");
      var deck = $("turntableDeck");
      var collapseBtn = $("vinylCollapseBtn");
      var miniPill = $("vinylMiniPill");
      var trackTitle = $("vinylTrackTitle");

      if (trackTitle) {
        trackTitle.textContent = DATA.meta.audioTrackTitle;
        trackTitle.title = DATA.meta.audioTrackTitle;
      }
      var trackSub = $("vinylTrackSub");
      if (trackSub && DATA.meta.audioTrackArtist) {
        trackSub.textContent = DATA.meta.audioTrackArtist;
        trackSub.title = DATA.meta.audioTrackArtist;
      }
      if (this.audioEl) {
        this.audioEl.volume = this.volume;
        if (this.audioEl.error || this.audioEl.networkState === 3) {
          this.audioFailed = true;
        }
        this.audioEl.addEventListener("canplay", function () {
          self.audioFailed = false;
        });
        this.audioEl.addEventListener("error", function () {
          self.audioFailed = true;
          if (self.isPlaying && !self.usingFallback) {
            self.startAmbientFallback();
          }
        });
        if (this.audioEl.getAttribute("src") !== DATA.meta.audioSrc) {
          this.audioEl.src = DATA.meta.audioSrc;
        }
      }

      if (volumeSlider) {
        volumeSlider.value = String(this.volume);
        volumeSlider.addEventListener("input", function () {
          self.setVolume(parseFloat(volumeSlider.value));
        });
      }

      if (playBtn) {
        playBtn.addEventListener("click", function () {
          sfx.playClick(520);
          self.toggle();
        });
      }

      if (deck) {
        deck.addEventListener("click", function () {
          sfx.playClick(520);
          self.toggle();
        });
        deck.addEventListener("keydown", function (e) {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            self.toggle();
          }
        });
      }

      if (collapseBtn) {
        collapseBtn.addEventListener("click", function () {
          sfx.playClick(460);
          self.setCollapsed(true);
        });
      }

      if (miniPill) {
        miniPill.addEventListener("click", function () {
          sfx.playClick(560);
          self.setCollapsed(false);
        });
      }

      // На узких мобильных стартуем аккуратно свёрнутым, чтобы не перекрывать контент
      if (window.innerWidth <= 520) {
        this.setCollapsed(true);
      }

      this.initEqualizer();
    },

    setCollapsed: function (collapsed) {
      var root = $("vinylPlayer");
      var miniPill = $("vinylMiniPill");
      if (!root || !miniPill) return;
      root.classList.toggle("is-collapsed", collapsed);
      miniPill.classList.toggle("hidden", !collapsed);
    },

    setVolume: function (val) {
      this.volume = Math.max(0, Math.min(1, val));
      if (this.audioEl) {
        this.audioEl.volume = this.volume;
      }
      if (this.ambientMaster && this.ambientCtx) {
        this.ambientMaster.gain.setTargetAtTime(this.volume * 0.42, this.ambientCtx.currentTime, 0.08);
      }
    },

    updateUI: function () {
      var root = $("vinylPlayer");
      var playIcon = $("vinylPlayIcon");
      var pauseIcon = $("vinylPauseIcon");
      var trackTitle = $("vinylTrackTitle");
      var trackSub = $("vinylTrackSub");

      if (root) root.classList.toggle("is-playing", this.isPlaying);
      if (playIcon) playIcon.classList.toggle("hidden", this.isPlaying);
      if (pauseIcon) pauseIcon.classList.toggle("hidden", !this.isPlaying);

      if (this.usingFallback) {
        if (trackTitle) trackTitle.textContent = DATA.meta.audioFallbackTitle;
        if (trackSub) trackSub.textContent = "Ambient Synth • Vinyl Crackle";
      } else {
        if (trackTitle) trackTitle.textContent = DATA.meta.audioTrackTitle;
        if (trackSub) {
          trackSub.textContent = DATA.meta.audioTrackArtist || "33⅓ RPM • Ruby Edition";
        }
      }
    },

    toggle: function () {
      if (this.isPlaying) {
        this.pause();
      } else {
        this.play();
      }
    },

    play: function () {
      var self = this;
      if (this.isPlaying) return;

      // Если аудиофайл заведомо не загрузился — сразу запускаем тёплый виниловый эмбиент
      if (this.audioFailed || !this.audioEl || this.audioEl.error || this.audioEl.networkState === 3) {
        this.audioFailed = true;
        this.startAmbientFallback();
        return;
      }

      var playPromise;
      try {
        playPromise = this.audioEl.play();
      } catch (e) {
        this.audioFailed = true;
        this.startAmbientFallback();
        return;
      }

      if (playPromise && typeof playPromise.then === "function") {
        playPromise
          .then(function () {
            self.isPlaying = true;
            self.usingFallback = false;
            self.updateUI();
          })
          .catch(function () {
            self.audioFailed = true;
            self.startAmbientFallback();
          });
      } else {
        this.isPlaying = true;
        this.usingFallback = false;
        this.updateUI();
      }
    },

    pause: function () {
      this.isPlaying = false;
      if (this.audioEl && !this.audioEl.paused) {
        this.audioEl.pause();
      }
      this.stopAmbientFallback();
      this.updateUI();
    },

    startAmbientFallback: function () {
      var AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) {
        this.isPlaying = true;
        this.usingFallback = true;
        this.updateUI();
        return;
      }

      this.stopAmbientFallback();
      if (!this.ambientCtx) {
        this.ambientCtx = new AudioCtx();
      }
      if (this.ambientCtx.state === "suspended") {
        this.ambientCtx.resume().catch(function () {});
      }

      var ctx = this.ambientCtx;
      var master = ctx.createGain();
      master.gain.setValueAtTime(0.0001, ctx.currentTime);
      master.gain.linearRampToValueAtTime(this.volume * 0.42, ctx.currentTime + 1.2);
      master.connect(ctx.destination);
      this.ambientMaster = master;

      // 1. Деликатное тёплое потрескивание винила (loop buffer 3.5 сек)
      var sampleRate = ctx.sampleRate;
      var length = Math.floor(sampleRate * 3.5);
      var crackleBuffer = ctx.createBuffer(1, length, sampleRate);
      var channel = crackleBuffer.getChannelData(0);
      for (var i = 0; i < length; i++) {
        // Едва слышный тёплый аналоговый шум + редкие мягкие виниловые искорки
        var sample = (Math.random() * 2 - 1) * 0.015;
        if (Math.random() < 0.00065) {
          sample += (Math.random() * 2 - 1) * (0.28 + Math.random() * 0.35);
        }
        channel[i] = sample;
      }

      var crackleSrc = ctx.createBufferSource();
      crackleSrc.buffer = crackleBuffer;
      crackleSrc.loop = true;

      var crackleFilter = ctx.createBiquadFilter();
      crackleFilter.type = "bandpass";
      crackleFilter.frequency.value = 1800;
      crackleFilter.Q.value = 0.7;

      var crackleGain = ctx.createGain();
      crackleGain.gain.value = 0.24;

      crackleSrc.connect(crackleFilter);
      crackleFilter.connect(crackleGain);
      crackleGain.connect(master);
      crackleSrc.start();

      // 2. Тёплый мягкий эмбиент-пад (медленно дышащие аккорды)
      var padFilter = ctx.createBiquadFilter();
      padFilter.type = "lowpass";
      padFilter.frequency.value = 640;
      padFilter.Q.value = 0.8;

      var padGain = ctx.createGain();
      padGain.gain.value = 0.22;

      padFilter.connect(padGain);
      padGain.connect(master);

      var chords = [
        [130.81, 196.0, 246.94, 293.66, 329.63], // Cmaj9
        [174.61, 220.0, 261.63, 329.63, 392.0],  // Fmaj9
        [146.83, 220.0, 261.63, 329.63, 349.23], // Dm9
        [196.0, 246.94, 293.66, 329.63, 440.0]   // G6/9
      ];
      var chordIdx = 0;

      var oscs = chords[0].map(function (freq, idx) {
        var osc = ctx.createOscillator();
        osc.type = idx === 0 ? "sine" : "triangle";
        osc.frequency.setValueAtTime(freq, ctx.currentTime);
        osc.detune.setValueAtTime((idx - 2) * 3.5, ctx.currentTime);
        var voiceGain = ctx.createGain();
        voiceGain.gain.value = idx === 0 ? 0.34 : 0.16;
        osc.connect(voiceGain);
        voiceGain.connect(padFilter);
        osc.start();
        return osc;
      });

      this.ambientNodes = [crackleSrc].concat(oscs);

      // Медленная плавная смена аккорда каждые 5.2 секунды
      this.chordTimer = window.setInterval(function () {
        if (!vinylPlayer.ambientCtx) return;
        chordIdx = (chordIdx + 1) % chords.length;
        var nextChord = chords[chordIdx];
        var t = vinylPlayer.ambientCtx.currentTime;
        oscs.forEach(function (osc, i) {
          osc.frequency.setTargetAtTime(nextChord[i], t, 0.9);
        });
      }, 5200);

      this.isPlaying = true;
      this.usingFallback = true;
      this.updateUI();
    },

    stopAmbientFallback: function () {
      if (this.chordTimer) {
        clearInterval(this.chordTimer);
        this.chordTimer = null;
      }
      if (this.ambientNodes.length) {
        this.ambientNodes.forEach(function (node) {
          try {
            node.stop();
          } catch (e) {}
        });
        this.ambientNodes = [];
      }
      if (this.ambientMaster) {
        try {
          this.ambientMaster.disconnect();
        } catch (e) {}
        this.ambientMaster = null;
      }
    },

    initEqualizer: function () {
      var canvas = $("eqCanvas");
      if (!canvas) return;
      var ctx = canvas.getContext("2d");
      var barCount = 18;
      for (var i = 0; i < barCount; i++) {
        this.eqBars.push({
          h: 3,
          phase: i * 0.55,
          speed: 0.08 + (i % 5) * 0.025
        });
      }

      var self = this;
      function drawEq() {
        if (!document.hidden) {
          ctx.clearRect(0, 0, canvas.width, canvas.height);
          var gap = 3;
          var barW = (canvas.width - gap * (barCount - 1) - 8) / barCount;
          var volScale = Math.max(0.25, self.volume);

          for (var i = 0; i < barCount; i++) {
            var b = self.eqBars[i];
            var target = 3;
            if (self.isPlaying) {
              b.phase += b.speed;
              var wave = (Math.sin(b.phase) * 0.5 + 0.5) * (Math.cos(b.phase * 0.63 + i) * 0.4 + 0.6);
              target = 4 + wave * 19 * volScale;
            }
            b.h += (target - b.h) * 0.22;

            var x = 4 + i * (barW + gap);
            var y = canvas.height - b.h - 2;
            var grad = ctx.createLinearGradient(x, y, x, canvas.height);
            grad.addColorStop(0, "#F6E2B3");
            grad.addColorStop(0.55, "#E5C17B");
            grad.addColorStop(1, "#7C83FD");
            ctx.fillStyle = grad;

            ctx.beginPath();
            ctx.roundRect ? ctx.roundRect(x, y, barW, b.h, 2) : ctx.rect(x, y, barW, b.h);
            ctx.fill();
          }
        }
        window.requestAnimationFrame(drawEq);
      }

      window.requestAnimationFrame(drawEq);
    }
  };

  /* ------------------------------------------------------------------------
     ФОНОВЫЙ CANVAS: ПАРЯЩАЯ ЗОЛОТАЯ ЗВЁЗДНАЯ ПЫЛЬ
     ------------------------------------------------------------------------ */
  function initStarfield() {
    var canvas = $("starfieldCanvas");
    if (!canvas) return;
    var ctx = canvas.getContext("2d");
    var width = 0;
    var height = 0;
    var mouse = { x: 0.5, y: 0.5, tx: 0.5, ty: 0.5 };
    var particles = [];

    function resize() {
      width = canvas.width = window.innerWidth;
      height = canvas.height = window.innerHeight;
      var count = width < 640 ? 34 : 62;
      particles = [];
      for (var i = 0; i < count; i++) {
        particles.push({
          x: Math.random() * width,
          y: Math.random() * height,
          r: 0.8 + Math.random() * 2.1,
          vx: (Math.random() - 0.5) * 0.16,
          vy: -0.06 - Math.random() * 0.2,
          alpha: 0.16 + Math.random() * 0.52,
          phase: Math.random() * Math.PI * 2,
          depth: 0.4 + Math.random() * 1.1,
          isIndigo: Math.random() < 0.24
        });
      }
    }

    window.addEventListener("resize", resize);
    window.addEventListener("pointermove", function (e) {
      mouse.tx = e.clientX / Math.max(1, width);
      mouse.ty = e.clientY / Math.max(1, height);
    });

    resize();

    function animate() {
      if (!document.hidden) {
        ctx.clearRect(0, 0, width, height);
        mouse.x += (mouse.tx - mouse.x) * 0.04;
        mouse.y += (mouse.ty - mouse.y) * 0.04;

        var offsetX = (mouse.x - 0.5) * 28;
        var offsetY = (mouse.y - 0.5) * 22;

        for (var i = 0; i < particles.length; i++) {
          var p = particles[i];
          p.x += p.vx;
          p.y += p.vy;
          p.phase += 0.015;

          if (p.y < -12) {
            p.y = height + 12;
            p.x = Math.random() * width;
          }
          if (p.x < -12) p.x = width + 12;
          if (p.x > width + 12) p.x = -12;

          var px = p.x + offsetX * p.depth;
          var py = p.y + offsetY * p.depth;
          var pulse = p.alpha * (0.65 + 0.35 * Math.sin(p.phase));

          ctx.beginPath();
          ctx.arc(px, py, p.r, 0, Math.PI * 2);
          ctx.fillStyle = p.isIndigo
            ? "rgba(124, 131, 253, " + pulse.toFixed(3) + ")"
            : "rgba(246, 226, 179, " + pulse.toFixed(3) + ")";
          ctx.fill();
        }
      }
      window.requestAnimationFrame(animate);
    }

    window.requestAnimationFrame(animate);
  }

  /* ------------------------------------------------------------------------
     CANVAS ЭФФЕКТОВ: ЗОЛОТОЙ САЛЮТ, КОНФЕТТИ И ИСКОРКИ
     ------------------------------------------------------------------------ */
  var fx = {
    canvas: null,
    ctx: null,
    items: [],
    running: false,

    init: function () {
      this.canvas = $("fxCanvas");
      if (!this.canvas) return;
      this.ctx = this.canvas.getContext("2d");
      var self = this;
      function resize() {
        self.canvas.width = window.innerWidth;
        self.canvas.height = window.innerHeight;
      }
      window.addEventListener("resize", resize);
      resize();
    },

    launchFireworks: function (burstCount) {
      if (!this.canvas) return;
      var count = burstCount || 3;
      var self = this;
      var palette = ["#F6E2B3", "#E5C17B", "#FFFFFF", "#7C83FD", "#D8A651"];

      for (var b = 0; b < count; b++) {
        (function (delay) {
          setTimeout(function () {
            sfx.playFirework();
            var cx = window.innerWidth * (0.22 + Math.random() * 0.56);
            var cy = window.innerHeight * (0.18 + Math.random() * 0.34);
            for (var i = 0; i < 58; i++) {
              var angle = (Math.PI * 2 * i) / 58 + (Math.random() - 0.5) * 0.14;
              var speed = 2.4 + Math.random() * 6.4;
              self.items.push({
                x: cx,
                y: cy,
                vx: Math.cos(angle) * speed,
                vy: Math.sin(angle) * speed - 1.2,
                size: 2.2 + Math.random() * 3.8,
                color: palette[Math.floor(Math.random() * palette.length)],
                alpha: 1,
                decay: 0.011 + Math.random() * 0.01,
                gravity: 0.085,
                shape: i % 3 === 0 ? "rect" : "circle",
                rot: Math.random() * Math.PI,
                vrot: (Math.random() - 0.5) * 0.22
              });
            }
            self.startLoop();
          }, delay);
        })(b * 260);
      }
    },

    launchSparklesAt: function (x, y, count) {
      if (!this.canvas) return;
      var palette = ["#F6E2B3", "#E5C17B", "#FFFFFF", "#7C83FD"];
      var n = count || 26;
      for (var i = 0; i < n; i++) {
        var angle = Math.random() * Math.PI * 2;
        var speed = 1.5 + Math.random() * 4.5;
        this.items.push({
          x: x,
          y: y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 1.4,
          size: 2 + Math.random() * 3,
          color: palette[Math.floor(Math.random() * palette.length)],
          alpha: 1,
          decay: 0.018 + Math.random() * 0.014,
          gravity: 0.09,
          shape: "circle",
          rot: 0,
          vrot: 0
        });
      }
      this.startLoop();
    },

    startLoop: function () {
      if (this.running) return;
      this.running = true;
      var self = this;

      function tick() {
        var ctx = self.ctx;
        ctx.clearRect(0, 0, self.canvas.width, self.canvas.height);

        for (var i = self.items.length - 1; i >= 0; i--) {
          var p = self.items[i];
          p.x += p.vx;
          p.y += p.vy;
          p.vx *= 0.985;
          p.vy += p.gravity;
          p.rot += p.vrot;
          p.alpha -= p.decay;

          if (p.alpha <= 0) {
            self.items.splice(i, 1);
            continue;
          }

          ctx.save();
          ctx.globalAlpha = Math.max(0, p.alpha);
          ctx.fillStyle = p.color;
          ctx.translate(p.x, p.y);
          if (p.shape === "rect") {
            ctx.rotate(p.rot);
            ctx.fillRect(-p.size, -p.size * 0.55, p.size * 2, p.size * 1.1);
          } else {
            ctx.beginPath();
            ctx.arc(0, 0, p.size * 0.72, 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.restore();
        }

        if (self.items.length > 0) {
          window.requestAnimationFrame(tick);
        } else {
          ctx.clearRect(0, 0, self.canvas.width, self.canvas.height);
          self.running = false;
        }
      }

      window.requestAnimationFrame(tick);
    }
  };

  /* ------------------------------------------------------------------------
     ЭКРАН 1: MACOS ТЕРМИНАЛ (SYSTEM BOOT)
     ------------------------------------------------------------------------ */
  function initBootScreen() {
    var bootScreen = $("bootScreen");
    var mainApp = $("mainApp");
    var output = $("terminalOutput");
    var terminalTitle = $("terminalTitle");
    var deployWrap = $("deployActionWrap");
    var deployBtn = $("deployBtn");
    var skipBtn = $("skipBootBtn");

    if (terminalTitle) terminalTitle.textContent = DATA.meta.terminalTitle;

    var cancelled = false;
    var entered = false;

    function formatTerminalLine(rawText) {
      if (rawText.indexOf("[OK]") !== -1) {
        return rawText.replace("[OK]", '<span class="term-ok-tag">[OK]</span>');
      }
      return rawText;
    }

    function enterMainApp(withCelebration) {
      if (entered) return;
      entered = true;
      cancelled = true;

      if (withCelebration) {
        sfx.playChord();
        fx.launchFireworks(3);
        vinylPlayer.play();
      } else {
        sfx.playClick(540);
      }

      bootScreen.classList.add("is-leaving");
      mainApp.classList.remove("hidden");
      mainApp.setAttribute("aria-hidden", "false");

      var vinylEl = $("vinylPlayer");
      if (vinylEl) {
        vinylEl.classList.remove("is-boot-hidden");
        vinylEl.setAttribute("aria-hidden", "false");
      }

      window.requestAnimationFrame(function () {
        mainApp.classList.add("is-visible");
      });

      setTimeout(function () {
        bootScreen.classList.add("hidden");
      }, 860);
    }

    if (skipBtn) {
      skipBtn.addEventListener("click", function () {
        enterMainApp(false);
      });
    }

    if (deployBtn) {
      deployBtn.addEventListener("click", function () {
        enterMainApp(true);
      });
    }

    // Эффект посимвольной печати строк
    var lines = DATA.bootLines;
    var lineIndex = 0;

    function typeNextLine() {
      if (cancelled) return;
      if (lineIndex >= lines.length) {
        deployWrap.classList.remove("hidden");
        return;
      }

      var item = lines[lineIndex];
      var lineEl = document.createElement("div");
      lineEl.className = "term-line tone-" + (item.tone || "default");
      output.appendChild(lineEl);

      var text = item.text;
      var charIdx = 0;

      function typeChar() {
        if (cancelled) return;
        charIdx += 1;
        var slice = text.slice(0, charIdx);
        lineEl.innerHTML = formatTerminalLine(slice);

        if (charIdx % 3 === 0) {
          sfx.playTypeTick();
        }

        if (charIdx < text.length) {
          var speed = 15 + Math.random() * 14;
          setTimeout(typeChar, speed);
        } else {
          lineIndex += 1;
          setTimeout(typeNextLine, 190);
        }
      }

      typeChar();
    }

    setTimeout(typeNextLine, 340);
  }

  /* ------------------------------------------------------------------------
     ФОТОГРАФИИ, FALLBACK-ЗАГЛУШКИ И ЛАЙТБОКС
     ------------------------------------------------------------------------ */
  var allPhotos = [];
  var lightboxIndex = 0;

  function buildPhotoFallbackNode(fallbackName) {
    var box = document.createElement("div");
    box.className = "photo-fallback";
    box.innerHTML =
      '<div class="photo-fallback-icon" aria-hidden="true">' +
      '<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">' +
      '<path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"></path>' +
      '<circle cx="12" cy="13" r="4"></circle>' +
      "</svg></div>" +
      '<div class="photo-fallback-title">Добавьте ' +
      fallbackName +
      "</div>" +
      '<div class="photo-fallback-sub">Фото появится здесь автоматически</div>';
    return box;
  }

  function buildPhotoInner(photoObj) {
    var inner = document.createElement("div");
    inner.className = "photo-inner";

    var img = document.createElement("img");
    img.src = photoObj.src;
    img.alt = photoObj.alt || photoObj.title || "Марк и Маша";
    img.loading = "lazy";
    if (photoObj.objectPosition) {
      img.style.objectPosition = photoObj.objectPosition;
    }

    img.addEventListener("error", function () {
      photoObj._missing = true;
      inner.innerHTML = "";
      inner.appendChild(buildPhotoFallbackNode(photoObj.fallbackName || photoObj.src));
    });

    var hint = document.createElement("span");
    hint.className = "photo-zoom-hint";
    hint.setAttribute("aria-hidden", "true");
    hint.innerHTML =
      '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' +
      '<circle cx="11" cy="11" r="8"></circle><line x1="21" y1="21" x2="16.65" y2="16.65"></line>' +
      '<line x1="11" y1="8" x2="11" y2="14"></line><line x1="8" y1="11" x2="14" y2="11"></line>' +
      "</svg>";

    inner.appendChild(img);
    inner.appendChild(hint);
    return inner;
  }

  function renderLightboxPhoto() {
    var photo = allPhotos[lightboxIndex];
    if (!photo) return;
    var wrap = $("lightboxMediaWrap");
    var version = $("lightboxVersion");
    var counter = $("lightboxCounter");
    var title = $("lightboxTitle");
    var caption = $("lightboxCaption");

    wrap.innerHTML = "";
    if (photo._missing) {
      wrap.appendChild(buildPhotoFallbackNode(photo.fallbackName || photo.src));
    } else {
      var img = document.createElement("img");
      img.src = photo.src;
      img.alt = photo.title || "Фото";
      img.addEventListener("error", function () {
        photo._missing = true;
        wrap.innerHTML = "";
        wrap.appendChild(buildPhotoFallbackNode(photo.fallbackName || photo.src));
      });
      wrap.appendChild(img);
    }

    version.textContent = photo.version || "v2027.0";
    counter.textContent = lightboxIndex + 1 + " / " + allPhotos.length;
    title.textContent = photo.title || "";
    caption.textContent = photo.caption || "";
  }

  function openLightbox(index) {
    lightboxIndex = (index + allPhotos.length) % allPhotos.length;
    sfx.playClick(600);
    renderLightboxPhoto();
    $("lightbox").classList.remove("hidden");
    document.body.classList.add("no-scroll");
  }

  function closeLightbox() {
    var lb = $("lightbox");
    if (lb.classList.contains("hidden")) return;
    sfx.playClick(420);
    lb.classList.add("hidden");
    document.body.classList.remove("no-scroll");
  }

  function stepLightbox(delta) {
    lightboxIndex = (lightboxIndex + delta + allPhotos.length) % allPhotos.length;
    sfx.playClick(540);
    renderLightboxPhoto();
  }

  function initLightboxEvents() {
    var lb = $("lightbox");
    $("lightboxClose").addEventListener("click", closeLightbox);
    $("lightboxPrev").addEventListener("click", function () {
      stepLightbox(-1);
    });
    $("lightboxNext").addEventListener("click", function () {
      stepLightbox(1);
    });

    lb.addEventListener("click", function (e) {
      if (e.target === lb) closeLightbox();
    });

    // Свайпы в лайтбоксе для смартфонов
    var touchStartX = 0;
    lb.addEventListener(
      "touchstart",
      function (e) {
        touchStartX = e.changedTouches[0].clientX;
      },
      { passive: true }
    );
    lb.addEventListener(
      "touchend",
      function (e) {
        var diff = e.changedTouches[0].clientX - touchStartX;
        if (Math.abs(diff) > 46) {
          stepLightbox(diff > 0 ? -1 : 1);
        }
      },
      { passive: true }
    );
  }

  /* ------------------------------------------------------------------------
     ВКЛАДКА 1: HERO, ГАЛЕРЕЯ CHANGELOG, PULL REQUEST #2027, ПИСЬМО МАМЫ
     ------------------------------------------------------------------------ */
  function initChangelogTab() {
    // Общие тексты
    $("brandTitleText").textContent = DATA.meta.brandTitle;
    $("footerText").textContent = DATA.meta.footerText;

    // Hero
    $("heroBadgeText").textContent = DATA.hero.badge;
    $("heroTitle").textContent = DATA.hero.title;
    $("heroSubtitle").textContent = DATA.hero.subtitle;

    allPhotos = [DATA.hero.photo].concat(DATA.changelogPhotos);

    var heroWrap = $("heroPhotoWrap");
    heroWrap.innerHTML = "";
    heroWrap.appendChild(buildPhotoInner(DATA.hero.photo));
    heroWrap.addEventListener("click", function () {
      openLightbox(0);
    });
    heroWrap.addEventListener("keydown", function (e) {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        openLightbox(0);
      }
    });

    var metricsWrap = $("heroMetrics");
    metricsWrap.innerHTML = "";
    DATA.hero.metrics.forEach(function (m) {
      var pill = document.createElement("div");
      pill.className = "metric-pill";
      pill.innerHTML =
        '<span class="metric-label">' +
        m.label +
        '</span><span class="metric-value">' +
        m.value +
        "</span>";
      metricsWrap.appendChild(pill);
    });

    $("scrollToPrBtn").addEventListener("click", function () {
      sfx.playClick(520);
      $("prSection").scrollIntoView({ behavior: "smooth", block: "start" });
    });

    // Галерея 6 фото
    var grid = $("changelogGrid");
    grid.innerHTML = "";
    DATA.changelogPhotos.forEach(function (photo, i) {
      var photoGlobalIdx = i + 1;
      var card = document.createElement("article");
      card.className = "changelog-card";

      var frame = document.createElement("div");
      frame.className = "photo-frame";
      frame.tabIndex = 0;
      frame.setAttribute("role", "button");
      frame.setAttribute("aria-label", "Открыть фото: " + photo.title);
      frame.appendChild(buildPhotoInner(photo));

      frame.addEventListener("click", function () {
        openLightbox(photoGlobalIdx);
      });
      frame.addEventListener("keydown", function (e) {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          openLightbox(photoGlobalIdx);
        }
      });

      var body = document.createElement("div");
      body.className = "changelog-card-body";
      body.innerHTML =
        '<span class="version-pill">' +
        photo.version +
        "</span>" +
        '<h3 class="changelog-card-title">' +
        photo.title +
        "</h3>" +
        '<p class="changelog-card-caption">' +
        photo.caption +
        "</p>";

      card.appendChild(frame);
      card.appendChild(body);
      grid.appendChild(card);
    });

    // Pull Request #2027
    var pr = DATA.pullRequest;
    $("prTitleText").textContent = pr.title;
    $("prAuthorText").textContent = pr.author;
    $("prTargetBranch").textContent = pr.targetBranch;
    $("prSourceBranch").textContent = pr.sourceBranch;
    $("prFileName").textContent = pr.fileName;
    $("prAddCount").textContent = "+" + pr.additions.length;
    $("prDelCount").textContent = "-" + pr.deletions.length;

    var diffContainer = $("prDiffLines");
    diffContainer.innerHTML = "";
    var lineNo = 1;

    pr.additions.forEach(function (line) {
      var row = document.createElement("div");
      row.className = "diff-line diff-line-add";
      row.innerHTML =
        '<span class="diff-num">' +
        lineNo++ +
        '</span><span class="diff-sign">+</span><span class="diff-code"></span>';
      row.querySelector(".diff-code").textContent = line;
      diffContainer.appendChild(row);
    });

    pr.deletions.forEach(function (line) {
      var row = document.createElement("div");
      row.className = "diff-line diff-line-del";
      row.innerHTML =
        '<span class="diff-num">' +
        lineNo++ +
        '</span><span class="diff-sign">-</span><span class="diff-code"></span>';
      row.querySelector(".diff-code").textContent = line;
      diffContainer.appendChild(row);
    });

    // Письмо мамы
    $("letterGreeting").textContent = DATA.momLetter.greeting;
    var letterBody = $("letterBody");
    letterBody.innerHTML = "";
    DATA.momLetter.paragraphs.forEach(function (text) {
      var p = document.createElement("p");
      p.textContent = text;
      letterBody.appendChild(p);
    });
    $("letterSignedOff").textContent = DATA.momLetter.signedOffBy;

    // Убегающая кнопка Reject
    var rejectBtn = $("rejectPrBtn");
    var approveBtn = $("approvePrBtn");
    var prStage = $("prActionsStage");
    var prMerged = false;
    var dodgeCount = 0;
    var currentTx = 0;
    var currentTy = 0;

    function dodgeRejectButton(e) {
      if (prMerged) return;
      if (e) e.preventDefault();
      sfx.playClick(340 + (dodgeCount % 3) * 80);

      var taunt = pr.rejectTaunts[dodgeCount % pr.rejectTaunts.length];
      rejectBtn.textContent = "❌ " + taunt;
      dodgeCount += 1;

      var btnRect = rejectBtn.getBoundingClientRect();
      var baseLeft = btnRect.left - currentTx;
      var baseRight = btnRect.right - currentTx;
      var minTx = Math.max(-140, 18 - baseLeft);
      var maxTx = Math.min(200, window.innerWidth - 18 - baseRight);

      var nextTx = currentTx;
      if (maxTx > minTx + 20) {
        var preferRight = currentTx <= (minTx + maxTx) / 2;
        var span = maxTx - minTx;
        nextTx = preferRight
          ? minTx + span * (0.62 + Math.random() * 0.34)
          : minTx + span * (0.04 + Math.random() * 0.34);
      } else {
        nextTx = 0;
      }

      var nextTy = (dodgeCount % 2 === 1 ? -1 : 1) * (10 + Math.random() * 14);
      currentTx = Math.round(nextTx);
      currentTy = Math.round(nextTy);

      rejectBtn.style.transform =
        "translate(" + currentTx + "px, " + currentTy + "px)";
    }

    rejectBtn.addEventListener("mouseenter", function () {
      if (window.matchMedia("(pointer: fine)").matches) {
        dodgeRejectButton();
      }
    });
    rejectBtn.addEventListener("click", dodgeRejectButton);

    approveBtn.addEventListener("click", function () {
      if (prMerged) {
        $("momLetterWrap").scrollIntoView({ behavior: "smooth", block: "center" });
        return;
      }
      prMerged = true;
      sfx.playChord();
      fx.launchFireworks(3);

      var statusPill = $("prStatusPill");
      statusPill.classList.remove("status-open");
      statusPill.classList.add("status-merged");
      $("prStatusText").textContent = "MERGED ❤️";

      approveBtn.textContent = "✓ Merged into main ❤️";
      rejectBtn.style.opacity = "0";
      rejectBtn.style.pointerEvents = "none";
      setTimeout(function () {
        rejectBtn.classList.add("hidden");
      }, 320);

      var letterWrap = $("momLetterWrap");
      letterWrap.classList.add("is-open");
      letterWrap.setAttribute("aria-hidden", "false");

      setTimeout(function () {
        letterWrap.scrollIntoView({ behavior: "smooth", block: "start" });
      }, 280);
    });
  }

  /* ------------------------------------------------------------------------
     ВКЛАДКА 2: 27 СВИДАНИЙ (ИНТЕРАКТИВНЫЕ ЗОЛОТЫЕ СКРЕТЧ-КАРТЫ)
     ------------------------------------------------------------------------ */
  var datesState = {
    opened: [],
    done: [],
    custom: [],
    filter: "all"
  };

  function loadDatesState() {
    var saved = safeReadStorage(STORAGE_DATES_KEY, null);
    if (saved && typeof saved === "object") {
      datesState.opened = Array.isArray(saved.opened) ? saved.opened : [];
      datesState.done = Array.isArray(saved.done) ? saved.done : [];
      datesState.custom = Array.isArray(saved.custom) ? saved.custom : [];
    }
  }

  function saveDatesState() {
    safeWriteStorage(STORAGE_DATES_KEY, {
      opened: datesState.opened,
      done: datesState.done,
      custom: datesState.custom
    });
  }

  function getAllDates() {
    return DATA.dates2027.concat(datesState.custom);
  }

  function updateDatesCounters() {
    var all = getAllDates();
    var total = all.length;
    var openedCount = all.filter(function (d) {
      return datesState.opened.indexOf(d.id) !== -1;
    }).length;
    var doneCount = all.filter(function (d) {
      return datesState.done.indexOf(d.id) !== -1;
    }).length;

    $("openedCount").textContent = openedCount + " / " + total;
    $("completedCount").textContent = doneCount + " / " + total;
  }

  function paintGoldFoil(canvas, cardNumber) {
    var rect = canvas.getBoundingClientRect();
    var w = Math.max(220, Math.round(rect.width || 280));
    var h = Math.max(140, Math.round(rect.height || 170));
    var dpr = Math.min(window.devicePixelRatio || 1, 2);

    canvas.width = w * dpr;
    canvas.height = h * dpr;
    var ctx = canvas.getContext("2d");
    ctx.scale(dpr, dpr);

    // Матовая текстурная подложка цвета шампанского золота
    var grad = ctx.createLinearGradient(0, 0, w, h);
    grad.addColorStop(0, "#EBD095");
    grad.addColorStop(0.32, "#D2A75A");
    grad.addColorStop(0.62, "#F3DFB0");
    grad.addColorStop(1, "#B88A3C");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    // Деликатный диагональный металлический штрих
    ctx.save();
    ctx.strokeStyle = "rgba(255, 250, 232, 0.16)";
    ctx.lineWidth = 1;
    for (var x = -h; x < w + h; x += 8) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x + h * 0.65, h);
      ctx.stroke();
    }

    // Нежное зерно матовой фольги
    for (var i = 0; i < 140; i++) {
      ctx.fillStyle =
        i % 2 === 0 ? "rgba(255, 255, 255, 0.14)" : "rgba(70, 48, 12, 0.12)";
      ctx.fillRect(Math.random() * w, Math.random() * h, 1.5, 1.5);
    }

    // Тонкая внутренняя рамка
    ctx.strokeStyle = "rgba(44, 31, 10, 0.24)";
    ctx.lineWidth = 1;
    ctx.strokeRect(10, 10, w - 20, h - 20);

    // Номер карточки и подсказка «Сотри меня ✨»
    ctx.fillStyle = "rgba(28, 20, 8, 0.84)";
    ctx.font = '700 22px "SF Mono", Consolas, monospace';
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("#" + pad2(cardNumber), w / 2, h / 2 - 14);

    ctx.fillStyle = "rgba(35, 25, 10, 0.72)";
    ctx.font = '600 13px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
    ctx.fillText("Сотри меня ✨", w / 2, h / 2 + 16);
    ctx.restore();
  }

  function setupScratchCanvas(canvas, cardObj, onReveal) {
    var ctx = canvas.getContext("2d", { willReadFrequently: true });
    var isDrawing = false;
    var revealed = false;
    var strokeCount = 0;

    function getLocalPoint(e) {
      var rect = canvas.getBoundingClientRect();
      return {
        x: e.clientX - rect.left,
        y: e.clientY - rect.top
      };
    }

    function eraseAt(x, y) {
      var dpr = Math.min(window.devicePixelRatio || 1, 2);
      ctx.save();
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.globalCompositeOperation = "destination-out";
      var brush = ctx.createRadialGradient(x, y, 4, x, y, 26);
      brush.addColorStop(0, "rgba(0,0,0,1)");
      brush.addColorStop(0.75, "rgba(0,0,0,0.92)");
      brush.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = brush;
      ctx.beginPath();
      ctx.arc(x, y, 26, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      sfx.playScratch();
    }

    function checkProgress() {
      if (revealed) return;
      try {
        var imgData = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
        var totalSampled = 0;
        var cleared = 0;
        // Сэмплируем каждый 16-й пиксель — мгновенно и без нагрузки на CPU
        for (var i = 3; i < imgData.length; i += 64) {
          totalSampled++;
          if (imgData[i] < 90) cleared++;
        }
        if (totalSampled > 0 && cleared / totalSampled >= 0.4) {
          revealed = true;
          var rect = canvas.getBoundingClientRect();
          onReveal(rect.left + rect.width / 2, rect.top + rect.height / 2);
        }
      } catch (err) {
        // Fallback если getImageData недоступен
        if (strokeCount > 24) {
          revealed = true;
          onReveal(window.innerWidth / 2, window.innerHeight / 2);
        }
      }
    }

    canvas.addEventListener("pointerdown", function (e) {
      if (revealed) return;
      isDrawing = true;
      canvas.setPointerCapture && canvas.setPointerCapture(e.pointerId);
      var pt = getLocalPoint(e);
      eraseAt(pt.x, pt.y);
      strokeCount++;
    });

    canvas.addEventListener("pointermove", function (e) {
      if (!isDrawing || revealed) return;
      var pt = getLocalPoint(e);
      eraseAt(pt.x, pt.y);
      strokeCount++;
      if (strokeCount % 8 === 0) {
        checkProgress();
      }
    });

    function endStroke() {
      if (!isDrawing) return;
      isDrawing = false;
      checkProgress();
    }

    canvas.addEventListener("pointerup", endStroke);
    canvas.addEventListener("pointercancel", endStroke);
  }

  function renderDatesGrid() {
    var grid = $("datesGrid");
    var empty = $("datesEmptyState");
    if (!grid) return;

    grid.innerHTML = "";
    var all = getAllDates();
    var filtered = all.filter(function (item) {
      var isOpened = datesState.opened.indexOf(item.id) !== -1;
      var isDone = datesState.done.indexOf(item.id) !== -1;
      if (datesState.filter === "closed") return !isOpened;
      if (datesState.filter === "opened") return isOpened && !isDone;
      if (datesState.filter === "done") return isDone;
      return true;
    });

    empty.classList.toggle("hidden", filtered.length > 0);
    updateDatesCounters();

    var canvasesToPaint = [];

    filtered.forEach(function (item) {
      var isOpened = datesState.opened.indexOf(item.id) !== -1;
      var isDone = datesState.done.indexOf(item.id) !== -1;

      var card = document.createElement("article");
      card.className = "scratch-card" + (isDone ? " is-completed" : "");

      var top = document.createElement("div");
      top.className = "scratch-card-top";

      var num = document.createElement("span");
      num.className = "scratch-num";
      num.textContent = "#" + pad2(item.id);
      top.appendChild(num);

      var rightWrap = document.createElement("div");
      rightWrap.style.display = "flex";
      rightWrap.style.alignItems = "center";
      rightWrap.style.gap = "6px";

      if (item.tag) {
        var tag = document.createElement("span");
        tag.className = "scratch-tag";
        tag.textContent = item.tag;
        rightWrap.appendChild(tag);
      }

      var quickOpenBtn = document.createElement("button");
      quickOpenBtn.type = "button";
      quickOpenBtn.className = "scratch-quick-open" + (isOpened ? " hidden" : "");
      quickOpenBtn.textContent = "Открыть";
      rightWrap.appendChild(quickOpenBtn);

      top.appendChild(rightWrap);

      var stage = document.createElement("div");
      stage.className = "scratch-stage";

      var ideaText = document.createElement("p");
      ideaText.className = "scratch-idea-text";
      ideaText.textContent = item.text;

      var footer = document.createElement("div");
      footer.className = "scratch-card-footer";

      var doneBtn = document.createElement("button");
      doneBtn.type = "button";
      doneBtn.className = "btn-done-toggle" + (isDone ? " is-done" : "");
      doneBtn.textContent = isDone ? "Выполнено ✅" : "Отметить выполненным";
      doneBtn.addEventListener("click", function () {
        var idx = datesState.done.indexOf(item.id);
        if (idx === -1) {
          datesState.done.push(item.id);
          if (datesState.opened.indexOf(item.id) === -1) {
            datesState.opened.push(item.id);
          }
          sfx.playChord();
          var r = doneBtn.getBoundingClientRect();
          fx.launchSparklesAt(r.left + r.width / 2, r.top, 20);
        } else {
          datesState.done.splice(idx, 1);
          sfx.playClick(420);
        }
        saveDatesState();
        renderDatesGrid();
      });

      var resetBtn = document.createElement("button");
      resetBtn.type = "button";
      resetBtn.className = "btn-reset-scratch" + (isOpened ? "" : " hidden");
      resetBtn.textContent = "↺";
      resetBtn.title = "Вернуть золотой скретч-слой";
      resetBtn.setAttribute("aria-label", "Вернуть золотой скретч-слой");

      footer.appendChild(doneBtn);
      footer.appendChild(resetBtn);
      stage.appendChild(ideaText);
      stage.appendChild(footer);

      var activeCanvas = null;

      var revealCard = function (sx, sy) {
        if (datesState.opened.indexOf(item.id) === -1) {
          datesState.opened.push(item.id);
          saveDatesState();
        }
        if (activeCanvas) {
          activeCanvas.classList.add("is-revealed");
        }
        quickOpenBtn.classList.add("hidden");
        resetBtn.classList.remove("hidden");
        sfx.playChord();
        fx.launchSparklesAt(sx, sy, 28);
        updateDatesCounters();

        if (datesState.filter === "closed") {
          setTimeout(renderDatesGrid, 520);
        }
      };

      quickOpenBtn.addEventListener("click", function () {
        var r = card.getBoundingClientRect();
        revealCard(r.left + r.width / 2, r.top + r.height / 2);
      });

      function createScratchCanvas(startHidden) {
        if (activeCanvas && activeCanvas.parentNode) {
          activeCanvas.parentNode.removeChild(activeCanvas);
        }
        var canvas = document.createElement("canvas");
        canvas.className = "scratch-canvas" + (startHidden ? " is-revealed" : "");
        canvas.setAttribute("aria-label", "Стереть золотой слой карточки #" + pad2(item.id));
        stage.appendChild(canvas);
        activeCanvas = canvas;
        return canvas;
      }

      resetBtn.addEventListener("click", function () {
        sfx.playClick(480);

        var openIdx = datesState.opened.indexOf(item.id);
        if (openIdx !== -1) datesState.opened.splice(openIdx, 1);

        var doneIdx = datesState.done.indexOf(item.id);
        if (doneIdx !== -1) datesState.done.splice(doneIdx, 1);

        saveDatesState();
        updateDatesCounters();

        card.classList.remove("is-completed");
        doneBtn.classList.remove("is-done");
        doneBtn.textContent = "Отметить выполненным";
        resetBtn.classList.add("hidden");
        quickOpenBtn.classList.remove("hidden");

        var newCanvas = createScratchCanvas(true);
        paintGoldFoil(newCanvas, item.id);
        setupScratchCanvas(newCanvas, item, revealCard);

        window.requestAnimationFrame(function () {
          window.requestAnimationFrame(function () {
            newCanvas.classList.remove("is-revealed");
          });
        });

        if (datesState.filter === "opened" || datesState.filter === "done") {
          setTimeout(renderDatesGrid, 500);
        }
      });

      if (!isOpened) {
        var initialCanvas = createScratchCanvas(false);
        canvasesToPaint.push({
          canvas: initialCanvas,
          item: item,
          onReveal: revealCard
        });
      }

      card.appendChild(top);
      card.appendChild(stage);
      grid.appendChild(card);
    });

    // Красим скретч-слои после попадания карточек в layout
    window.requestAnimationFrame(function () {
      canvasesToPaint.forEach(function (entry) {
        paintGoldFoil(entry.canvas, entry.item.id);
        setupScratchCanvas(entry.canvas, entry.item, entry.onReveal);
      });
    });
  }

  function initDatesTab() {
    loadDatesState();

    document.querySelectorAll(".filter-btn").forEach(function (btn) {
      btn.addEventListener("click", function () {
        sfx.playClick(520);
        document.querySelectorAll(".filter-btn").forEach(function (b) {
          b.classList.remove("active");
        });
        btn.classList.add("active");
        datesState.filter = btn.getAttribute("data-filter") || "all";
        renderDatesGrid();
      });
    });

    // Модальное окно добавления своей идеи
    var modal = $("addDateModal");
    var form = $("addDateForm");
    var tagInput = $("newDateTagInput");
    var textInput = $("newDateTextInput");

    function closeModal() {
      modal.classList.add("hidden");
      document.body.classList.remove("no-scroll");
    }

    $("openAddDateModalBtn").addEventListener("click", function () {
      sfx.playClick(560);
      tagInput.value = "";
      textInput.value = "";
      modal.classList.remove("hidden");
      document.body.classList.add("no-scroll");
      setTimeout(function () {
        textInput.focus();
      }, 60);
    });

    $("closeAddDateModal").addEventListener("click", closeModal);
    $("cancelAddDateBtn").addEventListener("click", closeModal);
    modal.addEventListener("click", function (e) {
      if (e.target === modal) closeModal();
    });

    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var text = textInput.value.trim();
      if (!text) return;
      var tag = tagInput.value.trim() || "Своя идея";
      var nextId = getAllDates().length + 1;
      datesState.custom.push({
        id: nextId,
        tag: tag,
        text: text
      });
      saveDatesState();
      closeModal();
      sfx.playChord();
      showToast("✨ Идея #" + pad2(nextId) + " спрятана под золотой слой!");
      datesState.filter = "all";
      document.querySelectorAll(".filter-btn").forEach(function (b) {
        b.classList.toggle("active", b.getAttribute("data-filter") === "all");
      });
      renderDatesGrid();
    });

    renderDatesGrid();

    var resizeScratchTimer = null;
    window.addEventListener("resize", function () {
      var datesPanel = $("tab-dates");
      if (!datesPanel || !datesPanel.classList.contains("active")) return;
      clearTimeout(resizeScratchTimer);
      resizeScratchTimer = setTimeout(renderDatesGrid, 220);
    });
  }

  /* ------------------------------------------------------------------------
     ВКЛАДКА 3: РЕШАТЕЛЬ СПОРОВ (git resolve --conflict)
     ------------------------------------------------------------------------ */
  var resolverState = {
    category: "food",
    customItems: [],
    spinning: false
  };

  function getResolverPool() {
    if (resolverState.category === "custom") {
      return resolverState.customItems;
    }
    return DATA.resolver.categories[resolverState.category].items;
  }

  function renderResolverPool() {
    var catObj = DATA.resolver.categories[resolverState.category];
    $("resolverCmdText").textContent = catObj.command;
    $("customOptionsPanel").classList.toggle("hidden", resolverState.category !== "custom");

    var pool = getResolverPool();
    $("poolCount").textContent = String(pool.length);

    var chipsWrap = $("resolverPoolChips");
    chipsWrap.innerHTML = "";
    pool.forEach(function (item, idx) {
      var chip = document.createElement("span");
      chip.className = "pool-chip";
      var label = document.createElement("span");
      label.textContent = item;
      chip.appendChild(label);

      if (resolverState.category === "custom") {
        var del = document.createElement("button");
        del.type = "button";
        del.className = "pool-chip-del";
        del.textContent = "×";
        del.setAttribute("aria-label", "Удалить вариант " + item);
        del.addEventListener("click", function () {
          sfx.playClick(380);
          resolverState.customItems.splice(idx, 1);
          safeWriteStorage(STORAGE_CUSTOM_CONFLICT_KEY, resolverState.customItems);
          renderResolverPool();
          renderIdleDrum();
        });
        chip.appendChild(del);
      }

      chipsWrap.appendChild(chip);
    });
  }

  function renderIdleDrum() {
    var track = $("rouletteTrack");
    var pool = getResolverPool();
    track.innerHTML = "";
    track.style.transform = "translateY(0px)";

    if (pool.length === 0) {
      var emptyRow = document.createElement("div");
      emptyRow.className = "roulette-item";
      emptyRow.textContent = "Добавьте хотя бы 2 варианта ниже ✏️";
      track.appendChild(emptyRow);
      track.style.transform = "translateY(80px)";
      return;
    }

    var preview = [];
    for (var i = 0; i < 5; i++) {
      preview.push(pool[i % pool.length]);
    }
    preview.forEach(function (txt, idx) {
      var row = document.createElement("div");
      row.className = "roulette-item" + (idx === 1 ? " is-winner" : "");
      row.textContent = txt;
      track.appendChild(row);
    });
    // Центрируем второй элемент (высота окна 220, высота строки 60 => центр = 80px)
    track.style.transform = "translateY(20px)";
  }

  function spinRoulette() {
    if (resolverState.spinning) return;
    var pool = getResolverPool();
    if (pool.length < 2) {
      showToast("Добавьте хотя бы 2 варианта для честного выбора!");
      return;
    }

    resolverState.spinning = true;
    var spinBtn = $("spinBtn");
    var verdictBox = $("resolverVerdictBox");
    var track = $("rouletteTrack");

    spinBtn.disabled = true;
    verdictBox.classList.add("hidden");

    // Строим длинную ленту из 42 строк + случайный победитель на позиции winnerIdx
    var totalRows = 44;
    var winnerIdx = 36;
    var winnerText = pool[Math.floor(Math.random() * pool.length)];

    var seq = [];
    for (var i = 0; i < totalRows; i++) {
      if (i === winnerIdx) {
        seq.push(winnerText);
      } else {
        // Для категории «Дежурный» чередуем Марк / Маша для выразительного вращения
        if (resolverState.category === "duty") {
          seq.push(pool[i % pool.length]);
        } else {
          seq.push(pool[Math.floor(Math.random() * pool.length)]);
        }
      }
    }

    track.innerHTML = "";
    seq.forEach(function (txt) {
      var row = document.createElement("div");
      row.className = "roulette-item";
      row.textContent = txt;
      track.appendChild(row);
    });

    var itemHeight = 60;
    var viewportCenterOffset = 80; // (220 - 60) / 2
    var startY = viewportCenterOffset;
    var targetY = viewportCenterOffset - winnerIdx * itemHeight;
    var duration = 3400;
    var startTime = null;
    var lastTickRow = -1;

    function easeOutQuart(t) {
      return 1 - Math.pow(1 - t, 4);
    }

    function step(timestamp) {
      if (!startTime) startTime = timestamp;
      var elapsed = timestamp - startTime;
      var progress = Math.min(1, elapsed / duration);
      var eased = easeOutQuart(progress);
      var currentY = startY + (targetY - startY) * eased;
      track.style.transform = "translateY(" + currentY.toFixed(1) + "px)";

      var currentRow = Math.round((viewportCenterOffset - currentY) / itemHeight);
      if (currentRow !== lastTickRow) {
        lastTickRow = currentRow;
        sfx.playRouletteTick(progress);
      }

      if (progress < 1) {
        window.requestAnimationFrame(step);
      } else {
        var rows = track.querySelectorAll(".roulette-item");
        if (rows[winnerIdx]) rows[winnerIdx].classList.add("is-winner");

        var catObj = DATA.resolver.categories[resolverState.category];
        var verdictText = "";
        if (resolverState.category === "duty") {
          var tmpl = catObj.verdicts[Math.floor(Math.random() * catObj.verdicts.length)];
          verdictText = tmpl.replace("{winner}", winnerText);
        } else {
          verdictText = catObj.verdictPrefix + " " + winnerText;
        }

        $("resolverVerdictText").textContent = verdictText;
        verdictBox.classList.remove("hidden");

        var rect = track.parentElement.getBoundingClientRect();
        sfx.playChord();
        fx.launchSparklesAt(rect.left + rect.width / 2, rect.top + rect.height / 2, 34);

        spinBtn.disabled = false;
        resolverState.spinning = false;
      }
    }

    window.requestAnimationFrame(step);
  }

  function initResolverTab() {
    var savedCustom = safeReadStorage(STORAGE_CUSTOM_CONFLICT_KEY, null);
    resolverState.customItems =
      Array.isArray(savedCustom) && savedCustom.length
        ? savedCustom
        : DATA.resolver.categories.custom.defaultItems.slice();

    document.querySelectorAll(".cat-btn").forEach(function (btn) {
      btn.addEventListener("click", function () {
        if (resolverState.spinning) return;
        sfx.playClick(520);
        document.querySelectorAll(".cat-btn").forEach(function (b) {
          b.classList.remove("active");
        });
        btn.classList.add("active");
        resolverState.category = btn.getAttribute("data-cat") || "food";
        $("resolverVerdictBox").classList.add("hidden");
        renderResolverPool();
        renderIdleDrum();
      });
    });

    $("spinBtn").addEventListener("click", spinRoulette);

    $("customOptionForm").addEventListener("submit", function (e) {
      e.preventDefault();
      var input = $("customOptionInput");
      var val = input.value.trim();
      if (!val) return;
      resolverState.customItems.push(val);
      safeWriteStorage(STORAGE_CUSTOM_CONFLICT_KEY, resolverState.customItems);
      input.value = "";
      sfx.playClick(600);
      renderResolverPool();
      renderIdleDrum();
    });

    renderResolverPool();
    renderIdleDrum();
  }

  /* ------------------------------------------------------------------------
     ВКЛАДКА 4: PING CHECK (ТЕСТ НА СИНХРОНИЗАЦИЮ ПАРЫ)
     ------------------------------------------------------------------------ */
  var pingState = {
    player: "mark", // "mark" | "masha"
    step: 0,
    markAnswers: [],
    mashaAnswers: []
  };

  function showPingView(viewId) {
    ["pingStartView", "pingQuizView", "pingCurtainView", "pingReportView"].forEach(function (id) {
      $(id).classList.toggle("hidden", id !== viewId);
    });
  }

  function renderPingQuestion() {
    var questions = DATA.pingCheck.questions;
    var q = questions[pingState.step];
    var isMasha = pingState.player === "masha";

    var badge = $("pingPlayerBadge");
    badge.textContent = isMasha ? "Отвечает: Маша" : "Отвечает: Марк";
    badge.classList.toggle("is-masha", isMasha);

    $("pingStepLabel").textContent =
      "Вопрос " + (pingState.step + 1) + " из " + questions.length;
    $("pingProgressFill").style.width =
      Math.round(((pingState.step + 1) / questions.length) * 100) + "%";

    $("pingQuestionTopic").textContent = q.topic;
    $("pingChoiceAText").textContent = q.a;
    $("pingChoiceBText").textContent = q.b;
  }

  function renderPingReport() {
    var questions = DATA.pingCheck.questions;
    var matches = 0;
    var tbody = $("reportTableBody");
    tbody.innerHTML = "";

    questions.forEach(function (q, i) {
      var mPick = pingState.markAnswers[i] === "a" ? q.a : q.b;
      var maPick = pingState.mashaAnswers[i] === "a" ? q.a : q.b;
      var same = pingState.markAnswers[i] === pingState.mashaAnswers[i];
      if (same) matches++;

      var tr = document.createElement("tr");
      tr.innerHTML =
        "<td>" +
        pad2(i + 1) +
        "</td><td></td><td></td><td></td>";
      tr.children[1].textContent = mPick;
      tr.children[2].textContent = maPick;
      tr.children[3].innerHTML = same
        ? '<span class="match-badge match-yes">✨ Совпадение</span>'
        : '<span class="match-badge match-debate">😄 Зона интересных дебатов</span>';
      tbody.appendChild(tr);
    });

    var percent = Math.round((matches / questions.length) * 100);
    var tier = DATA.pingCheck.tiers[DATA.pingCheck.tiers.length - 1];
    for (var t = 0; t < DATA.pingCheck.tiers.length; t++) {
      if (percent >= DATA.pingCheck.tiers[t].min) {
        tier = DATA.pingCheck.tiers[t];
        break;
      }
    }

    $("reportPercent").textContent = percent + "%";
    $("reportPingMs").textContent = "Ping " + tier.ping;
    $("reportTierTitle").textContent = tier.title;
    $("reportTierDesc").textContent = tier.desc;

    showPingView("pingReportView");
    sfx.playChord();
    fx.launchFireworks(2);
  }

  function handlePingAnswer(choice) {
    sfx.playClick(choice === "a" ? 540 : 620);
    if (pingState.player === "mark") {
      pingState.markAnswers[pingState.step] = choice;
    } else {
      pingState.mashaAnswers[pingState.step] = choice;
    }

    pingState.step += 1;
    if (pingState.step < DATA.pingCheck.questions.length) {
      renderPingQuestion();
    } else if (pingState.player === "mark") {
      sfx.playChord();
      showPingView("pingCurtainView");
    } else {
      renderPingReport();
    }
  }

  function initPingTab() {
    $("startPingBtn").addEventListener("click", function () {
      sfx.playClick(560);
      pingState.player = "mark";
      pingState.step = 0;
      pingState.markAnswers = [];
      pingState.mashaAnswers = [];
      showPingView("pingQuizView");
      renderPingQuestion();
    });

    $("startMashaBtn").addEventListener("click", function () {
      sfx.playClick(600);
      pingState.player = "masha";
      pingState.step = 0;
      showPingView("pingQuizView");
      renderPingQuestion();
    });

    $("pingChoiceA").addEventListener("click", function () {
      handlePingAnswer("a");
    });

    $("pingChoiceB").addEventListener("click", function () {
      handlePingAnswer("b");
    });

    $("restartPingBtn").addEventListener("click", function () {
      sfx.playClick(520);
      showPingView("pingStartView");
    });
  }

  /* ------------------------------------------------------------------------
     НАВИГАЦИЯ, ГОРЯЧИЕ КЛАВИШИ (M / F) И ПАСХАЛКА КОРГИ
     ------------------------------------------------------------------------ */
  function switchTab(tabName) {
    sfx.playClick(540);
    document.querySelectorAll(".nav-tab").forEach(function (tab) {
      var active = tab.getAttribute("data-tab") === tabName;
      tab.classList.toggle("active", active);
      tab.setAttribute("aria-selected", active ? "true" : "false");
    });

    document.querySelectorAll(".tab-panel").forEach(function (panel) {
      panel.classList.toggle("active", panel.id === "tab-" + tabName);
    });

    if (tabName === "dates") {
      // Перерисовываем скретч-канвасы под точные размеры после показа вкладки
      renderDatesGrid();
    }

    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function updateMuteIcon() {
    var btn = $("sfxToggleBtn");
    var icon = $("sfxIcon");
    btn.classList.toggle("is-muted", sfx.muted);
    btn.title = sfx.muted ? "Включить системные звуки (M)" : "Выключить системные звуки (M)";
    icon.innerHTML = sfx.muted
      ? '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"></polygon><line x1="23" y1="9" x2="17" y2="15"></line><line x1="17" y1="9" x2="23" y2="15"></line></svg>'
      : '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"></polygon><path d="M15.54 8.46a5 5 0 0 1 0 7.07"></path><path d="M19.07 4.93a10 10 0 0 1 0 14.14"></path></svg>';
  }

  function toggleSfxMute() {
    sfx.muted = !sfx.muted;
    updateMuteIcon();
    if (!sfx.muted) {
      sfx.playClick(600);
      showToast("🔊 Системные звуки включены", 1800);
    } else {
      showToast("🔇 Системные звуки выключены", 1800);
    }
  }

  function toggleFullscreen() {
    sfx.playClick(560);
    if (!document.fullscreenElement) {
      var el = document.documentElement;
      if (el.requestFullscreen) {
        el.requestFullscreen().catch(function () {});
      }
    } else if (document.exitFullscreen) {
      document.exitFullscreen().catch(function () {});
    }
  }

  function initCorgiEasterEgg() {
    var pawBtn = $("corgiPawBtn");
    var runner = $("corgiRunner");
    var finishTimer = null;

    pawBtn.addEventListener("click", function () {
      clearTimeout(finishTimer);

      sfx.playCorgiBark();
      showToast(DATA.easterEggs.corgiToast, 4600);
      fx.launchSparklesAt(window.innerWidth * 0.5, window.innerHeight - 60, 32);

      runner.classList.remove("is-running", "hidden");
      runner.style.animation = "none";

      window.requestAnimationFrame(function () {
        window.requestAnimationFrame(function () {
          runner.style.animation = "";
          runner.classList.add("is-running");
        });
      });

      finishTimer = setTimeout(function () {
        runner.classList.remove("is-running");
        runner.classList.add("hidden");
      }, 4800);
    });
  }

  function initGlobalControls() {
    document.querySelectorAll(".nav-tab").forEach(function (tab) {
      tab.addEventListener("click", function () {
        switchTab(tab.getAttribute("data-tab"));
      });
    });

    document.querySelectorAll("[data-jump-tab]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        switchTab(btn.getAttribute("data-jump-tab"));
      });
    });

    $("brandLogoBtn").addEventListener("click", function () {
      switchTab("changelog");
    });

    $("sfxToggleBtn").addEventListener("click", toggleSfxMute);
    $("fullscreenBtn").addEventListener("click", toggleFullscreen);

    // Горячие клавиши: M (mute), F (fullscreen), Esc/Arrows (lightbox)
    document.addEventListener("keydown", function (e) {
      var tag = (e.target && e.target.tagName) || "";
      var isTyping = tag === "INPUT" || tag === "TEXTAREA" || e.target.isContentEditable;

      var lbOpen = !$("lightbox").classList.contains("hidden");
      if (lbOpen) {
        if (e.key === "Escape") closeLightbox();
        if (e.key === "ArrowLeft") stepLightbox(-1);
        if (e.key === "ArrowRight") stepLightbox(1);
        return;
      }

      if (!$("addDateModal").classList.contains("hidden") && e.key === "Escape") {
        $("addDateModal").classList.add("hidden");
        document.body.classList.remove("no-scroll");
        return;
      }

      if (isTyping || e.ctrlKey || e.metaKey || e.altKey) return;

      var key = e.key.toLowerCase();
      if (key === "m" || key === "ь") {
        toggleSfxMute();
      } else if (key === "f" || key === "а") {
        toggleFullscreen();
      }
    });
  }

  /* ------------------------------------------------------------------------
     ЗАПУСК ПРИЛОЖЕНИЯ
     ------------------------------------------------------------------------ */
  document.addEventListener("DOMContentLoaded", function () {
    printConsoleEasterEgg();
    initStarfield();
    fx.init();
    vinylPlayer.init();
    initLightboxEvents();
    initChangelogTab();
    initDatesTab();
    initResolverTab();
    initPingTab();
    initCorgiEasterEgg();
    initGlobalControls();
    initBootScreen();
  });
})();
