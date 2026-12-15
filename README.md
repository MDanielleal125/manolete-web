# Manolete · Web comercial

Página de presentación, carta interactiva y carrito que prepara un mensaje para WhatsApp. Proyecto independiente del POS.

## Ejecutar en Visual Studio Code

Instala Node.js 20 o superior y abre esta carpeta en VS Code. En la terminal ejecuta

```bash
npm run dev
```

Abre http://localhost:3000. No requiere instalar dependencias. Usa Ctrl+C para detener el servidor.

## Archivos

- index.html: estructura y textos de la página.
- src/styles.css: diseño adaptable.
- src/app.js: productos, categorías, carrito y mensaje de WhatsApp.
- assets/: imagen ilustrativa, fuente y licencia de la fuente.
- server.cjs: servidor local de desarrollo.

Edita los productos en la constante `items` de src/app.js. Cada fila contiene nombre, precio COP, índice de categoría y descripción. El número de WhatsApp aparece en src/app.js y en index.html.

## Antes de publicar

Los precios son ejemplos y la imagen de comida es ilustrativa. Sustituye la carta y confirma el número de WhatsApp con Manolete. La foto real del edificio, el logo y los horarios están pendientes. El sitio prepara mensajes para que el cliente los envíe en WhatsApp. No procesa pagos ni confirma pedidos automáticamente.

Para alojamiento estático publica index.html, src/ y assets/. El servidor local es solo para desarrollo.

## Git y GitHub

Crea un repositorio vacío en tu cuenta de GitHub. Desde esta carpeta ejecuta

```bash
git init
git add .
git commit -m "Versión inicial de la web de Manolete"
git branch -M main
git remote add origin https://github.com/TU_USUARIO/TU_REPOSITORIO.git
git push -u origin main
```

Reemplaza TU_USUARIO y TU_REPOSITORIO por tus datos. Para siguientes versiones usa git add ., git commit -m "Describe el cambio" y git push. No subas contraseñas ni datos de clientes.
