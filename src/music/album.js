(() => {
  const root = document.getElementById('album');
  const player = window.ManoletePlayer;
  if (!root || !player) return;
  const tracks = (window.ManoleteMusic.tracks || []).filter(t => t.enabled !== false && typeof t.src === 'string' && t.src.trim());
  const main = document.getElementById('album-tracks');
  const bonus = document.getElementById('album-bonus');
  const bonusGroup = document.getElementById('album-bonus-group');
  const search = document.getElementById('album-search');
  const status = document.getElementById('album-status');
  const empty = document.getElementById('album-empty');
  const controls = document.createElement('div');
  controls.className = 'album-filters';
  controls.innerHTML =
    '<div class="album-filter-fields">' +
      '<label>Género<select id="album-genre"><option value="">Todos los géneros</option></select></label>' +
      '<label>Temática<select id="album-theme"><option value="">Todas las temáticas</option></select></label>' +
    '</div>' +
    '<div class="album-filter-actions">' +
      '<button type="button" id="album-play-selection" class="album-filter-play">Reproducir selección</button>' +
      '<button type="button" id="album-shuffle" class="album-filter-shuffle">Aleatorio</button>' +
    '</div>' +
    '<p class="album-filter-note">* Clasificación provisional, pendiente de confirmar con los audios completos o las instrucciones musicales originales. Aleatorio mezcla la selección. La búsqueda filtra la lista visible.</p>';
  status.before(controls);
  const genre = document.getElementById('album-genre');
  const theme = document.getElementById('album-theme');
  const start = document.getElementById('album-play-selection');
  const shuffle = document.getElementById('album-shuffle');
  const list = window.ManoleteMusic.youtubeList;
  function youtube(url, label) {
    const a = document.createElement('a');
    a.href = url;
    a.target = '_blank';
    a.rel = 'noopener noreferrer';
    a.textContent = label;
    a.addEventListener('click', () => {
      const state = player.getState();
      if (state.playing) player.toggleTrack(state.index);
    });
    return a;
  }
  const playlist = youtube('https://www.youtube.com/playlist?list=' + list, 'Ver álbum completo en YouTube ↗');
  playlist.className = 'cta';
  root.querySelector('.album-copy').append(playlist);
  const rows = [];
  const normalize = text => text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  function options(select, values, placeholder, selected = '') {
    select.replaceChildren();
    const first = document.createElement('option');
    first.value = '';
    first.textContent = placeholder;
    select.appendChild(first);
    [...new Set(values.filter(Boolean))].sort((a, b) => a.localeCompare(b, 'es')).forEach(value => {
      const option = document.createElement('option');
      option.value = value;
      option.textContent = value;
      select.appendChild(option);
    });
    select.value = [...select.options].some(option => option.value === selected) ? selected : '';
  }
  options(genre, tracks.map(t => t.genre), 'Todos los géneros');
  function updateThemes() {
    const selected = theme.value;
    options(theme, tracks.filter(t => !genre.value || t.genre === genre.value).map(t => t.theme), 'Todas las temáticas', selected);
  }
  updateThemes();
  function selection() { return { genre: genre.value, theme: theme.value }; }
  tracks.forEach((track, index) => {
    const li = document.createElement('li');
    li.className = 'album-track';
    const number = document.createElement('span');
    number.className = 'album-number';
    number.textContent = String(index + 1).padStart(2, '0');
    const copy = document.createElement('div');
    copy.className = 'album-track-copy';
    const title = document.createElement('h4');
    const url = 'https://www.youtube.com/watch?v=' + track.youtubeId + '&list=' + list;
    title.append(youtube(url, track.title));
    const tags = document.createElement('div');
    tags.className = 'album-tags';
    const genreTag = document.createElement('span');
    genreTag.textContent = (track.genre || 'Sin género') + (track.provisional ? '*' : '');
    const themeTag = document.createElement('span');
    themeTag.textContent = track.theme || 'Sin temática';
    tags.append(genreTag, themeTag);
    const description = document.createElement('p');
    description.textContent = track.description || '';
    copy.append(title, tags, description);
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'album-play';
    button.addEventListener('click', () => {
      const state = player.getState();
      if (state.index === index && state.playing) player.toggleTrack(index);
      else player.playQueue({ ...selection(), shuffle: false, startIndex: index, singlePreview: track.preview });
    });
    const actions = document.createElement('div');
    actions.className = 'track-actions';
    const link = youtube(url, 'YouTube ↗');
    link.setAttribute('aria-label', 'Escuchar completa en YouTube · ' + track.title);
    actions.append(button, link);
    li.append(number, copy, actions);
    (track.bonus ? bonus : main).appendChild(li);
    rows.push({ li, button, track, index });
  });
  function update() {
    const state = player.getState();
    rows.forEach(({ li, button, track, index }) => {
      const playing = state.index === index && state.playing;
      li.classList.toggle('is-playing', playing);
      button.textContent = playing ? 'Pausar' : track.preview ? 'Adelanto · hasta 1 min' : 'Escuchar completa';
      button.setAttribute('aria-label', (playing ? 'Pausar ' : track.preview ? 'Escuchar adelanto de ' : 'Escuchar completa ') + track.title);
      button.setAttribute('aria-pressed', String(playing));
    });
    const mode = [state.genre, state.theme, state.shuffle ? 'Aleatorio' : 'En orden'].filter(Boolean).join(' · ');
    status.textContent = state.message || (state.playing && tracks[state.index] ? 'Sonando · ' + tracks[state.index].title + ' · ' + mode : '');
  }
  function filter() {
    const query = normalize(search.value.trim());
    let count = 0, bonusCount = 0;
    rows.forEach(({ li, track }) => {
      const matches = (!genre.value || track.genre === genre.value) &&
        (!theme.value || track.theme === theme.value) &&
        normalize([track.title, track.description, track.genre, track.theme].filter(Boolean).join(' ')).includes(query);
      li.hidden = !matches;
      if (matches) { count++; if (track.bonus) bonusCount++; }
    });
    bonusGroup.hidden = bonusCount === 0;
    empty.hidden = count !== 0;
    start.disabled = shuffle.disabled = count === 0;
  }
  genre.addEventListener('change', () => { updateThemes(); filter(); });
  theme.addEventListener('change', filter);
  search.addEventListener('input', filter);
  start.addEventListener('click', () => player.playQueue({ ...selection(), shuffle: false }));
  shuffle.addEventListener('click', () => player.playQueue({ ...selection(), shuffle: true }));
  window.addEventListener('manolete:trackchange', update);
  update();
  filter();
})();
