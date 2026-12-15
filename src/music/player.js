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
  let current = -1, generation = 0;

  const volume = Number(config.volume);
  audio.volume = Number.isFinite(volume) ? Math.max(0, Math.min(1, volume)) : 0.32;
  next.hidden = tracks.length < 2;

  function render() {
    const playing = !audio.paused;
    button.setAttribute('aria-pressed', String(playing));
    button.title = playing ? 'Pausar música' : 'Activar música';
    label.textContent = playing ? 'Pausar música' : 'Activar música';
    trackLabel.textContent = current >= 0 ? (tracks[current].title || 'Canción ' + (current + 1)) : '';
  }
  function available(from) {
    const choices = [];
    for (let step = 1; step <= tracks.length; step++) {
      const i = (from + step + tracks.length) % tracks.length;
      if (!failed.has(i)) choices.push(i);
    }
    if (!choices.length) return -1;
    if (config.shuffle && choices.length > 1) {
      const different = choices.filter(i => i !== from);
      return different[Math.floor(Math.random() * different.length)];
    }
    return choices[0];
  }
  function failure(token) {
    if (token !== generation || current < 0 || failed.has(current)) return;
    failed.add(current);
    const index = available(current);
    if (index < 0) {
      status.textContent = 'No se pudieron reproducir las canciones. Revisa las rutas de la lista.';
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
      render();
      if (error.name === 'NotAllowedError') {
        status.textContent = 'El navegador bloqueó el audio automático. Pulsa Activar música.';
      } else {
        failure(token);
      }
    });
  }
  function select(index, shouldPlay) {
    if (index < 0) return;
    const token = ++generation;
    current = index;
    status.textContent = '';
    audio.src = tracks[index].src;
    render();
    if (shouldPlay) play(token);
  }

  button.addEventListener('click', () => {
    status.textContent = '';
    if (!audio.paused) {
      audio.pause();
      return;
    }
    if (!tracks.length) return;
    if (current < 0 || failed.has(current)) {
      failed.clear();
      select(current < 0 ? 0 : current, true);
    } else {
      play(generation);
    }
  });
  next.addEventListener('click', () => {
    if (!tracks.length) return;
    const index = available(current);
    if (index >= 0) select(index, true);
  });
  audio.addEventListener('play', () => { status.textContent = ''; render(); });
  audio.addEventListener('pause', render);
  audio.addEventListener('ended', () => {
    const index = available(current);
    if (index >= 0) select(index, true);
  });
  audio.addEventListener('error', () => failure(generation));

  if (!tracks.length) {
    button.disabled = true;
    status.textContent = 'Agrega una canción activa en src/music/playlist.js.';
    render();
    return;
  }
  select(config.shuffle ? Math.floor(Math.random() * tracks.length) : 0, config.autoplay !== false);
})();
