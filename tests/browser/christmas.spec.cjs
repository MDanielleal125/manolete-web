const {test,expect}=require('@playwright/test');

test('sin audio de entrada, preferencia persistente y YouTube bajo demanda',async({page})=>{
  const requests=[];
  page.on('request',r=>{if(/\.mp3|youtube-nocookie/.test(r.url())) requests.push(r.url());});
  await page.goto('/');
  await expect(page.locator('.music-entry')).toHaveCount(0);
  await expect(page.locator('audio')).toHaveJSProperty('paused',true);
  const control=page.locator('.season-switch');
  await control.click();
  await expect(page.locator('.season-snow')).toBeHidden();
  await page.reload();
  await expect(control).toHaveAttribute('aria-pressed','false');
  await expect(page.locator('#slide-pause')).toHaveText('Reproducir');
  await control.click();
  await expect(page.locator('canvas.season-snow')).toBeVisible();
  expect(requests).toEqual([]);
  await page.route('https://www.youtube-nocookie.com/**',r=>r.fulfill({body:'Player',contentType:'text/html'}));
  await page.click('.season-listen');
  await expect(page.locator('.season-video iframe')).toHaveAttribute('src',/autoplay=0&list=PLcDLZNOyNSrI/);
  await page.click('.season-video button');
  await expect(page.locator('.season-video iframe')).toHaveCount(0);
});

test('partículas de carrito y confeti exclusivo de confirmación',async({page})=>{
  await page.goto('/');
  await page.evaluate(()=>{
    window.fxCalls=[];
    const fx=window.christmasEffects, run=fx.celebrate.bind(fx);
    fx.celebrate=confirmed=>{window.fxCalls.push(confirmed);run(confirmed);};
  });
  if(await page.locator('.category-gallery').isVisible()){
    await page.click('[data-group="1"]');
    await page.locator('[data-add]').first().click();
    await page.click('#mobile-cart-bar');
  }else{
    await page.click('[data-pick="0"]');
    await page.click('#pick-form .cta');
  }
  await page.getByRole('button',{name:'Continuar',exact:true}).click();
  await page.getByLabel('Tu nombre').fill('Prueba');
  await page.getByRole('button',{name:'Revisar pedido',exact:true}).click();
  await expect(page.locator('#checkout-root a').first()).toHaveAttribute('href',/^https:\/\/(wa\.me|web\.whatsapp\.com)/);
  expect(await page.evaluate(()=>window.fxCalls)).toEqual([false]);
  const calls=await page.evaluate(()=>{
    for(const status of ['pending','confirmed','confirmed']){
      dispatchEvent(new CustomEvent('manolete:order-confirmed',{detail:{orderId:'demo',status}}));
    }
    return window.fxCalls;
  });
  expect(calls).toEqual([false,true]);
});

test('cambio de año en Colombia y efectos independientes',async({page})=>{
  await page.goto('/');
  const result=await page.evaluate(()=>{
    const cfg=structuredClone(window.ManoleteSeasons);
    cfg.mode='auto';
    const m=new SeasonalThemeManager(cfg);
    const dates=['2026-12-01T04:59Z','2026-12-01T05:00Z','2027-01-07T04:59Z','2027-01-07T05:00Z'];
    const fx=window.christmasEffects;
    const days=['2026-12-25T04:59Z','2026-12-25T05:00Z','2027-01-01T04:59Z','2027-01-01T05:00Z','2027-01-02T05:00Z'];
    return [dates.map(d=>m.resolve(new Date(d))),days.map(d=>{
      fx.calendar(new Date(d));return [!fx.clock.hidden,fx.finale];
    })];
  });
  expect(result).toEqual([[null,'diciembre','diciembre',null],[[true,false],[false,false],[true,true],[false,true],[false,false]]]);
});

test('efectos desactivados desde el primer render',async({page})=>{
  await page.route('**/season-config.js*',async route=>{
    const response=await route.fetch();
    await route.fulfill({response,body:await response.text()+'\nObject.assign(window.ManoleteSeasons.themes.diciembre.effects,{tree:false,music:false,youtube:false,sleigh:false,lights:false})'});
  });
  await page.goto('/');
  await expect(page.locator('.season-tree,.season-sleigh,.season-trim i,.season-listen')).toHaveCount(0);
  await expect(page.locator('#music-toggle')).toBeHidden();
  await expect(page.locator('.season-trim')).toBeVisible();
});

test('espacio para el reloj, controles y carta en tableta y escritorio',async({page},info)=>{
  test.skip(info.project.name!=='desktop-chromium','Matriz de tamaños en Chromium');
  await page.goto('/');
  for(const width of [320,360,390,620,621,768,820,1023,1024,1280,1440]){
    await page.setViewportSize({width,height:850});
    await page.waitForTimeout(100);
    const collisions=await page.evaluate(()=>{
      const box=q=>document.querySelector(q).getBoundingClientRect();
      const clock=box('.season-clock');
      return ['.season-switch','#slide-pause','.hero-brand','#slide-title','.music-player'].filter(q=>{
        const b=box(q);
        return b.width && clock.width && b.x<clock.right && b.right>clock.x && b.top<clock.bottom && b.bottom>clock.top;
      });
    });
    expect(collisions,String(width)).toEqual([]);
    expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
  }
});
