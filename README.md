# Manolete Web

Sitio comercial de Comidas Rápidas Manolete, en Piedecuesta, Santander. Presenta el restaurante, permite explorar su carta y preparar pedidos para enviarlos por WhatsApp. También incluye un espacio para escuchar el álbum de Daniel Leal.

El proyecto está pensado para funcionar como sitio estático. El checkout prepara un resumen del pedido y el restaurante confirma la disponibilidad, el precio final y el domicilio.

## Funcionalidades

- Banner adaptable con carrusel y carga progresiva de imágenes.
- Carta por categorías, búsqueda, precios, variantes y personalizaciones.
- Carrito persistente en el navegador y cálculo del subtotal.
- Pedidos por Click to Chat, con QR directo o QR temporal mediante Firebase.
- Reproductor de 22 canciones, selección por género y reproducción aleatoria.
- Diseño adaptable a computadores, tabletas y celulares.

## Tecnologías

| Tecnología | Uso |
| --- | --- |
| HTML, CSS y JavaScript | Estructura, estilos e interacción |
| React y qrcode.react | Interfaz del QR de checkout |
| esbuild | Compilación del componente de checkout |
| Firebase Hosting | Publicación de archivos estáticos |
| Firebase Realtime Database | Borradores cifrados para continuar pedidos desde otro dispositivo |
| Node.js | Desarrollo, compilación y pruebas |
| Playwright y Node Test Runner | Pruebas de navegador y pruebas unitarias |

## Requisitos

Node.js 22 o superior y npm. Para publicar en Firebase se necesita acceso al proyecto correspondiente y Firebase CLI.

## Desarrollo local

```powershell
npm ci
npm run build
npm run dev
```

Abre http://localhost:3000. El servidor local se utiliza para desarrollo.

## Estructura

```text
index.html               Página principal
src/                     Interfaz, carta, reproductor y checkout
src/menu-data.js         Catálogo y precios
src/music/playlist.js    Álbum y orden de reproducción
src/checkout/config.js   Configuración pública del checkout
img/                     Imágenes de marca y productos
assets/music/            Audios originales
assets/music-web/        Versiones comprimidas para la web
firebase/                Reglas y utilidades de Realtime Database
tests/                   Pruebas unitarias y de navegador
prepare-hosting.cjs      Preparación de archivos para publicar
```

## Publicación

Configura el identificador del proyecto Firebase y la URL de Realtime Database según la guía [CHECKOUT.md](CHECKOUT.md). Las credenciales privadas nunca deben guardarse en el repositorio.

```powershell
npm run hosting:prepare
firebase deploy --only hosting --project TU_PROJECT_ID
```

La preparación genera `hosting-public/` con los archivos públicos necesarios. Si cambian las reglas de la base de datos, revísalas antes de ejecutar un despliegue con `--only database`, ya que reemplaza las reglas existentes.

## Recursos multimedia

El reproductor solicita una canción a la vez. Las versiones web usan MP3 a 96 kbps y los originales se conservan en el repositorio. El banner y la portada del álbum utilizan WebP. La carta carga sus imágenes de forma diferida.

La preparación para Hosting excluye los originales multimedia que tienen una versión optimizada. Los recursos WebP y MP3 reciben una caché de un día en Firebase Hosting. Si sustituyes un archivo manteniendo su nombre, puede permanecer en caché hasta que expire.

## Pruebas

```powershell
npm test
npx playwright install chromium webkit
npm run test:browser
```

Las pruebas del checkout con el emulador de Firebase y las instrucciones de seguridad están en [CHECKOUT.md](CHECKOUT.md).

## Alcance

La página no confirma pedidos ni procesa pagos automáticamente. El cliente envía el mensaje desde WhatsApp y el restaurante verifica el pedido. La integración con el POS, cocina y caja queda prevista para una etapa posterior.

## Música en un servidor independiente

El banner repite Vamos pa' Manolete, VIP en Manolete V1 y Dímelo, planchero. Desde el álbum se puede escuchar la selección completa. Siguiente en el banner vuelve al ciclo de tres temas. Un fallo de carga deja la pista seleccionada y permite reintentar.

Para servir los MP3 desde otro dominio, copia los archivos de assets/music-web al directorio público de audio conservando los nombres. Usa HTTPS, audio/mpeg y respuestas parciales HTTP 206. Configura audioBaseUrl en src/music/playlist.js con la URL de ese directorio, por ejemplo https://audio.example.com/album/. Evita incluir claves privadas. Una cadena vacía vuelve al alojamiento local.

Antes de publicar, ejecuta npm run dev y verifica en la pestaña Red que las canciones lleguen desde el nuevo dominio. Al preparar Hosting, las copias locales siguen disponibles para volver a la configuración anterior. La página consume transferencia del servidor que entrega cada MP3.
