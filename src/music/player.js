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
  let singlePreview = false;
  const failed = new Set();
  let current = -1, generation = 0, genre = '', theme = '', shuffle = Boolean(config.shuffle);
  let queue = [], position = -1, bannerMode = true;
  let userPaused = false, unlockNeeded = false;

  const volume = Number(config.volume);
  audio.volume = Number.isFinite(volume) ? Math.max(0, Math.min(1, volume)) : 0.32;

  function getState() {
    return { index: current, playing: !audio.paused && !audio.muted, message: status.textContent, genre, theme, shuffle, queueLength: queue.length };
  }
  function render() {
    const playing = !audio.paused && !audio.muted;
    button.setAttribute('aria-pressed', String(playing));
    button.title = playing ? 'Pausar música' : 'Activar música';
    label.textContent = failed.has(current) ? 'Reintentar' : playing ? 'Pausar música' : 'Activar música';
    trackLabel.textContent = current >= 0 ? (tracks[current].title || 'Canción ' + (current + 1)) : '';
    next.hidden = bannerMode && queue.length < 2;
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
      // El banner repite sus canciones prioritarias. El álbum conserva la lista completa.
      if (priority.length) queue = [...new Set(priority)];
    }
    position = preferred >= 0 ? queue.indexOf(preferred) : -1;
  }
  function nextIndex() {
    if (position + 1 >= queue.length) makeQueue(-1, current);
    return queue.length ? queue[++position] : -1;
  }
  function failure(token) {
    if (token !== generation || current < 0 || failed.has(current)) return;
    failed.add(current);
    audio.pause();
    unlockNeeded = false;
    status.textContent = 'No se pudo cargar esta canción. Reintenta o elige Siguiente.';
    render();
  }
  let entryDialog = null;
  function showMusicEntry() {
    try { if (sessionStorage.getItem('manolete-silent') === '1') return; } catch {}
    if (entryDialog && entryDialog.isConnected) return;
    const dialog = document.createElement('dialog');
    entryDialog = dialog;
    dialog.className = 'music-entry';
    dialog.setAttribute('aria-label', 'Bienvenida a Manolete');
    dialog.innerHTML = '<h2>Bienvenido a Manolete</h2><p>Disfruta nuestra carta con la música del barrio.</p><button type="button" class="cta" data-sound>Entrar con música</button><button type="button" data-silent>Entrar sin música</button>';
    const close = () => { dialog.close(); dialog.remove(); entryDialog = null; };
    dialog.querySelector('[data-sound]').addEventListener('click', () => {
      userPaused = false; unlockNeeded = false; audio.muted = false;
      try { audio.currentTime = 0; } catch {}
      play(generation);
      close();
    });
    const silent = () => {
      userPaused = true; unlockNeeded = false; audio.pause(); audio.muted = false;
      try { sessionStorage.setItem('manolete-silent','1'); } catch {}
      close(); render();
    };
    dialog.querySelector('[data-silent]').addEventListener('click', silent);
    dialog.addEventListener('cancel', e => { e.preventDefault(); silent(); });
    document.body.append(dialog);
    dialog.showModal();
  }
  function play(token) {
    const attempt = audio.play();
    if (!attempt) return;
    attempt.catch(error => {
      if (token !== generation || error.name === 'AbortError') return;
      if (error.name === 'NotAllowedError') {
        unlockNeeded = true;
        audio.muted = true;
        audio.pause();
        if (config.autoplay !== false && !userPaused) showMusicEntry();
        status.textContent = '';
        render();
      } else {
        failure(token);
      }
    });
  }
  function unlockMusic(event) {
    if (entryDialog && entryDialog.isConnected) return;
    if (event.type === 'pointerdown' && event.pointerType !== 'mouse') return;
    if (!event.isTrusted || userPaused || !unlockNeeded || config.autoplay === false) return;
    if (event.target && event.target.closest && event.target.closest('.music-player, #album')) return;
    unlockNeeded = false;
    audio.muted = false;
    if (current >= 0) {
      try { audio.currentTime = 0; } catch {}
      play(generation);
    }
  }
  ['pointerdown','touchend','keydown','click'].forEach(type =>
    document.addEventListener(type, unlockMusic, {capture:true, passive:true}));
  function select(index, shouldPlay) {
    if (index < 0 || index >= tracks.length) return;
    const token = ++generation;
    current = index;
    position = queue.indexOf(index);
    status.textContent = '';
    failed.clear();
    audio.pause();
    audio.muted = false;
    const src = tracks[index].src;
    const base = config.audioBaseUrl?.trim();
    audio.src = base && src.startsWith('assets/music-web/')
      ? new URL(encodeURIComponent(src.split('/').pop()), base.replace(/\/?$/, '/')).href
      : new URL(src, document.baseURI).href;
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
    userPaused = false;
    unlockNeeded = false;
    audio.muted = false;
    singlePreview = Boolean(options.singlePreview);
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
    if (index === current && !audio.paused && !audio.muted) {
      userPaused = true;
      audio.pause();
    } else if (index === current && !failed.has(index)) {
      userPaused = false; unlockNeeded = false; audio.muted = false;
      play(generation);
    } else {
      userPaused = false; unlockNeeded = false; audio.muted = false;
      failed.delete(index);
      if (!queue.includes(index)) {
        bannerMode = false; genre = ''; theme = ''; shuffle = false; makeQueue(index);
      }
      select(index, true);
    }
    render();
  }
  button.addEventListener('click', () => {
    status.textContent = '';
    if (!audio.paused && !audio.muted) { userPaused = true; audio.pause(); return; }
    userPaused = false;
    unlockNeeded = false;
    audio.muted = false;
    if (!tracks.length) return;
    if (current < 0 || failed.has(current)) {
      failed.clear();
      select(current < 0 ? 0 : current, true);
    } else {
      play(generation);
    }
  });
  next.addEventListener('click', () => {
    userPaused = unlockNeeded = false;
    if (!bannerMode) {
      singlePreview = false;
      bannerMode = true;
      genre = theme = '';
      shuffle = false;
      makeQueue(current);
    }
    advance();
  });
  audio.addEventListener('play', () => { status.textContent = ''; render(); });
  audio.addEventListener('pause', render);
  audio.addEventListener('ended', () => {
    if (singlePreview && audio.ended) {
      status.textContent = 'Fin del adelanto. Escucha la canción completa en YouTube.';
      render();
      return;
    }
    if (audio.ended && !audio.error && !userPaused && !failed.has(current)
        && audio.currentTime > 0 && audio.currentSrc === audio.src) advance();
  });
  audio.addEventListener('error', () => {
    // Una carga cancelada al cambiar de pista puede emitir eventos tardíos.
    if (audio.error && audio.error.code !== 1 && (!audio.currentSrc || audio.currentSrc === audio.src)) failure(generation);
  });
  window.ManoletePlayer = { getState, toggleTrack, playQueue };
  if (!tracks.length) {
    button.disabled = true;
    status.textContent = 'Agrega una canción activa en src/music/playlist.js.';
    render();
    return;
  }
  makeQueue();
  try { userPaused = sessionStorage.getItem('manolete-silent') === '1'; } catch {}
  select(nextIndex(), config.autoplay !== false && !userPaused);
})();
