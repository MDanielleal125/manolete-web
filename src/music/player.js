(() => {
  const config = window.ManoleteMusic || {};
  const tracks = (Array.isArray(config.tracks) ? config.tracks : [])
    .filter(track => track.enabled !== false && typeof track.src === 'string' && track.src.trim());
  const audio = document.getElementById('manolete-audio');
  const button = document.getElementById('music-toggle');
  const next = document.getElementById('music-next');
  const label = button.querySelector('.music-label');
  const trackLabel = document.getElementById('music-track');
  const status = document.getElementById('music-status');
  const failed = new Set();
  let current = -1, generation = 0, genre = '', theme = '', shuffle = Boolean(config.shuffle);
  let queue = [], position = -1, bannerMode = true;

  const volume = Number(config.volume);
  audio.volume = Number.isFinite(volume) ? Math.max(0, Math.min(1, volume)) : 0.32;

  function getState() {
    return { index: current, playing: !audio.paused, message: status.textContent, genre, theme, shuffle, queueLength: queue.length };
  }
  function render() {
    const playing = !audio.paused;
    button.setAttribute('aria-pressed', String(playing));
    button.title = playing ? 'Pausar música' : 'Activar música';
    label.textContent = playing ? 'Pausar música' : 'Activar música';
    trackLabel.textContent = current >= 0 ? (tracks[current].title || 'Canción ' + (current + 1)) : '';
    next.hidden = queue.length < 2;
    window.dispatchEvent(new CustomEvent('manolete:trackchange', { detail: getState() }));
  }
  function makeQueue(preferred = -1, avoid = -1) {
    queue = tracks.map((track, index) => index).filter(index => (!genre || tracks[index].genre === genre) && (!theme || tracks[index].theme === theme));
    if (shuffle) {
      for (let i = queue.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [queue[i], queue[j]] = [queue[j], queue[i]];
      }
      const preferredAt = queue.indexOf(preferred);
      if (preferredAt > 0) [queue[0], queue[preferredAt]] = [queue[preferredAt], queue[0]];
      if (preferred < 0 && queue.length > 1 && queue[0] === avoid) {
        [queue[0], queue[1]] = [queue[1], queue[0]];
      }
    }
    if (bannerMode && !genre && !theme && !shuffle) {
      const priority = (config.bannerPriority || [])
        .map(title => queue.find(index => tracks[index].title === title))
        .filter(index => index !== undefined);
      queue = [...new Set([...priority, ...queue])];
    }
    position = preferred >= 0 ? queue.indexOf(preferred) : -1;
  }
  function nextIndex() {
    for (let step = 0; step < queue.length; step++) {
      if (position + 1 >= queue.length) makeQueue(-1, current);
      if (!queue.length) return -1;
      const index = queue[++position];
      if (!failed.has(index)) return index;
    }
    return -1;
  }
  function failure(token) {
    if (token !== generation || current < 0 || failed.has(current)) return;
    failed.add(current);
    const index = nextIndex();
    if (index < 0) {
      status.textContent = 'No se pudieron reproducir las canciones de esta selección. Revisa sus rutas.';
      render();
      return;
    }
    select(index, true);
  }
  function play(token) {
    const attempt = audio.play();
    if (!attempt) return;
    attempt.catch(error => {
      if (token !== generation || error.name === 'AbortError') return;
      if (error.name === 'NotAllowedError') {
        status.textContent = 'El navegador bloqueó el audio automático. Pulsa Activar música.';
      } else {
        failure(token);
      }
      render();
    });
  }
  function select(index, shouldPlay) {
    if (index < 0 || index >= tracks.length) return;
    const token = ++generation;
    current = index;
    position = queue.indexOf(index);
    status.textContent = '';
    audio.src = tracks[index].src;
    render();
    if (shouldPlay) play(token);
  }
  function advance() {
    const index = nextIndex();
    if (index >= 0) select(index, true);
  }
  function playQueue(options = {}) {
    const requestedGenre = options.genre || '';
    const requestedTheme = options.theme || '';
    const start = Number.isInteger(options.startIndex) ? options.startIndex : -1;
    if (!tracks.some(t => (!requestedGenre || t.genre === requestedGenre) && (!requestedTheme || t.theme === requestedTheme))) return;
    if (start >= 0 && (!tracks[start] || (requestedGenre && tracks[start].genre !== requestedGenre) || (requestedTheme && tracks[start].theme !== requestedTheme))) return;
    bannerMode = false;
    genre = requestedGenre;
    theme = requestedTheme;
    shuffle = Boolean(options.shuffle);
    failed.clear();
    makeQueue(start);
    const index = start >= 0 ? start : nextIndex();
    if (index >= 0) select(index, true);
  }
  function toggleTrack(index) {
    if (!Number.isInteger(index) || index < 0 || index >= tracks.length) return;
    status.textContent = '';
    if (index === current && !audio.paused) {
      audio.pause();
    } else if (index === current && !failed.has(index)) {
      play(generation);
    } else {
      failed.delete(index);
      if (!queue.includes(index)) { genre = ''; theme = ''; makeQueue(index); }
      select(index, true);
    }
    render();
  }
  button.addEventListener('click', () => {
    status.textContent = '';
    if (!audio.paused) { audio.pause(); return; }
    if (!tracks.length) return;
    if (current < 0 || failed.has(current)) {
      failed.clear();
      select(current < 0 ? 0 : current, true);
    } else {
      play(generation);
    }
  });
  next.addEventListener('click', advance);
  audio.addEventListener('play', () => { status.textContent = ''; render(); });
  audio.addEventListener('pause', render);
  audio.addEventListener('ended', advance);
  audio.addEventListener('error', () => failure(generation));
  window.ManoletePlayer = { getState, toggleTrack, playQueue };
  if (!tracks.length) {
    button.disabled = true;
    status.textContent = 'Agrega una canción activa en src/music/playlist.js.';
    render();
    return;
  }
  makeQueue();
  select(nextIndex(), config.autoplay !== false);
})();
