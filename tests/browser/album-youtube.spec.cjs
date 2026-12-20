const {test,expect}=require('@playwright/test');
test('álbum con enlaces directos sin reproducción local',async({page})=>{
  await page.addInitScript(()=>sessionStorage.setItem('manolete-silent','1'));
  const audioRequests=[];
  page.on('request',r=>{if(r.url().includes('.mp3'))audioRequests.push(r.url())});
  await page.goto('/#album-canciones');
  const urls=await page.locator('.track-actions a').evaluateAll(nodes=>nodes.map(a=>a.href));
  expect(new Set(urls).size).toBe(22);
  expect(urls.every(u=>/^https:\/\/www.youtube.com\/watch\?v=[\w-]{11}&list=PLcDLZNOyNSrI$/.test(u))).toBeTruthy();
  await expect(page.locator('.album-copy a[href*="youtube.com/playlist"]')).toHaveCount(1);
  await expect(page.locator('#album button')).toHaveCount(0);
  await expect(page.locator('.album-eyebrow').first()).toContainText('Álbum de Manolete');
  await page.fill('#album-search','planchero');
  await expect(page.locator('.album-track:visible')).toHaveCount(1);
  expect(audioRequests).toEqual([]);
});
