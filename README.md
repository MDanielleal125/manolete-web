<p align="center">
  <img src="img/brand_mark/Logo_Manolete.png" width="104" alt="Comidas Rápidas Manolete">
</p>

<h1 align="center">Manolete Web</h1>

<p align="center">Carta digital y pedidos por WhatsApp para Comidas Rápidas Manolete<br>Piedecuesta, Santander, Colombia</p>

<p align="center">
  <a href="https://manolete-web.web.app/"><strong>Visitar el sitio</strong></a> ·
  <a href="https://manolete-web.web.app/#menu">Explorar la carta</a> ·
  <a href="https://manolete-web.web.app/#album-canciones">Escuchar el álbum</a>
</p>

Manolete Web permite elegir productos, personalizar cada porción y preparar un pedido para enviarlo al restaurante por WhatsApp. Quien empieza en el computador puede escanear un código QR y continuar desde el celular sin iniciar sesión en WhatsApp Web.

La carta y el carrito son los mismos en todos los tamaños de pantalla. En el celular, las tarjetas de categorías y los filtros ayudan a encontrar un producto con pocos toques. En el computador, la carta muestra las fotos, los ingredientes y los precios lado a lado.

<table>
  <tr>
    <th width="31%">Carta en el celular</th>
    <th width="69%">Catálogo en el computador</th>
  </tr>
  <tr>
    <td valign="top"><img src="docs/screenshots/carta-celular.png" width="100%" alt="Navegación móvil y tarjetas de categorías de la carta"></td>
    <td valign="top"><img src="docs/screenshots/desktop-after.png" width="100%" alt="Carta de escritorio con buscador, categorías y hamburguesas"></td>
  </tr>
</table>

## Cómo se hace un pedido

1. **Elegir.** El cliente busca por nombre o ingrediente, selecciona una presentación y añade indicaciones para la cocina. Puede pedir dos hamburguesas iguales y quitarle la cebolla solo a una.
2. **Revisar.** El carrito muestra las cantidades y el subtotal en pesos colombianos. Se guarda en el navegador para que el cliente pueda volver a la página sin perder la selección.
3. **Completar los datos.** El cliente indica si va a recoger el pedido o necesita domicilio, elige efectivo o Nequi y añade observaciones. Para domicilios también se solicitan dirección y barrio.
4. **Enviar.** En el celular se abre WhatsApp con el mensaje preparado. En el computador se puede escanear el QR, copiar el mensaje o abrir WhatsApp Web.

**El restaurante confirma el pedido en el chat.** Abrir WhatsApp o escanear el QR deja el mensaje listo para que el cliente lo envíe. Manolete verifica disponibilidad, costo del domicilio, total y tiempo de entrega. La web no procesa pagos ni está conectada al inventario, la caja o la cocina.

## Manolete, 20 años, mil historias

