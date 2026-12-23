const {test,expect}=require('@playwright/test');
test.beforeEach(async({page})=>{
  await page.addInitScript(()=>sessionStorage.setItem('manolete-silent','1'));
});
test('temporada activa, movimiento reducido y mensajes de compra',async({page})=>{
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.goto('/');
  await expect(page.locator('#slide-title')).toHaveText('Diciembre sabe a');
  await expect(page.locator('#slide-pause')).toHaveText('Reproducir');
  await expect(page.locator('.season-snow')).toBeHidden();
  await expect(page.locator('.season-trim i').first()).toHaveCSS('animation-name','none');
  await expect(page.locator('.season-ornaments')).toHaveCSS('pointer-events','none');
  await expect(page.locator('.season-song')).toHaveAttribute('href',/HrhGC0KtjpE.*PLcDLZNOyNSrI/);
  await page.click('#slide-next');
  await expect(page.locator('#slide-title')).toHaveText('Una noche de');
  if(await page.locator('.category-gallery').isVisible())await page.click('[data-group="1"]');
  await page.click('[data-pick="0"]');
  await page.click('#pick-form .cta');
  await expect(page.locator('#d .season-note')).toContainText('Felices fiestas');
  await page.getByRole('button',{name:'Continuar',exact:true}).click();
  await page.getByLabel('Tu nombre').fill('Prueba');
  await page.getByRole('button',{name:'Revisar pedido',exact:true}).click();
  await expect(page.locator('#d .season-note')).toContainText('Feliz Navidad');
  await expect(page.locator('#checkout-root')).not.toBeEmpty();
});
test('sin temporada se conserva la portada habitual',async({page})=>{
  await page.route('**/season-config.js*',route=>route.fulfill({contentType:'text/javascript',body:'window.ManoleteSeasons={active:null,themes:{}};'}));
  await page.goto('/');
  await expect(page.locator('#slide-title')).toHaveText('Los grandes antojos tienen');
  await expect(page.locator('.season-trim,.season-snow,.season-song')).toHaveCount(0);
  await page.click('header .cart');
  await expect(page.locator('#d .season-note')).toHaveCount(0);
});
