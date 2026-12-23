(() => {
  const manager=window.seasonManager;
  const theme=manager.theme;
  if (!theme) return;
  manager.start();
  if (theme.album && manager.enabled('youtube')) {
    const link = document.createElement('a');
    link.href = 'https://www.youtube.com/watch?v='+encodeURIComponent(theme.album.video)+'&list='+encodeURIComponent(window.ManoleteMusic.youtubeList);
    link.className = 'season-song';
    link.textContent = theme.album.label;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    link.onclick = () => window.ManoletePlayer?.pause();
    const listen=document.createElement('a');
    listen.className='season-listen';
    listen.href=link.href;
    listen.textContent='Reproducir álbum aquí';
    listen.setAttribute('aria-haspopup','dialog');
    listen.onclick=event=>{
      if(event.ctrlKey||event.metaKey||event.shiftKey) return;
      event.preventDefault();
      window.ManoletePlayer?.pause();
      const dialog=document.createElement('dialog');
      dialog.className='season-video';
      dialog.setAttribute('aria-label','Álbum de Manolete en YouTube');
      const close=document.createElement('button');
      close.textContent='Cerrar reproductor';
      close.onclick=()=>dialog.close();
      const frame=document.createElement('iframe');
      frame.title='Manolete — 20 años, mil historias';
      frame.src='https://www.youtube-nocookie.com/embed/videoseries?autoplay=0&list='+encodeURIComponent(window.ManoleteMusic.youtubeList);
      frame.allowFullscreen=true;
      const external=link.cloneNode();
      external.href='https://www.youtube.com/playlist?list='+encodeURIComponent(window.ManoleteMusic.youtubeList);
      external.textContent='Abrir la lista en YouTube';
      dialog.append(close,frame,external);
      dialog.onclose=()=>{dialog.remove();listen.focus();};
      document.body.append(dialog);
      dialog.showModal();
    };
    document.querySelector('.album-copy').append(link,listen);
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
  window.christmasEffects=new window.ChristmasEffects(manager);
  window.christmasEffects.start();
})();