El [álbum de Manolete](https://www.youtube.com/playlist?list=PLcDLZNOyNSrI) reúne 22 canciones sobre Don Manuel, su familia, el equipo y los clientes del restaurante. Se puede buscar por título y filtrar por género o temática.

En diciembre, la portada alterna Diciembre sabe a Manolete y Vamos pa’ Manolete. Al desactivar la temporada y volver a compilar, se recuperan Vamos pa’ Manolete y VIP en Manolete V1. Las 22 canciones del álbum se escuchan en YouTube. Cada título abre su video dentro de la playlist de YouTube. Los [enlaces individuales](docs/youtube-manolete.md) funcionan sin una clave de API.

## Arquitectura

El sitio se publica como archivos estáticos. La carta, el carrito y el reproductor funcionan en el navegador. React se utiliza en la interfaz de finalización del pedido.

| Componente | Tecnología y responsabilidad |
| --- | --- |
| Interfaz y catálogo | HTML, CSS y JavaScript para la navegación, los filtros y la personalización |
| Carrito | `localStorage` para conservar la selección en el mismo navegador |
| Finalización del pedido | React y `qrcode.react` para el resumen y el QR, con esbuild para compilar el módulo |
| Alojamiento | Firebase Hosting para servir el sitio, las imágenes y el audio |
| Borradores temporales | Firebase Realtime Database y Web Crypto en el modo opcional de recuperación |
| Desarrollo y pruebas | Node.js, su ejecutor de pruebas integrado y Playwright |

### Dos formas de continuar desde el celular

La [configuración del pedido](src/checkout/config.js) permite elegir entre dos modalidades.

- **`direct` · Predeterminada.** El QR contiene el enlace de WhatsApp con el mensaje completo. Funciona sin una base de datos. Cualquier persona que vea el código puede leer los datos del pedido.
- **`firebase` · Opcional.** El QR abre un enlace privado para recuperar el borrador. Las reglas de Realtime Database bloquean la lectura después de 15 minutos. La limpieza de los registros vencidos se gestiona por separado.

Consulta la [guía de configuración y seguridad](CHECKOUT.md) antes de habilitar los borradores temporales.

## Desarrollo local

Usa Node.js 22 o superior, npm y Git. Para probar el flujo directo basta con clonar el repositorio e instalar las dependencias.

```sh
git clone https://github.com/MDanielleal125/manolete-web.git
cd manolete-web
npm ci
npm run build
npm run dev
```

Abre [localhost:3000](http://localhost:3000). Si modificas el código del módulo de finalización del pedido, vuelve a ejecutar `npm run build`.

> Para hacer una prueba sin contactar al restaurante, usa datos ficticios y detente antes de enviar el mensaje en WhatsApp.

## Guía de mantenimiento

| Para cambiar | Archivo o carpeta |
| --- | --- |
| Productos, precios, variantes y disponibilidad | [src/menu-data.js](src/menu-data.js) |
| Opciones de ingredientes e indicaciones | [src/menu-customizations.js](src/menu-customizations.js) |
| Carrito, cantidades y formulario de entrega | [src/app.js](src/app.js) |
| Navegación y tarjetas móviles | [src/adaptive-mobile.js](src/adaptive-mobile.js) y [src/adaptive-mobile.css](src/adaptive-mobile.css) |
| Imágenes y textos del carrusel | [src/hero-slider.js](src/hero-slider.js) |
| Canciones, géneros, videos y orden de portada | [src/music/playlist.js](src/music/playlist.js) |
| Número de WhatsApp y modalidad del QR | [src/checkout/config.js](src/checkout/config.js) |
| Archivos que se publican | [prepare-hosting.cjs](prepare-hosting.cjs) |

### Imágenes y audio

La carta utiliza imágenes WebP, miniaturas adaptadas al ancho de pantalla y carga diferida. El reproductor solicita una pista a la vez. El proceso de publicación incluye únicamente los MP3 referenciados en la lista de reproducción.

| Carpeta | Contenido |
| --- | --- |
| `assets/music/` | Grabaciones originales conservadas en el repositorio |
| `assets/music-web/` | Versiones comprimidas, de las cuales se publican las dos canciones de portada |
| `assets/album-web/` | Adelantos archivados, excluidos de la publicación |

Los MP3 seleccionados para la publicación suman aproximadamente **3,38 MB**. La transferencia por visita depende de las canciones que se reproduzcan y de la caché del navegador.

### Pruebas

```sh
npm test
npx playwright install chromium webkit
npm run test:browser
```

Las pruebas unitarias cubren el cálculo de subtotales, la validación del pedido y la recuperación de borradores. Las pruebas de navegador comprueban la carta, el carrito, los códigos QR, los enlaces del álbum y la recuperación frente a errores de audio en escritorio y dispositivos móviles emulados.

### Publicación en Firebase

Con Firebase CLI instalada y acceso al proyecto de destino, sustituye `TU_PROJECT_ID` por su identificador.

```sh
npm run hosting:prepare
firebase deploy --only hosting --project TU_PROJECT_ID
```

El primer comando genera `hosting-public/`. El segundo publica únicamente el sitio. Si utilizas borradores temporales y cambias el catálogo, ejecuta `npm run rules` y revisa las reglas generadas antes de desplegarlas por separado. Mantén las credenciales administrativas fuera del repositorio.

## Temporadas

La edición «Diciembre sabe a Manolete» se controla desde [season-config.js](src/seasons/season-config.js). Usa `active: 'diciembre'` para activarla y `active: null` para recuperar el diseño habitual. El cambio se aplica al recargar la página. Para llevarlo al sitio público, vuelve a preparar y desplegar Hosting.

Para agregar otra temporada, añade una entrada a `themes` y selecciona su clave en `active`. Define la paleta, las decoraciones y los textos de las diapositivas en el orden del carrusel. Cada diapositiva hereda los campos que no se cambian. El campo opcional `album` agrega un enlace a un video de la playlist. Si lo omites, el álbum habitual sigue disponible.

Los mensajes `bag` y `review` se muestran en el navegador. No se incluyen en el pedido ni en el QR. El botón de pausa del carrusel también detiene las decoraciones. Con movimiento reducido, el carrusel comienza en pausa y se desactivan las animaciones del tema.
