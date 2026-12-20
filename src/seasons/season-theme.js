(() => {
  const config = window.ManoleteSeasons;
  const theme = config?.themes[config.active];
  if (!theme) return;
  const html = document.documentElement;
  html.dataset.season = config.active;
  for (const [key, value] of Object.entries(theme.palette || {})) {
    html.style.setProperty('--season-' + key, value);
  }
  const hero = document.querySelector('#inicio');
  const visuals = hero.querySelector('.slider-visuals');
  function layer(parent, name) {
    const el = document.createElement('div');
    el.className = 'season-' + name;
    el.setAttribute('aria-hidden', 'true');
    parent.append(el);
    return el;
  }
  const components = {
    garland() {
      const trim = layer(document.querySelector('header'), 'trim');
      for (let i=0; i<24; i++) {
        const bulb = document.createElement('i');
        bulb.style.setProperty('--drop', [0,4,7,8,7,4][i%6]+'px');
        bulb.style.animationDelay = -(i%7)*0.47+'s';
        trim.append(bulb);
      }
      layer(visuals, 'ornaments');
    },
    snow() {
      const snow = layer(visuals, 'snow');
      for (let i=0; i<22; i++) {
        const flake = document.createElement('i');
        flake.style.left = (i*37%100)+'%';
        flake.style.animationDuration = (10+i%8)+'s';
        flake.style.animationDelay = -(i*3.73%16)+'s';
        snow.append(flake);
      }
    },
    holly() { html.classList.add('season-holly'); }
  };
  for (const name of theme.decorations || []) components[name]?.();
  if (theme.album) {
    const link = document.createElement('a');
    link.href = 'https://www.youtube.com/watch?v='+encodeURIComponent(theme.album.video)+'&list='+encodeURIComponent(window.ManoleteMusic.youtubeList);
    link.className = 'season-song';
    link.textContent = theme.album.label;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    link.onclick = () => window.ManoletePlayer?.pause();
    document.querySelector('.album-copy').append(link);
  }
  window.ManoleteSeason = {
    slides: theme.slides,
    message(dialog, key) {
      const text = theme.messages?.[key];
      if (!text) return;
      const note = document.createElement('p');
      note.className = 'season-note';
      note.textContent = text;
      dialog.firstElementChild.after(note);
    }
  };
})();
