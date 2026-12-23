const {test,expect}=require('@playwright/test');

test('carga ligera, cinco fotos y checkout diferido', async({page})=>{
  await page.addInitScript(()=>sessionStorage.setItem('manolete-silent','1'));
  const urls=[];
  page.on('request',r=>urls.push(r.url()));
  await page.goto('/');
  await page.evaluate(()=>document.fonts.ready);
  expect(urls.some(url=>url.includes('checkout.bundle.js') || url.includes('.mp3'))).toBe(false);
  expect(urls.some(url=>url.includes('.woff2'))).toBe(true);
  for(let i=0;i<5;i++){
    await page.locator('.slider-dot').nth(i).evaluate(el=>el.click());
    await expect.poll(()=>page.locator('.slider-image').nth(i).evaluate(img=>
      img.classList.contains('is-active') && img.complete && img.naturalWidth>0)).toBe(true);
  }
  if(process.env.TEST_HOSTING){
    const selected=await page.locator('.slider-image').evaluateAll(imgs=>imgs.map(img=>img.currentSrc));
    for(const url of selected) expect(url).toMatch(/\.(avif|webp)\?v=/);
    if(page.context().browser().browserType().name()==='chromium')
      expect(selected.every(url=>url.includes('.avif?v='))).toBe(true);
    expect(urls.some(url=>url.includes('carta.png'))).toBe(false);
  }
});

test('la caché del paquete sirve rangos de audio sin otra descarga',async({page,browserName})=>{
  test.skip(!process.env.TEST_HOSTING || browserName!=='chromium','Verifica el paquete de Hosting con Chromium');
  await page.addInitScript(()=>sessionStorage.setItem('manolete-silent','1'));
  await page.goto('/');
  await page.evaluate(()=>navigator.serviceWorker.ready.then(()=>true));
  await page.waitForFunction(()=>navigator.serviceWorker.controller!==null);
  await page.locator('#music-next').click();
  await expect.poll(()=>page.evaluate(async()=>{
    const cache=await caches.open('manolete-audio-v1');
    return (await cache.keys()).map(r=>r.url);
  }),{timeout:10000}).toContainEqual(expect.stringMatching(/08\.mp3\?v=/));
  const result=await page.evaluate(async()=>{
    const cache=await caches.open('manolete-audio-v1');
    const url=(await cache.keys()).find(r=>r.url.includes('08.mp3')).url;
    const saved=new Uint8Array(await (await cache.match(url)).arrayBuffer());
    const r=await fetch(url,{headers:{Range:'bytes=20-39'}});
    const bytes=new Uint8Array(await r.arrayBuffer());
    return [r.status,!!r.headers.get('x-saved'),bytes.length,bytes.every((b,i)=>b===saved[i+20])];
  });
  expect(result).toEqual([206,true,20,true]);
});

