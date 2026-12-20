(() => {
  const root = document.getElementById('album');
  const player = window.ManoletePlayer;
  if (!root) return;
  const tracks = (window.ManoleteMusic.tracks || []).filter(t => t.enabled !== false && t.youtubeId);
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
    '<p class="album-filter-note">Las canciones se abren en YouTube. Los géneros con asterisco son provisionales.</p>';
  status.before(controls);
  const genre = document.getElementById('album-genre');
  const theme = document.getElementById('album-theme');
  const list = window.ManoleteMusic.youtubeList;
  function youtube(url, label) {
    const a = document.createElement('a');
    a.href = url;
    a.target = '_blank';
    a.rel = 'noopener noreferrer';
    a.textContent = label;
    a.addEventListener('click', () => {
      player?.pause();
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
    const actions = document.createElement('div');
    actions.className = 'track-actions';
    const link = youtube(url, 'YouTube ↗');
    link.setAttribute('aria-label', 'Escuchar completa en YouTube · ' + track.title);
    actions.append(link);
    li.append(number, copy, actions);
    (track.bonus ? bonus : main).appendChild(li);
    rows.push({ li, track });
  });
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

  }
  genre.addEventListener('change', () => { updateThemes(); filter(); });
  theme.addEventListener('change', filter);
  search.addEventListener('input', filter);
  filter();
})();
