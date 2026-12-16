# Carnitas Ámbar

[Menú de la mesa 1](https://slvdiaz.github.io/carnitas-ambar/?mesa=1) · [Cocina](https://slvdiaz.github.io/carnitas-ambar/?cocina=1)

Demo de servicio en ocho mesas. Las fotografías y los precios son ilustrativos. El cliente agrega productos y envía notas de preparación. El equipo registra la preparación y entrega, marca agotados y agrega productos desde el panel. El pago se realiza fuera de la aplicación.

## Desarrollo

La interfaz usa React 19, Astryx y Supabase. Instala las dependencias con `npm ci`, compila con `npm run build` y sirve la carpeta `docs` mediante HTTP. GitHub Pages publica esa carpeta desde main.

La configuración del cliente solo incluye la URL y la clave publicable de Supabase. La autorización depende de Supabase Auth y de la lista de personal en el esquema privado. Las migraciones están en `supabase/migrations`. El catálogo inicial se carga al aplicar la primera migración. Cada mesa conserva sus comprobantes en el dispositivo desde el que se pidió.

Los enlaces impresos apuntan a esta ruta de Pages. Los archivos de impresión y NFC para cada mesa están en `docs/mesas`. Si cambia el dominio, actualiza los archivos antes de imprimir.

## Productos y fotografías

El personal puede editar los datos, cambiar la foto, pausar las ventas o eliminar un producto. Al eliminarlo deja de aparecer en la carta. El historial conserva el nombre, precio y opciones de cada pedido en el momento del envío.

En una instalación nueva, crea el bucket público `ambar-productos` en Supabase Storage con límite de 3 MiB por archivo y tipo permitido `image/jpeg`. Las políticas de la migración restringen la escritura al personal. El dispositivo prepara una copia JPEG de hasta 1440 px por lado y solo la sube al guardar. El formulario también permite elegir las imágenes incluidas.
