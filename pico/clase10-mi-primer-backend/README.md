# Catálogo de productos

Aplicación Express y SQLite para consultar un catálogo y administrar productos con roles.

## Ejecutar localmente

Requiere Node.js 24 o superior.

```powershell
npm ci
npm start
```

Abre <http://localhost:3000>. El catálogo requiere iniciar sesión: el registro crea cuentas `usuario`, que pueden consultar los productos, pero no modificarlos. Solo el administrador puede crear, actualizar o eliminar productos. Al iniciar, la aplicación prepara la base SQLite y conserva los productos existentes. Configura `ADMIN_CORREO` y `ADMIN_PASSWORD` en el entorno para crear o actualizar la cuenta administradora.

En PowerShell, antes de `npm start`:

```powershell
$env:JWT_SECRET = "un-secreto-aleatorio-largo"
$env:ADMIN_CORREO = "admin@example.com"
$env:ADMIN_PASSWORD = "una-clave-segura"
```

`JWT_SECRET` es obligatorio en producción. No publiques los secretos ni el archivo `.env`.

## Pruebas

```powershell
npm test
npm run test:coverage
```

Jest usa una base SQLite en memoria para que las pruebas no alteren `datos.db`. La suite comprueba respuestas 201, 400, 401, 403, 404 y 409.

## API

| Método | Ruta | Acceso |
| --- | --- | --- |
| POST | `/api/auth/registro` | Público; valida y crea rol `usuario`. |
| POST | `/api/auth/login` | Público; devuelve JWT con expiración de una hora. |
| GET | `/api/productos?buscar=cuad&pagina=1&limite=10` | Usuario o admin; búsqueda y paginación (máximo 100). |
| GET | `/api/productos/:id` | Usuario o admin; consulta un producto o responde 404. |
| POST | `/api/productos` | Admin; crea producto y valida campos. |
| PUT | `/api/productos/:id` | Admin; actualiza o responde 404. |
| DELETE | `/api/productos/:id` | Admin; elimina o responde 404. |

Las rutas de administración requieren `Authorization: Bearer <token>`. Las consultas SQL usan parámetros `?`.

## Docker

```powershell
Copy-Item .env.example .env
```

Edita `.env` con secretos propios y ejecuta:

```powershell
docker compose up --build
```

Compose sirve la aplicación en <http://localhost:3000> y conserva la base en un volumen local.

## Render

Este monorepo contiene más de una aplicación. Para desplegar el catálogo:

1. Conecta `epico6367-ship-it/dbp-si-2026-Pico-Molina` en Render.
2. Usa la rama `main` y establece **Root Directory** en `pico/clase10-mi-primer-backend`.
3. Selecciona **Docker**; Render detectará el `Dockerfile`.
4. En **Environment**, configura `JWT_SECRET`, `ADMIN_CORREO` y `ADMIN_PASSWORD`. El blueprint genera `JWT_SECRET` automáticamente si creas el servicio desde `render.yaml`; si ya creaste el servicio manualmente, añade los tres valores en el panel:
   - `JWT_SECRET`: genera un valor aleatorio largo y privado.
   - `ADMIN_CORREO`: el correo con el que iniciarás sesión como administrador.
   - `ADMIN_PASSWORD`: una contraseña segura que tú elijas para ese administrador.
5. Guarda los cambios, despliega y usa `ADMIN_CORREO` y `ADMIN_PASSWORD` en el formulario **Iniciar sesión**.

El servidor crea o actualiza la cuenta administradora con esos datos al iniciar. No pongas la contraseña ni el secreto JWT en el código o en GitHub. El plan gratuito puede dormir tras inactividad y su disco es efímero; SQLite puede reiniciarse en despliegues. Para conservar datos en producción, usa una base gestionada.
