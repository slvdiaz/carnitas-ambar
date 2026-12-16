# Carnitas Ámbar

[Menú de la mesa 1](https://slvdiaz.github.io/carnitas-ambar/?mesa=1) · [Cocina](https://slvdiaz.github.io/carnitas-ambar/?cocina=1)

Demo de servicio en ocho mesas. Las fotografías y los precios son ilustrativos. El cliente agrega productos y envía notas de preparación. El equipo registra la preparación y entrega, marca agotados y agrega productos desde el panel. El pago se realiza fuera de la aplicación.

## Desarrollo

La interfaz usa React 19, Astryx y Supabase. Instala las dependencias con `npm ci`, compila con `npm run build` y sirve la carpeta `docs` mediante HTTP. GitHub Pages publica esa carpeta desde main.

La configuración del cliente solo incluye la URL y la clave publicable de Supabase. La autorización depende de Supabase Auth y de la lista de personal en el esquema privado. Las migraciones están en `supabase/migrations`. El catálogo inicial se carga al aplicar la primera migración. Cada mesa conserva sus comprobantes en el dispositivo desde el que se pidió.

Los enlaces impresos apuntan a esta ruta de Pages. Los archivos de impresión y NFC para cada mesa están en `docs/mesas`. Si cambia el dominio, actualiza los archivos antes de imprimir.
