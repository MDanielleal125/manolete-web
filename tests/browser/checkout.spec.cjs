const {test,expect,devices}=require('@playwright/test');
const jsQR=require('jsqr');
const {PNG}=require('pngjs');
test.beforeEach(async({page})=>{await page.addInitScript(()=>sessionStorage.setItem('manolete-silent','1'));});
async function prepare(page,delivery=false){
  await page.goto('/');
  if(await page.locator('.category-gallery').isVisible()) await page.click('[data-group="1"]');
  await page.locator('[data-pick="0"]').click();
  await page.getByLabel('Sin cebolla').check();
  await page.getByRole('button',{name:'Agregar al pedido'}).click();
  await page.getByRole('button',{name:'Continuar',exact:true}).click();
  await page.getByLabel('Tu nombre').fill('José & Ana');
  if(delivery){
    await page.getByLabel('¿Cómo lo recibes?').selectOption('Domicilio');
    await page.getByLabel('Dirección',{exact:true}).fill('Calle 12 # 3-45');
    await page.getByLabel('Barrio',{exact:true}).fill('La Candelaria');
  }
  await page.getByRole('button',{name:'Revisar pedido',exact:true}).click();
}
function decode(buffer){
  const png=PNG.sync.read(buffer);
  return jsQR(new Uint8ClampedArray(png.data),png.width,png.height)?.data;
}
test('carrito persistente, QR o enlace móvil y caracteres especiales',async({page},info)=>{
  await prepare(page,true);
  if(info.project.name==='desktop-chromium'){
    const qr=page.locator('.checkout-qr svg');
    await expect(qr).toBeVisible();
    const value=decode(await qr.screenshot());
    expect(new URL(value).hostname).toBe('wa.me');
    expect(new URL(value).searchParams.get('text')).toContain('José & Ana');
    expect(new URL(value).searchParams.get('text')).toContain('Sin cebolla');
    expect(new URL(value).searchParams.get('text')).toContain('Domicilio: costo pendiente');
    await expect(page).toHaveURL(/127.0.0.1/);
  } else {
    await expect(page.getByRole('link',{name:'Abrir WhatsApp',exact:true})).toHaveAttribute('href',/wa.me/);
    await expect(page.locator('.checkout-qr')).toHaveCount(0);
  }
  await page.reload();
  await page.getByRole('button',{name:/Mi pedido/}).click();
  await expect(page.getByText('Sin cebolla')).toBeVisible();
});
test('QR inteligente recupera borrador y rechaza expiración',async({page,browser},info)=>{
  test.skip(info.project.name!=='desktop-chromium','Flujo iniciado desde computador');
  const records=new Map();
  const configure=async context=>{
    await context.route('**/src/checkout/config.js',route=>route.fulfill({contentType:'text/javascript',body:"window.ManoleteCheckoutConfig={phone:'573164669253',strategy:'firebase',databaseURL:'https://demo-default-rtdb.firebaseio.com'};"}));
    await context.route('https://demo-default-rtdb.firebaseio.com/drafts/**',async route=>{
      const req=route.request(),key=req.url();
      if(req.method()==='OPTIONS')return route.fulfill({status:204,headers:{'access-control-allow-origin':'*','access-control-allow-methods':'GET, PUT, OPTIONS','access-control-allow-headers':'*'}});
      const headers={'access-control-allow-origin':'*','content-type':'application/json'};
      if(req.method()==='PUT'){
        if(records.has(key))return route.fulfill({status:412,headers,body:'null'});
        records.set(key,{...req.postDataJSON(),createdAt:Date.now()});
      }
      return route.fulfill({status:200,headers,body:JSON.stringify(records.get(key)||null)});
    });
  };
  await configure(page.context());await prepare(page,true);
  const qr=page.locator('.checkout-qr svg');await expect(qr).toBeVisible();
  const url=decode(await qr.screenshot());expect(url).toContain('#pedido=');
  expect(url).not.toContain('José');
  const phone=await browser.newContext({...devices['Pixel 7']});await configure(phone);
  await phone.addInitScript(()=>sessionStorage.setItem('manolete-silent','1'));
  const mobile=await phone.newPage();await mobile.goto(url);
  await mobile.getByRole('button',{name:'Usar este pedido'}).click();
  await expect(mobile.getByRole('link',{name:'Abrir WhatsApp',exact:true})).toHaveAttribute('href',/wa.me/);
  for(const r of records.values())r.createdAt=Date.now()-1000000;
  await mobile.goto(url);
  await expect(mobile.getByText(/expiró o no está disponible/)).toBeVisible();
  await phone.close();
});
test('Firebase real emulado: QR entre dispositivos y expiración',async({page,browser},info)=>{
  const host=process.env.FIREBASE_DATABASE_EMULATOR_HOST;
  test.skip(!host || info.project.name!=='desktop-chromium','Requiere emulador local');
  const fs=require('node:fs');
  const admin=await fetch('http://'+host+'/.settings/rules.json?ns=demo-manolete',{
    method:'PUT',headers:{Authorization:'Bearer owner','Content-Type':'application/json'},
    body:fs.readFileSync('firebase/database.rules.json','utf8')
  });
  expect(admin.status).toBe(200);
  const configure=async context=>context.route('**/src/checkout/config.js',route=>route.fulfill({
    contentType:'text/javascript',
    body:'window.ManoleteCheckoutConfig='+JSON.stringify({phone:'573164669253',strategy:'firebase',databaseURL:'http://'+host+'/?ns=demo-manolete'})+';'
  }));
  await configure(page.context());await prepare(page,true);
  const qr=page.locator('.checkout-qr svg');await expect(qr).toBeVisible({timeout:15000});
  const url=decode(await qr.screenshot());
  const phone=await browser.newContext({...devices['Pixel 7']});await configure(phone);
  await phone.addInitScript(()=>sessionStorage.setItem('manolete-silent','1'));
  const mobile=await phone.newPage();await mobile.goto(url);
  await mobile.getByRole('button',{name:'Usar este pedido'}).click();
  await expect(mobile.getByRole('link',{name:'Abrir WhatsApp',exact:true})).toHaveAttribute('href',/wa.me/);
  const token=new URL(url).hash.slice(8).split('.')[0];
  const endpoint='http://'+host+'/drafts/'+token+'.json?ns=demo-manolete';
  const record=await (await fetch(endpoint,{headers:{Authorization:'Bearer owner'}})).json();
  record.createdAt=Date.now()-1000000;
  const expired=await fetch(endpoint,{method:'PUT',headers:{Authorization:'Bearer owner','Content-Type':'application/json'},body:JSON.stringify(record)});
  expect(expired.status).toBe(200);
  await mobile.goto(url);await expect(mobile.getByText(/expiró o no está disponible/)).toBeVisible();
  await phone.close();
});
test('pedido extenso ofrece alternativas y conserva el carrito',async({page},info)=>{
  test.skip(info.project.name!=='desktop-chromium','Validación de QR en escritorio');
  await page.addInitScript(()=>{
    localStorage.setItem('manolete-carta-v2',JSON.stringify(Array.from({length:20},()=>({id:0,opt:0,q:1,n:'Sin cebolla. '.repeat(25)}))));
  });
  await page.goto('/');
  await page.getByRole('button',{name:/Mi pedido/}).click();
  await page.getByRole('button',{name:'Continuar',exact:true}).click();
  await page.getByLabel('Tu nombre').fill('Cliente de prueba');
  await page.getByRole('button',{name:'Revisar pedido',exact:true}).click();
  await expect(page.getByText(/demasiado largo/)).toBeVisible();
  await expect(page.getByRole('button',{name:'Copiar pedido'})).toBeVisible();
  await page.getByRole('button',{name:'Editar datos'}).click();
  await expect(page.getByLabel('Tu nombre')).toHaveValue('Cliente de prueba');
});
