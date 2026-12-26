const {test,expect}=require('@playwright/test');
test('visita con carga diferida y búsqueda local sin exponer la dirección',async({page})=>{
  const requests=[];
  page.on('request',req=>requests.push(req.url()));
  await page.goto('/');
  expect(requests.some(u=>/visit\.js|piedecuesta\.json|maps\.google/.test(u))).toBe(false);
  await page.click('header a[href="#sedes"]');
  await page.click('.branch-buttons [data-branch="0"]');
  await expect(page.locator('.visit-zoom')).toBeVisible();
  const origin=page.locator('#visit-origin'), submit=page.locator('#visit-form .cta');
  await origin.fill('Calle 15 #5-25');await submit.click();
  await expect(page.locator('#visit-result')).toContainText('398 m en carro');
  await expect(page.locator('.visit-streets')).toContainText('Calle 15 → Carrera 7 → Diagonal 14');
  await page.getByRole('button',{name:'Ver regreso'}).click();
  await expect(page.locator('#visit-result')).toContainText('453 m en carro');
  const back=new URL(await page.locator('#visit-route').getAttribute('href'));
  expect(back.searchParams.get('origin')).toBe('6.9820962,-73.049309');
  expect(back.searchParams.get('destination')).toContain('Calle 15 #5-25');
  await page.getByRole('button',{name:'Ver ida'}).click();
  const url=new URL(await page.locator('#visit-route').getAttribute('href'));
  expect(url.searchParams.get('origin')).toContain('Calle 15 #5-25');
  expect(url.searchParams.get('destination')).toBe('6.9820962,-73.049309');
  await origin.fill('Hoyo Grande');await submit.click();
  await expect(page.locator('#visit-result')).toContainText('Hoyo Grande');
  await origin.fill('Cl 14 #6A-06');await submit.click();
  await expect(page.locator('#visit-result')).toContainText('Esta es la dirección de Manolete');
  await origin.fill('Un sitio desconocido');await submit.click();
  await expect(page.locator('#visit-result')).toContainText('No encontré');
  expect(requests.some(u=>/maps\.google|google\.com\/maps|Hoyo|Calle%20|Calle\+/.test(u))).toBe(false);
  await page.click('[data-scale="1.6"]');
  await page.locator('#visit-map canvas').click({position:{x:52,y:65}});
  await expect(page.locator('#visit-result')).toContainText('Punto seleccionado');
  await page.click('[data-scale="0"]');
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
  expect(requests.filter(u=>u.includes('piedecuesta.json')).length).toBe(1);
});
test('ubicación con permiso y sin permiso, sin almacenar coordenadas',async({page})=>{
  await page.addInitScript(()=>Object.defineProperty(navigator,'geolocation',{value:{
    getCurrentPosition(ok,err){if(window.denied)err({code:1});else ok({coords:{latitude:6.9920962,longitude:-73.049309,accuracy:15}})}
  }}));
  await page.goto('/#visita');
  await page.click('#visit-gps');
  await expect(page.locator('#visit-result')).toContainText('1,07 km');
  await expect(page.locator('#visit-card strong')).toHaveText('Manolete Junior · Campo Verde');
  await expect(page.locator('#visit-nearest')).toContainText('La Candelaria 1,47 km');
  await page.click('.branch-tabs [data-branch="0"]');
  await expect(page.locator('#visit-result')).toContainText('1,47 km');
  await expect(page.locator('#visit-route')).toHaveAttribute('href',/origin=6\.992096/);
  expect(await page.evaluate(()=>JSON.stringify(localStorage))).not.toContain('6.992096');
  await page.evaluate(()=>window.denied=true);
  await page.click('#visit-gps');
  await expect(page.locator('#visit-result')).toContainText('denegado');
  await expect(page.locator('#visit-route')).not.toHaveAttribute('href',/origin=/);
});
test('alternativa si los datos locales no están disponibles',async({page})=>{
  await page.addInitScript(()=>{
    const request=window.fetch.bind(window);
    window.fetch=(url,...args)=>String(url).includes('piedecuesta.json')
      ? Promise.reject(new TypeError('Network unavailable')) : request(url,...args);
  });
  await page.goto('/#visita');
  await page.fill('#visit-origin','Calle 15 #5-25');
  await page.click('#visit-form .cta');
  await expect(page.locator('#visit-result')).toContainText('No se pudo cargar');
  await expect(page.locator('#visit-route')).toHaveAttribute('href',/origin=Calle/);
});
test('sedes y horario colombiano, incluido el cierre del sábado',async({page})=>{
  await page.clock.install({time:new Date('2026-12-19T21:40:17Z')});
  await page.goto('/#visita');
  await expect(page.locator('.sede-body [data-hours="0"]')).toContainText('Abrimos en 00:19');
  await expect(page.locator('.branch-pin:visible')).toHaveCount(2);
  await page.locator('.branch-pin').nth(1).click();
  await expect(page.locator('#visit-card')).toContainText('Horario por confirmar');
  await expect(page.locator('#visit-waze')).toHaveAttribute('href',/ll=6\.992/);
  await page.clock.fastForward('07:45:00');
  await expect(page.locator('.sede-body [data-hours="0"]')).toContainText('Abierto');
  await page.clock.fastForward('00:30:00');
  await expect(page.locator('.sede-body [data-hours="0"]')).toContainText('Cerrado');
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
});

test('filtrar sedes, ver detalles y ampliar el mapa de Campo Verde',async({page})=>{
  await page.goto('/#sedes');
  await page.click('[data-filter="1"]');
  await expect(page.locator('.sede-card:visible')).toHaveCount(1);
  await page.click('.sede-card:visible button');
  await expect(page.locator('#info-1')).toBeVisible();
  await page.click('[data-filter="all"]');
  await expect(page.locator('.sede-card:visible')).toHaveCount(2);
  await page.click('.mini-map [data-branch="1"]');
  await expect(page.locator('#visit-card strong')).toHaveText('Manolete Junior · Campo Verde');
  await expect(page.locator('#visit-card')).toContainText('aproximada');
});
