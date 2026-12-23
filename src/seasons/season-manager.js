// Mismo calendario en cualquier dispositivo. Los intervalos MM-DD incluyen ambos extremos.
(() => {
  class SeasonalThemeManager {
    constructor(config) {
      this.config = config;
      this.clock = new Intl.DateTimeFormat('en-CA', {
        timeZone:'America/Bogota', year:'numeric', month:'2-digit', day:'2-digit'
      });
      this.motion = matchMedia('(prefers-reduced-motion: reduce)');
      this.key = 'manolete:season-motion';
      try { this.optOut = localStorage.getItem(this.key)==='off'; } catch {}
      this.name = this.resolve();
      this.theme = config.themes[this.name];
    }
    date(now=new Date()) {
      const parts=Object.fromEntries(this.clock.formatToParts(now).map(p=>[p.type,p.value]));
      return {year:+parts.year, day:parts.month+'-'+parts.day};
    }
    resolve(now) {
      const {mode,active,themes}=this.config;
      if (mode==='off' || !active || !themes[active]) return null;
      if (mode!=='auto') return active;
      const {day}=this.date(now);
      const {start,end}=themes[active];
      return (start<=end ? day>=start && day<=end : day>=start || day<=end) ? active : null;
    }
    enabled(effect) { return !!this.theme?.effects?.[effect]; }
    get moving() { return !this.optOut && !this.motion.matches; }
    start() {
      if (!this.theme) return;
      const html=document.documentElement;
      html.dataset.season=this.name;
      for(const [key,value] of Object.entries(this.theme.palette))
        html.style.setProperty('--season-'+key,value);
      const button=document.createElement('button');
      button.type='button';
      button.className='season-switch';
      button.innerHTML='<svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2v20M9 4l3 3 3-3M9 20l3-3 3 3M3 7l18 10M3 11l4-2-1-4M21 13l-4 2 1 4M3 17L21 7M6 19l1-4-4-2M18 5l-1 4 4 2"/></svg>';
      document.querySelector('#inicio').append(button);
      const sync=()=>{
        html.classList.toggle('fx-still',!this.moving);
        html.classList.toggle('fx-hidden',document.hidden);
        button.disabled=this.motion.matches;
        button.title=this.motion.matches ? 'Movimiento reducido por el dispositivo' :
          (this.moving?'Desactivar animaciones':'Activar animaciones');
        button.setAttribute('aria-label','Animaciones de temporada');
        button.setAttribute('aria-pressed',String(this.moving));
        window.dispatchEvent(new CustomEvent('season:motion',{detail:this.moving}));
      };
      button.onclick=()=>{
        this.optOut=!this.optOut;
        try { localStorage.setItem(this.key,this.optOut?'off':'on'); } catch {}
        sync();
      };
      this.motion.addEventListener('change',sync);
      document.addEventListener('visibilitychange',sync);
      sync();
    }
  }
  window.SeasonalThemeManager=SeasonalThemeManager;
  window.seasonManager=new SeasonalThemeManager(window.ManoleteSeasons);
})();
