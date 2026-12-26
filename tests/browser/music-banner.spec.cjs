const {test,expect}=require('@playwright/test');

test('el banner repite sus dos canciones y permite avanzar',async({page})=>{
  await page.addInitScript(()=>sessionStorage.setItem('manolete-silent','1'));
  await page.goto('/');
  const state=()=>page.evaluate(()=>window.ManoletePlayer.getState());
  const title=()=>page.locator('#music-track').textContent();
  await expect.poll(title).toBe('Diciembre sabe a Manolete');
  expect((await state()).queueLength).toBe(2);
  for(const expected of ["Vamos pa' Manolete",'Diciembre sabe a Manolete']){
    await page.locator('#music-next').click();
    await expect.poll(title).toBe(expected);
  }
});

test('un error conserva la pista y reintentar reproduce el mismo MP3',async({page})=>{
  await page.addInitScript(()=>sessionStorage.setItem('manolete-silent','1'));
  await page.goto('/');
  const original=await page.evaluate(()=>{
    const track=window.ManoleteMusic.tracks[7];
    const src=track.src;
    track.src='assets/music-web/no-existe.mp3';
    window.changes=[];
    window.addEventListener('manolete:trackchange',e=>window.changes.push(e.detail.index));
    return src;
  });
  await page.click('#music-next');
  await expect(page.locator('#music-toggle')).toContainText('Reintentar');
  await page.waitForTimeout(2150);
  expect(await page.evaluate(()=>[...new Set(window.changes)])).toEqual([7]);
  await expect(page.locator('#music-track')).toHaveText("Vamos pa' Manolete");
  await page.evaluate(src=>window.ManoleteMusic.tracks[7].src=src,original);
  await page.click('#music-toggle');
  await expect.poll(()=>page.locator('audio').evaluate(a=>a.currentTime)).toBeGreaterThan(.2);
  await page.locator('audio').evaluate(a=>a.currentTime=a.duration-.25);
  await expect(page.locator('#music-track')).toHaveText('Diciembre sabe a Manolete');
  await expect.poll(()=>page.locator('audio').evaluate(a=>a.currentTime)).toBeGreaterThan(.2);
  await page.locator('audio').evaluate(a=>a.currentTime=a.duration-.25);
  await expect(page.locator('#music-track')).toHaveText("Vamos pa' Manolete");
});
test('navegación y tarjetas de la carta',async({page},info)=>{
  await page.addInitScript(()=>sessionStorage.setItem('manolete-silent','1'));
  await page.setViewportSize({width:390,height:844});
  await page.goto('/');
  await expect(page.locator('header nav a')).toHaveText(['Inicio','La carta','Nuestras sedes','Álbum']);
  await page.click('header a[href="#menu"]');
  await page.waitForTimeout(900);
  if(info.project.name==='desktop-chromium')await page.screenshot({path:'docs/screenshots/carta-celular.png'});
  await page.click('[data-group="3"]');
  await expect(page.locator('#cards')).toContainText('Papas Locas');
  for(const id of ['album','sedes','inicio']){
    await page.click('header nav a[href="#'+id+'"]');
    await expect(page.locator('#'+id)).toBeInViewport();
  }
});
