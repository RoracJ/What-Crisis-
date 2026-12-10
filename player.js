(function () {
  const list = typeof playerTracks !== 'undefined' ? playerTracks : tracks;
  const audio = new Audio();
  audio.loop = false;
  audio.preload = 'auto';
  const video = document.getElementById('player-video');
  if (video) video.preload = 'metadata';
  const artLink = document.getElementById('player-art-link');
  const trackListEl = document.getElementById('track-list');
  const btnPlay = document.getElementById('btn-play');
  const btnPrev = document.getElementById('btn-prev');
  const btnNext = document.getElementById('btn-next');
  const stage = document.querySelector('.player-stage');

  let currentIndex = -1;
  let isPlaying = false;

  function renderTrackList() {
    trackListEl.innerHTML = list
      .map(
        (track, i) => `
          <li class="track-item">
            <button type="button" class="track-link" data-index="${i}">${track.title}</button>
          </li>
        `
      )
      .join('');
  }

  function updateActiveTrack() {
    trackListEl.querySelectorAll('.track-link').forEach((btn, i) => {
      btn.classList.toggle('is-active', i === currentIndex);
    });
  }

  function updatePlayButton() {
    btnPlay.innerHTML = isPlaying ? '&#10074;&#10074;' : '&#9654;';
    btnPlay.setAttribute('aria-label', isPlaying ? 'Pause' : 'Play');
  }

  function muteInterior() {
    video.muted = true;
    video.defaultMuted = true;
    video.setAttribute('muted', '');
    video.volume = 0;
  }

  function loadVideo(track) {
    const next = getTrackInterior(track);
    const current = video.getAttribute('src') || '';
    if (current !== next) {
      video.pause();
      configureTrackInteriorVideo(video, track, { preload: 'auto' });
      muteInterior();
      video.load();
    } else {
      muteInterior();
    }
    const start = () => {
      muteInterior();
      const pending = video.play();
      if (pending && typeof pending.catch === 'function') pending.catch(() => {});
    };
    if (video.readyState >= 2) {
      try { video.currentTime = 0; } catch { /* not seekable yet */ }
      start();
      return;
    }
    video.addEventListener('loadeddata', function onReady() {
      video.removeEventListener('loadeddata', onReady);
      try { video.currentTime = 0; } catch { /* ignore */ }
    });
    start();
  }

  function loadTrack(index, autoplay = true) {
    if (!list.length) return;

    const i = ((index % list.length) + list.length) % list.length;
    const track = list[i];
    if (!track) return;

    loadVideo(track);

    const src = getTrackAudio(track);
    if (src && audio.getAttribute('src') !== src) {
      audio.pause();
      audio.src = src;
      audio.load();
    } else {
      try { audio.currentTime = 0; } catch { /* not seekable yet */ }
    }

    currentIndex = i;
    updateActiveTrack();
    syncArtLink();

    if (autoplay) {
      audio.play()
        .then(() => {
          isPlaying = true;
          updatePlayButton();
        })
        .catch(() => {
          isPlaying = false;
          updatePlayButton();
        });
    } else {
      isPlaying = false;
      updatePlayButton();
    }
  }

  function togglePlay() {
    if (currentIndex < 0) {
      loadTrack(0, true);
      return;
    }

    if (isPlaying) {
      audio.pause();
      isPlaying = false;
    } else {
      audio.play()
        .then(() => {
          isPlaying = true;
        })
        .catch(() => {});
    }
    updatePlayButton();
  }

  function nextTrack() {
    loadTrack(currentIndex + 1, true);
  }

  function prevTrack() {
    loadTrack(currentIndex - 1, true);
  }

  if (window.CrisisAmbient) window.CrisisAmbient.silencePage();

  renderTrackList();

  // Auto-load first track — muted interior; assigned audio file only
  if (list.length) {
    loadTrack(0, true);
  }

  // Play the EP straight through; stop after the last track.
  audio.addEventListener('ended', () => {
    if (currentIndex < list.length - 1) {
      loadTrack(currentIndex + 1, true);
    } else {
      isPlaying = false;
      updatePlayButton();
    }
  });

  trackListEl.addEventListener('click', (event) => {
    const btn = event.target.closest('.track-link');
    if (!btn) return;
    loadTrack(Number(btn.dataset.index), true);
  });

  btnPlay.addEventListener('click', togglePlay);
  btnNext.addEventListener('click', nextTrack);
  btnPrev.addEventListener('click', prevTrack);

  function syncArtLink() {
    if (!artLink) return;
    artLink.href = 'well.html';
    artLink.removeAttribute('aria-disabled');
    artLink.setAttribute('aria-label', 'Open mini-game');
  }

  function openMiniGame(event) {
    if (event) event.preventDefault();
    audio.pause();
    video.pause();
    isPlaying = false;
    updatePlayButton();
    window.location.assign('well.html');
  }

  if (artLink) {
    artLink.addEventListener('click', openMiniGame);
  }

  const homeLink = document.querySelector('.nav-link[href="index.html"]');
  if (homeLink && window.parent !== window) {
    homeLink.addEventListener('click', (event) => {
      event.preventDefault();
      audio.pause();
      video.pause();
      isPlaying = false;
      window.parent.postMessage({ type: 'wc-player-close' }, window.location.origin);
    });
  }

  syncArtLink();

  audio.addEventListener('error', () => {
    muteInterior();
    isPlaying = false;
    updatePlayButton();
  });

  window.addEventListener('pagehide', () => {
    audio.pause();
    muteInterior();
  });

  video.addEventListener('play', muteInterior);
  video.addEventListener('volumechange', muteInterior);

  audio.addEventListener('play', () => {
    muteInterior();
    isPlaying = true;
    updatePlayButton();
  });

  audio.addEventListener('pause', () => {
    if (audio.currentTime < audio.duration || audio.currentTime === 0) {
      isPlaying = false;
      updatePlayButton();
    }
  });

  // Media link — placeholder until Bandcamp / profile URLs are ready
  document.getElementById('media-link')?.addEventListener('click', (event) => {
    event.preventDefault();
  });

  // Video debug mode — ?video-debug
  const debugEnabled = new URLSearchParams(window.location.search).has('video-debug');

  if (debugEnabled && stage && video) {
    video.classList.add('debug');
    initVideoDebug(stage);
  }

  function initVideoDebug(stageEl) {
    const readVar = (name, fallback) =>
      getComputedStyle(stageEl).getPropertyValue(name).trim() || fallback;

    const parsePercent = (value) => parseFloat(value) || 0;

    let videoX = parsePercent(readVar('--video-x', '50%'));
    let videoY = parsePercent(readVar('--video-y', '56%'));
    let videoSize = parsePercent(readVar('--video-size', '20%'));

    const panel = document.createElement('aside');
    panel.className = 'video-debug-panel';
    panel.innerHTML = `
      <h2>Video Alignment</h2>
      <label>
        --video-x
        <input type="range" id="dbg-x" min="0" max="100" step="0.1" value="${videoX}">
        <output id="dbg-x-out">${videoX}%</output>
      </label>
      <label>
        --video-y
        <input type="range" id="dbg-y" min="0" max="100" step="0.1" value="${videoY}">
        <output id="dbg-y-out">${videoY}%</output>
      </label>
      <label>
        --video-size
        <input type="range" id="dbg-size" min="5" max="45" step="0.1" value="${videoSize}">
        <output id="dbg-size-out">${videoSize}%</output>
      </label>
      <div class="video-debug-actions">
        <button type="button" id="dbg-copy">Copy CSS</button>
        <button type="button" id="dbg-reset">Reset</button>
      </div>
    `;
    document.body.appendChild(panel);

    const defaults = { x: 50, y: 56, size: 20 };
    const xInput = panel.querySelector('#dbg-x');
    const yInput = panel.querySelector('#dbg-y');
    const sizeInput = panel.querySelector('#dbg-size');
    const xOut = panel.querySelector('#dbg-x-out');
    const yOut = panel.querySelector('#dbg-y-out');
    const sizeOut = panel.querySelector('#dbg-size-out');

    function applyVars() {
      stageEl.style.setProperty('--video-x', `${videoX}%`);
      stageEl.style.setProperty('--video-y', `${videoY}%`);
      stageEl.style.setProperty('--video-size', `${videoSize}%`);
      xOut.textContent = `${videoX}%`;
      yOut.textContent = `${videoY}%`;
      sizeOut.textContent = `${videoSize}%`;
    }

    xInput.addEventListener('input', () => {
      videoX = parseFloat(xInput.value);
      applyVars();
    });
    yInput.addEventListener('input', () => {
      videoY = parseFloat(yInput.value);
      applyVars();
    });
    sizeInput.addEventListener('input', () => {
      videoSize = parseFloat(sizeInput.value);
      applyVars();
    });

    panel.querySelector('#dbg-copy').addEventListener('click', () => {
      const css = `--video-x: ${videoX}%;\n--video-y: ${videoY}%;\n--video-size: ${videoSize}%;`;
      navigator.clipboard.writeText(css).catch(() => {
        window.prompt('Copy into player-config.css:', css);
      });
    });

    panel.querySelector('#dbg-reset').addEventListener('click', () => {
      videoX = defaults.x;
      videoY = defaults.y;
      videoSize = defaults.size;
      xInput.value = videoX;
      yInput.value = videoY;
      sizeInput.value = videoSize;
      applyVars();
    });
  }
})();
