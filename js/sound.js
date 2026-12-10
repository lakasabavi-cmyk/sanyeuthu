/* ============================================================
   sound.js — Hiệu ứng âm thanh tổng hợp bằng Web Audio (không cần file)
   ★ v1.45
   ============================================================ */

var SFX = (function() {
  var ctx = null;
  var master = null;
  var musicGain = null;
  var muted = false;
  var musicMuted = false;
  var sfxVolume = 1;
  var musicVolume = 1;
  var musicTimer = null;
  var musicStep = 0;
  try {
    muted = localStorage.getItem('sfx_muted') === '1';
    musicMuted = localStorage.getItem('music_muted') === '1';
    var sv = parseFloat(localStorage.getItem('sfx_volume'));
    var mv = parseFloat(localStorage.getItem('music_volume'));
    if (!isNaN(sv)) sfxVolume = Math.min(1, Math.max(0, sv));
    if (!isNaN(mv)) musicVolume = Math.min(1, Math.max(0, mv));
  } catch (e) {}

  function ensureCtx() {
    if (!ctx) {
      var AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = 0.35 * sfxVolume;
      master.connect(ctx.destination);
      musicGain = ctx.createGain();
      musicGain.gain.value = 0.16 * musicVolume;
      musicGain.connect(ctx.destination);
    }
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  }

  function ensure() {
    if (muted) return null;
    return ensureCtx();
  }

  // Nốt nhạc nền: attack/release chậm, đi vào bus riêng
  function musicNote(freq, start, dur, type, vol) {
    var c = ctx;
    var t = c.currentTime + start;
    var osc = c.createOscillator();
    var g = c.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(vol, t + dur * 0.35);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(g);
    g.connect(musicGain);
    osc.start(t);
    osc.stop(t + dur + 0.05);
  }

  var CHORDS = [
    [130.8, 196, 261.6, 329.6],
    [110, 164.8, 220, 329.6],
    [87.3, 130.8, 220, 261.6],
    [98, 146.8, 196, 293.7]
  ];
  var SCALE = [523.3, 587.3, 659.3, 784, 880, 1046.5];

  function musicBar() {
    if (!ctx || musicMuted || document.hidden) return;
    var chord = CHORDS[musicStep % CHORDS.length];
    chord.forEach(function(f, i) { musicNote(f, i * 0.12, 5.6, 'sine', 0.22); });
    var notes = 3 + Math.floor(Math.random() * 3);
    for (var n = 0; n < notes; n++) {
      var f = SCALE[Math.floor(Math.random() * SCALE.length)];
      musicNote(f, 0.8 + n * (1 + Math.random() * 0.7), 2.4, 'triangle', 0.1);
    }
    musicStep++;
  }

  function startMusic() {
    if (musicMuted || musicTimer) return;
    if (!ensureCtx()) return;
    musicGain.gain.cancelScheduledValues(ctx.currentTime);
    musicGain.gain.setValueAtTime(0.0001, ctx.currentTime);
    musicGain.gain.linearRampToValueAtTime(Math.max(0.0001, 0.16 * musicVolume), ctx.currentTime + 1.5);
    musicBar();
    musicTimer = setInterval(musicBar, 6000);
  }

  function stopMusic() {
    if (musicTimer) { clearInterval(musicTimer); musicTimer = null; }
    if (musicGain && ctx) {
      musicGain.gain.cancelScheduledValues(ctx.currentTime);
      musicGain.gain.setValueAtTime(musicGain.gain.value, ctx.currentTime);
      musicGain.gain.linearRampToValueAtTime(0.0001, ctx.currentTime + 0.4);
    }
  }

  // Một nốt: tần số có thể trượt từ f0 sang f1
  function tone(f0, f1, start, dur, type, vol) {
    var c = ensure();
    if (!c) return;
    var t = c.currentTime + start;
    var osc = c.createOscillator();
    var g = c.createGain();
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(f0, t);
    if (f1 && f1 !== f0) osc.frequency.exponentialRampToValueAtTime(f1, t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol || 0.5, t + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(g);
    g.connect(master);
    osc.start(t);
    osc.stop(t + dur + 0.05);
  }

  /* type: bandpass (mặc định) | lowpass | highpass; atk: thời gian lên tiếng; f1: tần số lọc lúc kết thúc */
  function noise(start, dur, vol, freq, type, atk, f1) {
    var c = ensure();
    if (!c) return;
    var t = c.currentTime + start;
    var len = Math.max(1, Math.floor(c.sampleRate * dur));
    var buf = c.createBuffer(1, len, c.sampleRate);
    var data = buf.getChannelData(0);
    for (var i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    var src = c.createBufferSource();
    src.buffer = buf;
    var filter = c.createBiquadFilter();
    filter.type = type || 'bandpass';
    filter.frequency.setValueAtTime(freq || 1800, t);
    filter.frequency.exponentialRampToValueAtTime(f1 || (freq || 1800) * 0.3, t + dur);
    var g = c.createGain();
    if (atk) { g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol || 0.3, t + atk); }
    else g.gain.setValueAtTime(vol || 0.3, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(filter);
    filter.connect(g);
    g.connect(master);
    src.start(t);
  }

  var sounds = {
    click: function() { tone(660, 880, 0, 0.07, 'triangle', 0.35); },
    screen: function() { tone(440, 660, 0, 0.1, 'sine', 0.3); tone(660, 990, 0.07, 0.12, 'sine', 0.25); },
    spawn: function() {
      tone(330, 990, 0, 0.35, 'sine', 0.4);
      tone(495, 1480, 0.05, 0.4, 'triangle', 0.2);
      noise(0, 0.4, 0.12, 4000);
    },
    throwBall: function() { noise(0, 0.28, 0.35, 2600); tone(500, 200, 0, 0.25, 'sawtooth', 0.15); },
    success: function() {
      [523, 659, 784, 1047, 1319].forEach(function(f, i) {
        tone(f, f, i * 0.09, 0.3, 'triangle', 0.4);
        tone(f * 2, f * 2, i * 0.09, 0.2, 'sine', 0.12);
      });
    },
    fail: function() {
      tone(392, 330, 0, 0.22, 'sawtooth', 0.25);
      tone(294, 196, 0.2, 0.4, 'sawtooth', 0.25);
    },
    levelUp: function() {
      [392, 523, 659, 784, 1047].forEach(function(f, i) { tone(f, f, i * 0.08, 0.25, 'square', 0.18); });
    },
    toast: function() { tone(880, 880, 0, 0.08, 'sine', 0.2); tone(1175, 1175, 0.08, 0.1, 'sine', 0.2); },

    /* ★ v1.82: âm thanh tổng hợp cho truyện, blind-box, nâng cấp, chiến đấu */
    /* Gõ chữ: tiếng lách cách rất nhẹ */
    type: function() { tone(1800 + Math.random() * 600, 1200, 0, 0.025, 'square', 0.04); },
    /* Lấp lánh: các nốt cao ngẫu nhiên */
    shimmer: function() {
      for (var i = 0; i < 7; i++) { var f = 1800 + Math.random() * 2200; tone(f, f * 1.02, i * 0.07 + Math.random() * 0.04, 0.22, 'sine', 0.07); }
    },
    /* Vút gió */
    whoosh: function() { noise(0, 0.45, 0.28, 700, 'bandpass', 0.15, 3200); },
    swish: function() { noise(0, 0.22, 0.18, 1200, 'bandpass', 0.06, 4200); },
    /* Chuông đồng: ngân dài */
    gong: function() {
      tone(98, 96, 0, 2.6, 'sine', 0.5); tone(196, 194, 0, 2, 'sine', 0.22);
      tone(293, 290, 0, 1.4, 'triangle', 0.1); tone(415, 410, 0.01, 1.1, 'sine', 0.07);
      noise(0, 0.12, 0.15, 900, 'lowpass');
    },
    /* Chuông ngọc theo bậc ngũ cung (n = 0..7) */
    chime: function(n) {
      var f = [523, 587, 659, 784, 880, 1047, 1175, 1319][(n || 0) % 8];
      tone(f, f, 0, 0.9, 'sine', 0.22); tone(f * 2.01, f * 2.01, 0, 0.5, 'sine', 0.07); tone(f * 3, f * 3, 0, 0.2, 'triangle', 0.03);
    },
    /* Trống trận */
    drum: function() { tone(130, 48, 0, 0.45, 'sine', 0.7); noise(0, 0.12, 0.25, 400, 'lowpass'); },
    /* Tiếng nứt / sét giật */
    crack: function() { noise(0, 0.09, 0.7, 5000, 'highpass'); noise(0.05, 0.25, 0.4, 2500, 'bandpass'); tone(1400, 120, 0, 0.18, 'sawtooth', 0.12); },
    /* Sét đánh: tiếng nổ chát rồi sấm rền */
    thunder: function() {
      noise(0, 0.08, 0.9, 6000, 'highpass');
      noise(0.02, 0.35, 0.6, 1800, 'bandpass');
      noise(0.08, 2.4, 0.9, 260, 'lowpass', 0.05);
      noise(0.5, 1.6, 0.5, 140, 'lowpass', 0.25);
      tone(70, 38, 0.05, 1.8, 'sine', 0.45);
    },
    /* Vỡ vụn: mảnh kính/đồng văng */
    shatter: function() {
      noise(0, 0.5, 0.45, 4200, 'highpass');
      for (var i = 0; i < 10; i++) { var f = 2200 + Math.random() * 3800; tone(f, f * 0.9, Math.random() * 0.35, 0.12 + Math.random() * 0.18, 'triangle', 0.07); }
      tone(180, 60, 0, 0.35, 'sawtooth', 0.12);
    },
    /* Gầm gừ của yêu thú */
    growl: function() {
      var c = ensure(); if (!c) return;
      var t = c.currentTime, o = c.createOscillator(), lfo = c.createOscillator(), lg = c.createGain(), g = c.createGain(), f = c.createBiquadFilter();
      o.type = 'sawtooth'; o.frequency.setValueAtTime(90 + Math.random() * 30, t); o.frequency.exponentialRampToValueAtTime(55, t + 1.1);
      lfo.frequency.value = 23; lg.gain.value = 0.5; lfo.connect(lg); lg.connect(g.gain);
      f.type = 'lowpass'; f.frequency.value = 650;
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.5, t + 0.15); g.gain.exponentialRampToValueAtTime(0.0001, t + 1.2);
      o.connect(f); f.connect(g); g.connect(master);
      o.start(t); lfo.start(t); o.stop(t + 1.3); lfo.stop(t + 1.3);
      noise(0, 1, 0.15, 500, 'lowpass', 0.2);
    },
    /* Lửa phun phừng phực, có tiếng nổ lách tách */
    fire: function() {
      noise(0, 1.3, 0.45, 900, 'lowpass', 0.12);
      noise(0, 0.6, 0.2, 2500, 'bandpass', 0.05, 900);
      for (var i = 0; i < 6; i++) noise(0.2 + Math.random() * 1, 0.03, 0.35, 3000, 'highpass');
    },
    /* Hồi hộp: nhịp tim dồn dập + âm cao dần (dur giây) */
    suspense: function(dur) {
      dur = dur || 1.6;
      var beats = Math.max(4, Math.round(dur * 3.2));
      for (var i = 0; i < beats; i++) {
        var p = i / beats, t = dur * (1 - Math.pow(1 - p, 1.6));
        tone(70, 45, t, 0.16, 'sine', 0.35 + p * 0.3);
      }
      tone(220, 880, 0, dur, 'triangle', 0.08);
      tone(330, 1320, 0.05, dur, 'sine', 0.05);
      noise(0, dur, 0.06, 1500, 'bandpass', dur * 0.8, 6000);
    },
    /* Mở ra / thức tỉnh: lóe sáng + hợp âm đi lên */
    reveal: function() {
      noise(0, 0.5, 0.3, 5000, 'highpass');
      [523, 659, 784, 1047, 1319, 1568].forEach(function(f, i) { tone(f, f, i * 0.06, 0.6, 'triangle', 0.28); tone(f * 2, f * 2, i * 0.06, 0.35, 'sine', 0.08); });
      tone(131, 131, 0, 1.2, 'sine', 0.3);
    },
    /* Nâng cấp: chuỗi đi lên + ngân sáng */
    upgrade: function() {
      [392, 494, 587, 784, 988, 1175].forEach(function(f, i) { tone(f, f * 1.01, i * 0.07, 0.3, 'square', 0.1); tone(f, f, i * 0.07, 0.5, 'sine', 0.18); });
      setTimeout(function() { sounds.shimmer(); }, 420);
    },
    /* Chiến đấu: linh thú lao ra (gầm nhỏ + vút) */
    petAttack: function() {
      noise(0, 0.35, 0.35, 600, 'bandpass', 0.12, 3500);
      tone(220, 660, 0, 0.3, 'sawtooth', 0.12);
      tone(330, 990, 0.05, 0.25, 'square', 0.06);
    },
    /* Va chạm: đòn đánh trúng */
    clash: function() {
      noise(0, 0.18, 0.7, 3200, 'bandpass');
      tone(180, 70, 0, 0.25, 'square', 0.25);
      tone(1250, 900, 0, 0.3, 'triangle', 0.12); tone(1870, 1500, 0, 0.25, 'sine', 0.06);
    },
    /* Yêu thú bị hút vào Bát Quái */
    sealIn: function() {
      tone(900, 90, 0, 0.9, 'sine', 0.3); tone(1350, 135, 0.04, 0.85, 'triangle', 0.1);
      noise(0, 0.9, 0.3, 3000, 'bandpass', 0.2, 300);
      setTimeout(function() { sounds.drum(); }, 850);
    },
    /* Yêu thú gầm lên né đòn rồi chạy */
    monsterRoar: function() { sounds.growl(); noise(0.25, 0.4, 0.25, 900, 'bandpass', 0.1, 2400); },
    /* ★ Yêu thú siêu cấp: tù và trầm + đất rung, gầm 3 đầu */
    bossAppear: function() {
      tone(55, 52, 0, 1.6, 'sawtooth', 0.35); tone(82, 78, 0.05, 1.5, 'sawtooth', 0.22); tone(110, 104, 0.1, 1.3, 'triangle', 0.25);
      noise(0, 1.8, 0.45, 120, 'lowpass', 0.4, 60);
      tone(220, 70, 1.2, 0.7, 'sawtooth', 0.3); noise(1.2, 0.8, 0.35, 700, 'bandpass', 0.05, 200);
      tone(260, 90, 1.45, 0.6, 'sawtooth', 0.22); tone(180, 60, 1.6, 0.8, 'sawtooth', 0.25);
    },
    /* thức tỉnh: sét giáng + chiêng + gầm vang + rung nền */
    bossAwake: function() {
      noise(0, 0.12, 0.8, 6000, 'highpass'); noise(0.04, 1.4, 0.6, 400, 'lowpass', 0.02, 50);
      tone(60, 30, 0.05, 1.2, 'sine', 0.9);
      tone(98, 96, 0.5, 2.2, 'triangle', 0.4); tone(147, 145, 0.5, 2, 'sine', 0.25); tone(196, 194, 0.52, 1.8, 'sine', 0.15);
      tone(300, 80, 0.9, 0.9, 'sawtooth', 0.35); noise(0.9, 0.9, 0.4, 900, 'bandpass', 0.05, 250);
      tone(240, 70, 1.1, 0.9, 'sawtooth', 0.3); tone(200, 55, 1.3, 1, 'sawtooth', 0.3);
    },
    /* va chạm mạnh (đánh boss / boss đánh): nổ trầm + vỡ giòn */
    bossHit: function() {
      tone(90, 35, 0, 0.5, 'sine', 0.95); noise(0, 0.08, 0.9, 4500, 'highpass');
      noise(0.01, 0.45, 0.6, 600, 'lowpass', 0.005, 80); tone(700, 120, 0.01, 0.18, 'square', 0.12);
    },
    bossSlam: function() {
      tone(70, 28, 0, 0.9, 'sine', 1); noise(0, 1.1, 0.7, 300, 'lowpass', 0.01, 40);
      noise(0.02, 0.2, 0.6, 2500, 'bandpass'); tone(140, 50, 0.05, 0.6, 'sawtooth', 0.25);
    }
  };

  function play(name, arg) {
    try { if (sounds[name]) sounds[name](arg); } catch (e) {}
  }

  function setMuted(value) {
    muted = !!value;
    try { localStorage.setItem('sfx_muted', muted ? '1' : '0'); } catch (e) {}
  }

  function setSfxVolume(v) {
    sfxVolume = Math.min(1, Math.max(0, v));
    try { localStorage.setItem('sfx_volume', String(sfxVolume)); } catch (e) {}
    if (master) master.gain.value = 0.35 * sfxVolume;
  }

  function setMusicVolume(v) {
    musicVolume = Math.min(1, Math.max(0, v));
    try { localStorage.setItem('music_volume', String(musicVolume)); } catch (e) {}
    if (musicGain && ctx && musicTimer) {
      musicGain.gain.cancelScheduledValues(ctx.currentTime);
      musicGain.gain.setValueAtTime(musicGain.gain.value, ctx.currentTime);
      musicGain.gain.linearRampToValueAtTime(Math.max(0.0001, 0.16 * musicVolume), ctx.currentTime + 0.1);
    }
  }

  function setMusicMuted(value) {
    musicMuted = !!value;
    try { localStorage.setItem('music_muted', musicMuted ? '1' : '0'); } catch (e) {}
    if (musicMuted) stopMusic(); else startMusic();
  }

  // Trình duyệt chỉ cho phát âm sau thao tác người dùng
  document.addEventListener('pointerdown', function(event) {
    ensure();
    startMusic();
    var target = event.target && event.target.closest
      ? event.target.closest('button, .coll-card, .pill-item, .pr-slot, .elem-btn, [onclick]')
      : null;
    if (target) play('click');
  }, true);

  return {play:play, setMuted:setMuted, isMuted:function() { return muted; },
    setMusicMuted:setMusicMuted, isMusicMuted:function() { return musicMuted; },
    setSfxVolume:setSfxVolume, getSfxVolume:function() { return sfxVolume; },
    setMusicVolume:setMusicVolume, getMusicVolume:function() { return musicVolume; }};
})();

function syncSoundSettings() {
  [['sfx', SFX.getSfxVolume()], ['music', SFX.getMusicVolume()]].forEach(function(pair) {
    var slider = document.getElementById('vol-' + pair[0]);
    var label = document.getElementById('vol-' + pair[0] + '-val');
    var pct = Math.round(pair[1] * 100);
    if (slider) slider.value = pct;
    if (label) label.textContent = pct + '%';
  });
  var sfx = document.getElementById('toggle-sfx');
  var music = document.getElementById('toggle-music');
  if (sfx) {
    sfx.classList.toggle('on', !SFX.isMuted());
    sfx.setAttribute('aria-checked', String(!SFX.isMuted()));
  }
  if (music) {
    music.classList.toggle('on', !SFX.isMusicMuted());
    music.setAttribute('aria-checked', String(!SFX.isMusicMuted()));
  }
}

function setVolumeFromSlider(kind, value) {
  var v = Number(value) / 100;
  if (kind === 'sfx') SFX.setSfxVolume(v); else SFX.setMusicVolume(v);
  syncSoundSettings();
}

function stepVolume(kind, delta) {
  var current = kind === 'sfx' ? SFX.getSfxVolume() : SFX.getMusicVolume();
  var next = Math.round((current + delta) * 20) / 20;
  setVolumeFromSlider(kind, Math.min(1, Math.max(0, next)) * 100);
  if (kind === 'sfx') SFX.play('click');
}

function toggleSfxSetting() {
  SFX.setMuted(!SFX.isMuted());
  syncSoundSettings();
  SFX.play('click');
}

function toggleMusicSetting() {
  SFX.setMusicMuted(!SFX.isMusicMuted());
  syncSoundSettings();
}

document.addEventListener('DOMContentLoaded', syncSoundSettings);
