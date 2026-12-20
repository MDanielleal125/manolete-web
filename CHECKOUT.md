# Checkout multidispositivo de Manolete

## Flujo

1. El cliente añade productos, adicionales e indicaciones al carrito. El carrito permanece en localStorage del mismo navegador.
2. Completa nombre, modalidad, dirección y barrio cuando aplica, pago y observaciones.
3. En pantalla táctil o estrecha puede abrir Click to Chat. En computador ve el QR y puede copiar el mensaje o abrir WhatsApp Web explícitamente.
4. El cliente revisa y envía el mensaje en WhatsApp. Manolete confirma disponibilidad, precio final, domicilio y tiempo.

Ninguna acción del QR confirma ni envía automáticamente un pedido. El carrito se conserva. WhatsApp es un canal externo y el sitio no recibe confirmación de entrega del mensaje.

## Estrategias

La configuración pública está en `src/checkout/config.js`.

- `direct` funciona sin Firebase. El QR contiene un enlace wa.me con el mensaje completo. Cualquiera que vea el QR puede leer los datos incluidos. La interfaz advierte al cliente. Un mensaje largo puede superar el límite práctico del QR y ofrece copiar o abrir WhatsApp Web.
- `firebase` guarda un borrador cifrado y entrega un QR con un enlace a la propia página. Configura `databaseURL` con la URL HTTPS de Realtime Database y cambia `strategy` a `firebase`. Ambas opciones quedan disponibles. El fragmento de la URL contiene un token y la clave de descifrado, y se elimina de la barra al aceptar o cancelar la recuperación.

Se usa AES-GCM con una clave aleatoria de 256 bits, IV aleatorio y token aleatorio independiente de 256 bits. Firebase guarda identificadores de producto, variantes y cantidades para validar la estructura, además del contenido cifrado. El nombre, la dirección y las indicaciones libres viajan cifrados. El enlace completo funciona como credencial de acceso y debe compartirse de forma privada. HTTPS es obligatorio en producción y Web Crypto requiere un contexto seguro.

## Firebase

1. Crea una Realtime Database en un proyecto autorizado. No se ha creado ni activado ningún proyecto, plan de pago o despliegue desde este repositorio.
2. Revisa `firebase/database.rules.json`. Las reglas deniegan listar borradores, permiten crear una sola vez por token, validan identificadores, variantes y cantidades, y deniegan lectura después de 15 minutos según el reloj del servidor.
3. Regenera las reglas con `npm run rules` después de cambiar el catálogo. Revisa el archivo generado antes de publicarlo.
4. Despliega las reglas en la base correspondiente usando Firebase CLI con tu proyecto autorizado. El despliegue reemplaza las reglas de esa base, así que revisa cualquier integración existente.
5. Escribe la URL pública en config.js y publica la web mediante HTTPS. No pongas claves privadas ni credenciales administrativas en el frontend.

La expiración impide leer el borrador. Realtime Database no elimina físicamente esos registros mediante estas reglas. `firebase/purge.cjs` permite a un administrador limpiar registros expirados con `DATABASE_URL` y `GOOGLE_OAUTH_ACCESS_TOKEN` en el entorno. Primero ejecuta `node firebase/purge.cjs` para contar y luego, si corresponde, `node firebase/purge.cjs --apply`. La limpieza es manual y requiere credenciales administrativas válidas. No subas esos valores a Git.

Las reglas permiten creación anónima de borradores y no ofrecen limitación de frecuencia por cliente. Antes de una operación pública de alto tráfico, revisa riesgos de abuso, cuotas y retención. Una base dedicada y controles de servidor son recomendables para un POS real. No se habilita Blaze ni se contratan servicios automáticamente.

## Catálogo y confirmación

`src/menu-data.js` define precios, variantes y productos. Un producto con `available: false` se rechaza en el checkout y en las reglas regeneradas. El catálogo local se usa para recalcular el subtotal al recuperar el pedido. Los importes del navegador y del mensaje pueden ser modificados por el cliente. La disponibilidad real y los precios definitivos deben ser verificados por el restaurante. No existe una conexión actual al inventario o POS.

Cada pedido recibe un UUID estable mientras no cambie el contenido en la sesión. El mismo borrador se reutiliza al reintentar y las reglas impiden sobrescribirlo. WhatsApp puede enviar el mismo mensaje más de una vez por acción del cliente. Para evitar duplicados comerciales, el futuro POS debe imponer unicidad por UUID al confirmar y registrar el resultado de forma transaccional.

El objeto versionado del pedido está definido por `makeOrder` y `validateOrder` en `src/checkout/core.mjs`. Incluye líneas, variantes, indicaciones, datos de entrega, pago, subtotal y fecha ISO. La integración futura debe validar precios y existencias en un servidor confiable antes de crear comandas, despacho o movimientos de caja.

## Desarrollo y pruebas

Requiere Node.js 22 o superior.

```powershell
npm ci
npm run build
npm run dev
npm test
npx playwright install chromium webkit
npm run test:browser
```

El bundle `src/checkout/checkout.bundle.js` se incluye para alojamiento estático. Recompílalo cuando cambies JSX o el núcleo. El QR usa qrcode.react. El servidor local es solo de desarrollo.

Para probar las reglas instala Firebase CLI y un JDK compatible con esa versión. Con un proyecto demo local y el emulador activo, ejecuta

```powershell
firebase emulators:exec --only database --project demo-manolete "node --test tests/firebase.test.mjs"
```

Para incluir el flujo de navegador con Firebase emulado

```powershell
firebase emulators:exec --only database --project demo-manolete "npm run test:browser"
```

Las pruebas incluyen Chromium de escritorio, emulación Android y WebKit con perfil iPhone, lectura de QR mediante jsQR, persistencia, codificación, cifrado, recuperación y expiración. La emulación de navegador no sustituye las pruebas en dispositivos físicos con la cámara y WhatsApp instalados.

## Referencias

- https://github.com/zpao/qrcode.react
- https://firebase.google.com/docs/database/security
- https://firebase.google.com/docs/database/rest/save-data
- https://firebase.google.com/docs/database/usage/billing
