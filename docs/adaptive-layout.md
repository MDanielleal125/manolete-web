# Experiencia adaptable

La página conserva el diseño de escritorio desde 1024 px. Hasta 1023 px se presenta una navegación inferior, una carta con tres vistas y una barra de pedido con el subtotal. El catálogo, el carrito y el checkout son compartidos.

La carta móvil incluye búsqueda global, filtros por precio, sugerencias, enlaces de producto y categoría, y un filtro de carnes y picadas. Las sugerencias y destacados son una selección editorial configurable en `src/adaptive-mobile.js`. No representan descuentos ni disponibilidad garantizada.

Las imágenes del catálogo usan carga diferida y variantes WebP mediante `srcset`. Para regenerar las miniaturas instala Pillow y ejecuta `python optimize-menu.py`. Si cambias las dimensiones de los originales, actualiza `ManoleteImageWidths` al inicio de `src/app.js`.

## Validación

Ejecuta `npm test` y `npm run test:browser`. Las pruebas cubren navegación móvil, carrito, enlaces y checkout. Se revisan anchos de 320 a 1440 px y se usan Chromium y WebKit emulados.

Las capturas comparativas están en `docs/screenshots/`. Las métricas LCP, INP y CLS requieren medición en dispositivos y conexiones reales después de publicar. No se han verificado los objetivos de rendimiento en producción.
