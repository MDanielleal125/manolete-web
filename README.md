# Manolete · Web comercial

Página de presentación, carta interactiva, álbum y checkout multidispositivo. El POS es una integración futura.

## Ejecutar

Instala Node.js 22 o superior y ejecuta

```powershell
npm ci
npm run build
npm run dev
```

Abre http://localhost:3000. Ctrl+C detiene el servidor.

## Pedidos

El checkout funciona por defecto con Click to Chat y QR directo. La estrategia Firebase requiere configurar una base autorizada. Consulta [la guía de checkout](CHECKOUT.md) para configuración, seguridad, pruebas y límites.

El catálogo está en `src/menu-data.js`, las imágenes en `img/menu/` son ilustrativas y las opciones rápidas en `src/menu-customizations.js`. Confirma el número de WhatsApp y los precios con Manolete antes de publicar.

## Música

Coloca los archivos en `assets/music/` y edita `src/music/playlist.js`. Usa `enabled`, `autoplay`, `volume` y `shuffle` para configurar la reproducción. `bannerPriority` define las canciones iniciales del banner.

## Publicación estática

Publica `index.html`, `src/`, `img/` y `assets/` mediante HTTPS. El bundle del QR está incluido en `src/checkout/checkout.bundle.js`. Ejecuta `npm run build` después de modificar el código del checkout.

No subas credenciales ni datos reales de clientes al repositorio.
