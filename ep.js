// EP page — Monsters In The Water. Plays epTracks (tracks.js) in order.
(function () {
  const list = typeof epTracks !== 'undefined' ? epTracks : [];
  const audio = new Audio();
  audio.preload = 'auto';

  const cover = document.getElementById('ep-cover');
  const trackListEl = document.getElementById('track-list');
  const btnPlay = document.getElementById('btn-play');
  const btnPrev = document.getElementById('btn-prev');
  const btnNext = document.getElementById('btn-next');
  const homeLink = document.getElementById('home-link');

  let currentIndex = -1;
  let isPlaying = false;

  if (window.CrisisAmbient) window.CrisisAmbient.silencePage();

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

  function play() {
    const pending = audio.play();
    if (pending && typeof pending.catch === 'function') {
      pending.catch(() => {
        isPlaying = false;
        updatePlayButton();
      });
    }
  }

  function loadTrack(index, autoplay) {
    if (!list.length) return;
    const i = ((index % list.length) + list.length) % list.length;
    const track = list[i];
    if (audio.getAttribute('src') !== track.audio) {
      audio.src = track.audio;
      audio.load();
    } else {
      try { audio.currentTime = 0; } catch { /* not seekable yet */ }
    }
    currentIndex = i;
    updateActiveTrack();
    if (autoplay) play();
  }

  function togglePlay() {
    if (currentIndex < 0) {
      loadTrack(0, true);
      return;
    }
    if (audio.paused) play();
    else audio.pause();
  }

  renderTrackList();

  trackListEl.addEventListener('click', (event) => {
    const btn = event.target.closest('.track-link');
    if (!btn) return;
    loadTrack(Number(btn.dataset.index), true);
  });

  btnPlay.addEventListener('click', togglePlay);
  btnNext.addEventListener('click', () => loadTrack(currentIndex + 1, true));
  btnPrev.addEventListener('click', () => {
    // Restart the song if we're more than a few seconds in, like most players.
    if (currentIndex >= 0 && audio.currentTime > 3) {
      audio.currentTime = 0;
      play();
      return;
    }
    loadTrack(Math.max(currentIndex, 0) - 1, true);
  });

  audio.addEventListener('play', () => {
    isPlaying = true;
    updatePlayButton();
  });

  audio.addEventListener('pause', () => {
    isPlaying = false;
    updatePlayButton();
  });

  // Play the EP straight through; stop after the last track.
  audio.addEventListener('ended', () => {
    if (currentIndex < list.length - 1) {
      loadTrack(currentIndex + 1, true);
    } else {
      isPlaying = false;
      updatePlayButton();
    }
  });

  // Start on track 1. Browsers that block autoplay with sound
  // leave it cued; the play button or any track starts it.
  loadTrack(0, true);

  // Inside the home-page overlay (phones): Home closes the overlay.
  if (homeLink && window.parent !== window) {
    homeLink.addEventListener('click', (event) => {
      event.preventDefault();
      audio.pause();
      window.parent.postMessage({ type: 'wc-player-close' }, window.location.origin);
    });
  }

  // Media link — placeholder until Bandcamp / profile URLs are ready
  document.getElementById('media-link')?.addEventListener('click', (event) => {
    event.preventDefault();
  });

  // Keep the cover loop running (some browsers pause muted video on load).
  if (cover && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    const kick = () => cover.play().catch(() => {});
    kick();
    window.addEventListener('pointerdown', kick, { once: true });
    document.addEventListener('visibilitychange', () => {
      if (!document.hidden) kick();
    });
  }

  window.addEventListener('pagehide', () => audio.pause());
})();
