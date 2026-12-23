# Diciembre sabe a Manolete

Editar `src/seasons/season-config.js`, preparar Hosting y publicar cuando corresponda. El tema se decide al cargar la página, sin recargarla mientras alguien compra.

- `mode: 'manual'` activa el valor de `active`. Con `active: null` o `mode: 'off'` vuelve la portada habitual.
- `mode: 'auto'` usa la fecha de America/Bogota. El intervalo anual incluye ambos extremos, del 1 de diciembre al 6 de enero por defecto. Usar MM-DD en start y end. El build de este modo incluye la selección normal y la de temporada para que el cambio de fecha no deje canciones ausentes.
- `effects` permite cambiar individualmente garland, lights, ornaments, tree, snow, holly, sparkles, sleigh, transitions, countdown, cart, confetti, fireworks, music y youtube entre true y false. Music controla el reproductor del banner. YouTube controla las dos opciones festivas del álbum. Los enlaces originales se conservan.
- `snowIntensity` define el máximo base de copos, `particles` la cantidad base por efecto. `lightSeconds` ajusta la duración del ciclo de luces y `sleighSeconds` el intervalo entre pasadas. El motor reduce las cantidades en pantallas pequeñas o equipos con recursos limitados.
- El copo de nieve del banner guarda la preferencia del visitante en localStorage bajo manolete:season-motion. La reducción de movimiento del sistema prevalece. El reproductor se inicia únicamente tras una acción del visitante.
- Cuenta regresiva del 1 al 24 de diciembre para Navidad y del 26 al 31 para Año Nuevo. Fuegos artificiales el 31 de diciembre y el 1 de enero. Reloj y fuegos se actualizan con la página abierta.
- Para otra campaña, definir otra entrada en themes con su paleta, textos y opciones, y cambiar active. Mantener dos temas musicales disponibles en el banner si se configura uno.

## Confirmación de pedidos

Click to Chat no comunica a la web si el restaurante aceptó el pedido. Cuando exista una fuente de confirmación real, su cliente podrá emitir el evento de interfaz `manolete:order-confirmed` con detail que contenga orderId y status igual a confirmed. Solo se usa para el efecto visual, una vez por referencia y carga. El evento no actualiza estados comerciales. No emitirlo al mostrar el QR, copiar o abrir WhatsApp.

## Validación local en PowerShell

```powershell
npm test
npm run hosting:prepare
$env:TEST_HOSTING='1'
npx playwright test --workers=3
Remove-Item Env:TEST_HOSTING
```

Las pruebas de YouTube sustituyen la respuesta del reproductor remoto. Los perfiles móviles emulan Android y iOS. Para el caso de base de datos real emulada se requiere FIREBASE_DATABASE_EMULATOR_HOST.
