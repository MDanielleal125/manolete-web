/* Carrusel de Manolete. Edita esta lista para agregar imágenes. */
(() => {
  const defaults = [
    { src: 'img/hero_section/edificio_manolete.webp', title: 'Los grandes antojos tienen', accent: 'nombre.', description: 'Hamburguesas, perros y papas locas. Arma tu pedido y confírmalo con nosotros por WhatsApp.', position: 'center 42%' },
    { src: 'img/hero_section/manolete-fondo-hamburguesa-cumpleaños.webp', title: 'Celebra en', accent: 'Manolete', description: 'Comparte tus cumpleaños y momentos especiales alrededor de una buena hamburguesa.', position: 'center center' },
    { src: 'img/hero_section/slider-perro.webp', title: 'Perros', accent: 'calientes', description: 'Un antojo con queso, tocineta y salsas para disfrutar a tu manera.', position: 'center center' },
    { src: 'img/hero_section/slider-papas-locas.webp', title: 'Papas', accent: 'locas', description: 'Papas doradas con complementos para compartir o disfrutar a tu ritmo.', position: 'center center' },
    { src: 'img/hero_section/slider-picada.webp', title: 'Una picada', accent: 'para compartir', description: 'Una combinación de carnes y acompañamientos para poner en el centro de la mesa.', position: 'center center' }
  ];
  const season = window.ManoleteSeason;
  const slides = defaults.map((slide, i) => ({...slide, ...season?.slides?.[i]}));
  slides.splice(2,0,{src:'img/hero_section/junior.webp', title:'Manolete', accent:'Junior', description:'Nos vemos en Campo Verde. Conoce nuestra otra sede en Piedecuesta.',position:'center 66%',junior:true});
  const root = document.querySelector('.menu-slider');
  if (!root) return;
  const find = id => root.querySelector('#' + id);
  const visuals = root.querySelector('.slider-visuals');
  const dots = find('slide-dots');
  const pause = find('slide-pause');
  const status = find('slide-status');
  const title = find('slide-title');
  const accent = find('slide-accent');
  const description = find('slide-description');
  const motion = window.matchMedia('(prefers-reduced-motion: reduce)');

  if (season) {
    title.textContent = slides[0].title;
    accent.textContent = slides[0].accent;
    description.textContent = slides[0].description;
    if (slides[0].src !== defaults[0].src) {
      const first=visuals.querySelector('img');
      first.parentNode.querySelectorAll('source').forEach(source=>source.remove());
      first.src=mediaURL(slides[0].src);
    }
  }
  const images = [visuals.querySelector('.slider-image')];
  const loads = new Map();
  const failed = new Set();
  const duration = () => 5000;
  let current = 0, requested = 0, sequence = 0, elapsed = 0;
  let paused = Boolean(season && !window.seasonManager.moving), focused = false, visible = true, loading = false, transitionTimer;
  let lastTick = performance.now(), touchStart = null;

  slides.forEach((slide, index) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'slider-dot';
    button.setAttribute('aria-label', 'Ir a imagen ' + (index + 1) + ' de ' + slides.length + ': ' + slide.title + ' ' + slide.accent);
    button.addEventListener('click', () => go(index, true));
    dots.appendChild(button);
    if (index > 0) {
      const image = document.createElement('img');
      image.className = slide.junior ? 'slider-image junior-image' : 'slider-image';
      image.alt = '';
      image.decoding = 'async';
      const picture = document.createElement('picture');
      const avif=slide.src.replace(/\.webp$/,'.avif');
      for(const path of [avif.replace('.avif','.mobile.avif'),avif]) {
        if(!window.mediaVersions?.[path]) continue;
        const source=document.createElement('source');
        source.type='image/avif';
        if(path!==avif) source.media='(max-width: 600px) and (max-resolution: 2.5dppx)';
        source.dataset.url=mediaURL(path);
        picture.append(source);
      }
      picture.append(image);
      visuals.append(picture);
      images.push(image);
    }
    images[index].style.setProperty('--slide-position', slide.position);
    images[index].style.setProperty('--slide-mobile-position', index === 0 ? '58% top' : '78% center');
  });
  const buttons = Array.from(dots.children);

  function load(index) {
    if (loads.has(index)) return loads.get(index);
    const image = images[index];
    if (image.complete && image.naturalWidth > 0) return Promise.resolve();
    const promise = new Promise((resolve, reject) => {
      image.addEventListener('load', resolve, { once: true });
      image.addEventListener('error', () => reject(new Error('Imagen no disponible')), { once: true });
      if (!image.getAttribute('src') || (image.complete && image.naturalWidth === 0)) {
        image.parentNode.querySelectorAll('source[data-url]').forEach(source=>source.srcset=source.dataset.url);
        image.src=mediaURL(slides[index].src);
      }
    });
    loads.set(index, promise);
    promise.catch(() => loads.delete(index));
    return promise;
  }

  function renderControls() {
    buttons.forEach((button, index) => {
      if (index === current) {
        button.setAttribute('aria-current', 'true');
        button.style.setProperty('--progress', String(elapsed / duration()));
      } else {
        button.removeAttribute('aria-current');
        button.style.setProperty('--progress', '0');
      }
    });
    pause.textContent = paused ? 'Reproducir' : 'Pausar';
    pause.setAttribute('aria-label', paused ? 'Reanudar reproducción automática' : 'Pausar reproducción automática');
  }

  function nextAvailable(from, direction) {
    for (let step = 1; step < slides.length; step++) {
      const index = (from + direction * step + slides.length * 2) % slides.length;
      if (!failed.has(index)) return index;
    }
    return from;
  }

  async function go(index, manual = false, direction = 1) {
    index = (index + slides.length) % slides.length;
    const token = ++sequence;
    requested = index;
    loading = true;
    try {
      await load(index);
      if (token !== sequence) return;
      const previous = current;
      current = index;
      elapsed = 0;
      if (previous !== current) {
        clearTimeout(transitionTimer);
        root.classList.remove('is-changing');
        images.forEach((image, i) => {
          image.classList.remove('is-entering', 'is-leaving');
          image.classList.toggle('is-active', i === current);
        });
        if (!motion.matches) {
          images[previous].classList.add('is-leaving');
          void root.offsetWidth;
          images[current].classList.add('is-entering');
          root.classList.add('is-changing');
          transitionTimer = setTimeout(() => {
            images.forEach(image => image.classList.remove('is-entering', 'is-leaving'));
            root.classList.remove('is-changing');
          }, 1100);
        }
      }
      const junior=slides[current].junior;
      const link=root.querySelector('.actions .cta');
      link.href=junior?'#junior':'#menu';
      link.textContent=junior?'Ver sede':'Explorar menú';
      const route=root.querySelector('.actions a:last-child');
      route.href=junior?'#junior':'#visita';
      route.hidden=!!junior;
      title.textContent = slides[current].title;
      accent.textContent = slides[current].accent;
      description.textContent = slides[current].description;
      if (manual) status.textContent = 'Imagen ' + (current + 1) + ' de ' + slides.length + '. ' + slides[current].title + ' ' + slides[current].accent;
      renderControls();

    } catch {
      if (token !== sequence) return;
      failed.add(index);
      requested = current;
      elapsed = 0;
      if (manual) status.textContent = 'No se pudo cargar esa imagen.';
      else {
        const next = nextAvailable(current, direction);
        if (next !== current) { go(next, false, direction); return; }
        paused = true;
      }
      renderControls();
    } finally {
      if (token === sequence) loading = false;
    }
  }

  function step(direction) {
    go(nextAvailable(requested, direction), true, direction);
  }
  find('slide-prev').addEventListener('click', () => step(-1));
  find('slide-next').addEventListener('click', () => step(1));
  pause.addEventListener('click', () => {
    paused = !paused;
    if (!paused) focused = false;
    lastTick = performance.now();
    renderControls();
  });
  root.addEventListener('keydown', event => {
    if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
      event.preventDefault();
      step(event.key === 'ArrowLeft' ? -1 : 1);
    }
  });
  root.addEventListener('focusin', event => {
    focused = event.target.matches(':focus-visible');
    if (focused) { paused = true; renderControls(); }
  });
  root.addEventListener('focusout', event => { focused = root.contains(event.relatedTarget) && focused; });
  root.addEventListener('touchstart', event => {
    const touch = event.changedTouches[0];
    touchStart = { x: touch.clientX, y: touch.clientY };
  }, { passive: true });
  root.addEventListener('touchend', event => {
    if (!touchStart) return;
    const touch = event.changedTouches[0];
    const dx = touch.clientX - touchStart.x, dy = touch.clientY - touchStart.y;
    touchStart = null;
    if (Math.abs(dx) > 55 && Math.abs(dx) > Math.abs(dy) * 1.5) step(dx < 0 ? 1 : -1);
  }, { passive: true });
  root.addEventListener('touchcancel', () => { touchStart = null; }, { passive: true });
  if(season){
    let previousMotion=window.seasonManager.moving;
    window.addEventListener('season:motion',({detail})=>{
      if(previousMotion===detail) return;
      previousMotion=detail;
      paused=!detail;
      renderControls();
    });
  }else motion.addEventListener('change', event => { paused = event.matches; renderControls(); });
  document.addEventListener('visibilitychange', () => { lastTick = performance.now(); });
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(entries => { visible = entries[0].isIntersecting; }, { threshold: 0.15 }).observe(root);
  }
  renderControls();
  setInterval(() => {
    const now = performance.now(), delta = Math.min(now - lastTick, 200);
    lastTick = now;
    if (paused || focused || !visible || document.hidden || loading) return;
    const previous=elapsed;
    elapsed = Math.min(duration(), elapsed + delta);
    if(previous<3500 && elapsed>=3500 && !navigator.connection?.saveData) {
      load(nextAvailable(current,1)).catch(()=>{});
    }
    buttons[current].style.setProperty('--progress', String(elapsed / duration()));
    if (elapsed >= duration()) go(nextAvailable(current, 1));
  }, 100);

})();
