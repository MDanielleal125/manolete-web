# Visítanos

El destino se configura en el campo oculto destination y en el enlace de respaldo de index.html. Se mantuvieron las coordenadas de la versión anterior, 6.9820962, -73.049309. La búsqueda no escribe en el carrito, en la URL de la web ni en la base de datos. El origen se utiliza en el navegador y en el enlace voluntario de Google Maps.

Al acercarse a 300 píxeles de la sección se cargan el módulo y la cartografía. El empaquetado de Hosting añade una versión por contenido para permitir 30 días de caché. No se solicita geolocalización al cargar. El GPS necesita HTTPS o localhost y el permiso del usuario.

Se busca el camino de menor longitud para automóvil mediante A* en el grafo dirigido del extracto. El costo es la longitud de los segmentos en metros locales y la heurística es la distancia euclídea al destino proyectado sobre una vía. Ida y regreso se resuelven por separado. Las intersecciones requieren el mismo identificador en OpenStreetMap. Los sentidos, las glorietas, las barreras y los giros prohibidos del extracto condicionan las rutas. No se permite volver inmediatamente por la misma arista. Los puntos se ajustan al segmento habilitado más cercano hasta 100 m. El acceso a pie hasta ese segmento no se suma.

El resultado es orientativo y depende de la cobertura y actualización del mapa. No incorpora tráfico, cierres temporales, obras ni sentidos que falten en los datos. Google Maps puede elegir otro recorrido. Si no hay conexión, se conserva el enlace externo sin sustituir la ruta por una recta.

 La búsqueda por dirección toma la intersección de las dos vías. La placa de la vivienda se conserva en el enlace a Google Maps, pero el archivo de cruces no contiene las puertas individuales. Los barrios se representan por puntos aproximados. Los datos no sirven para determinar tarifas, zonas de cobertura ni tiempos garantizados.

## Datos cartográficos

[© OpenStreetMap contributors](https://www.openstreetmap.org/copyright). El archivo descargable [piedecuesta.json](../src/visit/piedecuesta.json) es una base derivada distribuida bajo [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/). Incluye la fecha del extracto y la atribución. No se usan servidores de teselas ni servicios externos de geocodificación.

El mapa contiene calles públicas del casco urbano, cruces y referencias de barrios y parques. Para actualizarlo, guarda la respuesta de la consulta de Overpass en city.json y la segunda consulta en turns.json junto al script. Ejecuta python generar-mapa.py en esa carpeta. Copia el resultado a src/visit, revisa las referencias de prueba y vuelve a ejecutar npm run hosting:prepare.

```
[out:json][timeout:40];
(
 way["highway"~"^(primary|primary_link|secondary|secondary_link|tertiary|tertiary_link|trunk|trunk_link|residential|unclassified|living_street|pedestrian|road|motorway|motorway_link)$"](6.956,-73.074,7.018,-73.024);
 node["place"~"^(suburb|neighbourhood|quarter|locality)$"]["name"](6.956,-73.074,7.018,-73.024);
 nwr["amenity"~"^(hospital|townhall|university|marketplace|bus_station)$"]["name"](6.956,-73.074,7.018,-73.024);
 nwr["leisure"="park"]["name"](6.956,-73.074,7.018,-73.024);
);
out geom;
```


Segunda consulta para las restricciones, barreras y vías de servicio

```
[out:json][timeout:45];
(
 rel["type"="restriction"](6.956,-73.074,7.018,-73.024);
 node["barrier"](6.956,-73.074,7.018,-73.024);
 way["highway"="service"](6.956,-73.074,7.018,-73.024);
);
out geom;
```

Ejecutar `node --test tests/router.test.mjs` y `npx playwright test visit.spec.cjs` después de actualizar los datos. Verificar los cambios de sentidos antes de cambiar las distancias esperadas.
