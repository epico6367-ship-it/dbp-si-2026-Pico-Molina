# Catálogo de productos

API CRUD de productos con Express y SQLite.

## Ejecutar localmente con Node.js

```bash
npm install
npm start
```

La aplicación queda disponible en `http://localhost:3000`.

## Ejecutar con Docker

Requiere Docker con Docker Compose.

```bash
docker compose up --build
```

Abra `http://localhost:3000`. Compose conserva la base SQLite en un volumen llamado `catalogo_datos`. Para detener el servicio, use `Ctrl+C`.

## Desplegar en Render

El repositorio contiene dos proyectos; configure el servicio para que construya desde la carpeta de este proyecto:

1. En Render, elija **New + → Web Service** e importe `epico6367-ship-it/dbp-si-2026-Pico-Molina`.
2. Use la rama `main` y establezca **Root Directory** como `pico/clase10-mi-primer-backend`.
3. Seleccione **Docker** como entorno y cree el servicio. Render detectará el `Dockerfile` de esta carpeta.
4. Al finalizar el despliegue, abra la URL `onrender.com` asignada y pruebe la web y la API.

El servidor usa `PORT` cuando lo proporciona la plataforma. No requiere secretos de entorno: este catálogo no implementa autenticación. SQLite en el plan gratuito de Render usa almacenamiento efímero; los datos pueden reiniciarse al desplegar o reiniciar el servicio. El volumen de Docker Compose solo conserva datos en ejecución local.