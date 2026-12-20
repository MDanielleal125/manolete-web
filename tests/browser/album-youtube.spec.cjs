const {test,expect}=require('@playwright/test');
test('álbum con enlaces directos y adelantos individuales',async({page})=>{
  await page.addInitScript(()=>sessionStorage.setItem('manolete-silent','1'));
  await page.goto('/#album-canciones');
  const urls=await page.locator('.track-actions a').evaluateAll(nodes=>nodes.map(a=>a.href));
  expect(new Set(urls).size).toBe(22);
  expect(urls.every(u=>/^https:\/\/www.youtube.com\/watch\?v=[\w-]{11}&list=PLcDLZNOyNSrI$/.test(u))).toBeTruthy();
  await expect(page.locator('.album-copy a[href*="youtube.com/playlist"]')).toHaveCount(1);
  await expect(page.locator('.album-play',{hasText:'Adelanto'})).toHaveCount(19);
  await expect(page.locator('.album-play',{hasText:'Escuchar completa'})).toHaveCount(3);
  await page.locator('.album-play').first().click();
  const audio=page.locator('audio');
  await expect.poll(()=>audio.evaluate(a=>a.currentTime)).toBeGreaterThan(.1);
  expect(await audio.evaluate(a=>a.duration)).toBeCloseTo(60,0);
  await audio.evaluate(a=>a.currentTime=a.duration-.3);
  await expect(page.locator('#album-status')).toContainText('Fin del adelanto');
  expect(await audio.evaluate(a=>a.paused)).toBe(true);
  await expect(page.locator('#music-track')).toHaveText('Cuatro pisos, mil historias');
});
