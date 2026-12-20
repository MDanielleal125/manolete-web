const {test,expect}=require('@playwright/test');

test('catálogo adaptable y carrito',async({page},info)=>{
  await page.addInitScript(()=>sessionStorage.setItem('manolete-silent','1'));
  await page.goto('/');
  const mobile=info.project.name!=='desktop-chromium';
  if(!mobile){await expect(page.locator('.category-gallery')).toBeHidden();return;}
  await expect(page.locator('.category-gallery')).toBeVisible();
  await expect(page.locator('#cards')).toBeHidden();
  await page.click('[data-group="1"]');
  await expect(page.locator('.category-gallery')).toBeHidden();
  await expect(page.locator('.mobile-tools')).toBeHidden();
  await page.click('#toggle-tools');
  await page.locator('[data-view-mode=list]').click();
  await expect(page.locator('#cards')).toHaveAttribute('data-view','list');
  await page.locator('[data-view-mode=compact]').click();
  await expect(page.locator('#cards')).toHaveAttribute('data-view','compact');
  await page.click('#toggle-tools');
  await page.locator('#menu-search').fill('Gaucha');
  await expect(page.locator('#cards .mobile-product')).toHaveCount(1);
  await page.locator('#cards [data-add]').first().click();
  await expect(page.locator('#count')).toHaveText('1');
  await expect(page.locator('#mobile-cart-bar')).toContainText('$30.000');
  await page.locator('#mobile-cart-bar').click();
  await expect(page.locator('dialog')).toContainText('Gaucha');
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBeTruthy();
});

test('sin desbordamiento en anchos previstos',async({page},info)=>{
  test.skip(info.project.name!=='desktop-chromium','Verificación de anchos en Chromium');
  await page.addInitScript(()=>sessionStorage.setItem('manolete-silent','1'));
  for(const width of [320,360,375,390,430,768,1024,1440]){
    await page.setViewportSize({width,height:850});await page.goto('/');
    expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),String(width)).toBeTruthy();
    if(width<1024)await page.click('[data-group="1"]');
    await expect(page.locator('#cards .product').first()).toBeVisible();
  }
});

test('enlace de producto',async({page},info)=>{
  test.skip(info.project.name==='desktop-chromium','Enlaces de producto móviles');
  await page.addInitScript(()=>sessionStorage.setItem('manolete-silent','1'));
  await page.goto('/?producto=0#menu');
  await expect(page.locator('#d')).toContainText('Gaucha');
});

test('seguir eligiendo conserva la categoría y el desplazamiento',async({page})=>{
  await page.setViewportSize({width:360,height:720});
  await page.addInitScript(()=>sessionStorage.setItem('manolete-silent','1'));
  await page.goto('/#menu');
  await page.click('[data-group="1"]');
  await expect(page.locator('#tabs')).toBeHidden();
  await page.locator('[data-pick="6"]').evaluate(b=>b.scrollIntoView({behavior:'instant',block:'center'}));
  const before=await page.evaluate(()=>scrollY);
  await page.click('[data-pick="6"]');
  await page.click('#pick-form .cta');
  await page.getByText('Seguir eligiendo',{exact:true}).click();
  await expect(page.locator('.category-head h3')).toHaveText('Hamburguesas');
  await expect.poll(()=>page.evaluate(()=>scrollY)).toBe(before);
  await page.click('#back-categories');
  await expect(page.locator('.category-gallery')).toBeVisible();
  await page.click('[data-group="6"]');
  await expect(page.locator('.category-head h3')).toHaveText('Bebidas');
  await expect(page.locator('#count')).toHaveText('1');
});
