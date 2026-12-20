const {test,expect}=require('@playwright/test');

test('catálogo adaptable y carrito',async({page},info)=>{
  await page.addInitScript(()=>sessionStorage.setItem('manolete-silent','1'));
  await page.goto('/');
  const mobile=info.project.name!=='desktop-chromium';
  if(!mobile){await expect(page.locator('.mobile-nav')).toBeHidden();return;}
  await expect(page.locator('.mobile-nav')).toBeVisible();
  await page.locator('[data-view-mode=list]').click();
  await expect(page.locator('#cards')).toHaveAttribute('data-view','list');
  await page.locator('[data-view-mode=compact]').click();
  await expect(page.locator('#cards')).toHaveAttribute('data-view','compact');
  await page.locator('[data-nav=featured]').click();
  await expect(page.locator('#mobile-feature-label')).toBeVisible();
  await page.locator('#menu-search').fill('Gaucha');
  await expect(page.locator('#cards .mobile-product')).toHaveCount(1);
  await page.locator('#cards [data-add]').first().click();
  await expect(page.locator('#mobile-count')).toHaveText('1');
  await expect(page.locator('#mobile-cart-bar')).toContainText('$30.000');
  await page.locator('[data-nav=order]').click();
  await expect(page.locator('dialog')).toContainText('Gaucha');
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBeTruthy();
});

test('sin desbordamiento en anchos previstos',async({page},info)=>{
  test.skip(info.project.name!=='desktop-chromium','Verificación de anchos en Chromium');
  await page.addInitScript(()=>sessionStorage.setItem('manolete-silent','1'));
  for(const width of [320,360,375,390,430,768,1024,1440]){
    await page.setViewportSize({width,height:850});await page.goto('/');
    expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),String(width)).toBeTruthy();
    await expect(page.locator('#cards .product').first()).toBeVisible();
  }
});

test('enlace de producto',async({page},info)=>{
  test.skip(info.project.name==='desktop-chromium','Enlaces de producto móviles');
  await page.addInitScript(()=>sessionStorage.setItem('manolete-silent','1'));
  await page.goto('/?producto=0#menu');
  await expect(page.locator('#d')).toContainText('Gaucha');
});
