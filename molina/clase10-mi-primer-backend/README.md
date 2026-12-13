# Planifica UTM

Aplicación web para gestionar tareas académicas. Proyecto de la asignatura
**Desarrollo Basado en Plataformas**.

## Objetivo

Permitir que un estudiante **registre, consulte, actualice, elimine, busque y
filtre** sus tareas académicas (por estado y por prioridad), guardándolas en una
base de datos para que no se pierdan al cerrar el navegador.

## Tecnologías utilizadas

| Parte | Tecnología | Para qué sirve |
| --- | --- | --- |
| Backend | Node.js + Express | Servidor web y API REST |
| Base de datos | SQLite (paquete `sqlite3`) | Guardar las tareas en el archivo `datos.db` |
| Frontend | HTML, CSS y JavaScript | Interfaz que ve el estudiante |
| Comunicación | HTTP + Fetch API (JSON) | El navegador pide y envía datos al servidor |

## Estructura del proyecto

```text
clase10-mi-primer-backend/
│
├── public/                 Frontend (lo que se envía al navegador)
│   ├── index.html          Página principal
│   ├── css/
│   │   └── estilos.css     Estilos de la interfaz
│   └── js/
│       └── app.js          Lógica del navegador: llama a la API con fetch
│
├── src/                    Backend
│   ├── db.js               Conexión a SQLite y creación de la tabla "tareas"
│   └── rutas/
│       └── tareas.js       Endpoints de la API y validación de datos
│
├── .gitignore              Archivos que no se suben a Git
├── package.json            Dependencias y scripts del proyecto
├── package-lock.json       Versiones exactas de las dependencias
├── pruebas.http            Solicitudes de ejemplo (extensión REST Client)
├── README.md               Este documento
└── server.js               Punto de entrada: inicia Express
```

**¿Cómo se relacionan los archivos?**

1. `server.js` crea el servidor, sirve la carpeta `public/` y conecta las rutas de `src/rutas/tareas.js` bajo `/api/tareas`.
2. `src/db.js` abre `datos.db` y crea la tabla `tareas` si no existe.
3. `src/rutas/tareas.js` usa `db.js` para leer y escribir tareas.
4. `public/index.html` carga `css/estilos.css` y `js/app.js`.
5. `public/js/app.js` llama a `/api/tareas` con `fetch` y dibuja las tareas en la página.

## Requisitos

- [Node.js](https://nodejs.org) versión **20.17 o superior** (incluye `npm`).

Para comprobar la versión instalada:

```bash
node -v
```

## Instalación de dependencias

Desde la carpeta del proyecto:

```bash
npm install
```

Este comando lee `package.json` y descarga Express y sqlite3 en `node_modules/`.

## Inicio del servidor

```bash
node server.js
```

También se puede usar:

```bash
npm start      # igual que node server.js
npm run dev    # reinicia el servidor al guardar cambios (modo desarrollo)
```

En la terminal debe aparecer:

```text
Planifica UTM disponible en http://localhost:3000
```

Para usar otro puerto se define la variable de entorno `PORT`:

```bash
PORT=4000 node server.js                # Linux / macOS
$env:PORT=4000; node server.js          # Windows PowerShell
```

## Dirección local de acceso

Abrir en el navegador: **http://localhost:3000**

La base de datos `datos.db` se crea automáticamente la primera vez que se
inicia el servidor. No se sube al repositorio (está en `.gitignore`).

## Datos de una tarea

| Campo | Tipo | Regla |
| --- | --- | --- |
| `titulo` | texto | Obligatorio (máximo 120 caracteres) |
| `materia` | texto | Obligatoria (máximo 120 caracteres) |
| `descripcion` | texto | Opcional, máximo 500 caracteres |
| `prioridad` | texto | `baja`, `media` o `alta` (por defecto `media`) |
| `estado` | texto | `pendiente`, `en progreso` o `completada` (por defecto `pendiente`) |
| `fecha_entrega` | texto | Opcional, formato `AAAA-MM-DD` y debe ser una fecha real |

## Endpoints de la API

| Método | Endpoint | Función | Respuesta correcta |
| --- | --- | --- | --- |
| POST | `/api/tareas` | Crear tarea | `201` con la tarea creada |
| GET | `/api/tareas` | Listar tareas | `200` con un arreglo |
| GET | `/api/tareas/:id` | Consultar tarea | `200` con la tarea |
| PUT | `/api/tareas/:id` | Actualizar tarea | `200` con la tarea actualizada |
| DELETE | `/api/tareas/:id` | Eliminar tarea | `200` con un mensaje |

**Filtros de `GET /api/tareas`** (se pueden combinar):

| Parámetro | Ejemplo | Qué hace |
| --- | --- | --- |
| `buscar` | `?buscar=informe` | Busca en título, materia y descripción (sin importar mayúsculas ni tildes) |
| `estado` | `?estado=en progreso` | Solo tareas con ese estado |
| `prioridad` | `?prioridad=alta` | Solo tareas con esa prioridad |

**Códigos de error:**

| Código | Cuándo ocurre | Ejemplo de respuesta |
| --- | --- | --- |
| `400` | Datos incompletos o no válidos | `{ "mensaje": "La materia es obligatoria" }` |
| `404` | La tarea no existe | `{ "mensaje": "Tarea no encontrada" }` |
| `500` | Error interno o de base de datos | `{ "mensaje": "Error al consultar las tareas" }` |

## Ejemplos de solicitudes

El archivo `pruebas.http` contiene todas las solicitudes listas para ejecutar
con la extensión **REST Client** de Visual Studio Code. También se pueden usar
con `curl`:

**Crear una tarea**

```bash
curl -X POST http://localhost:3000/api/tareas \
  -H "Content-Type: application/json" \
  -d '{"titulo":"Informe de laboratorio","materia":"Desarrollo Basado en Plataformas","descripcion":"Documentar la API REST","prioridad":"alta","estado":"pendiente","fecha_entrega":"2026-12-20"}'
```

Respuesta (`201 Created`):

```json
{
  "id": 1,
  "titulo": "Informe de laboratorio",
  "materia": "Desarrollo Basado en Plataformas",
  "descripcion": "Documentar la API REST",
  "prioridad": "alta",
  "estado": "pendiente",
  "fecha_entrega": "2026-12-20"
}
```

**Listar tareas**

```bash
curl http://localhost:3000/api/tareas
```

**Consultar una tarea por ID**

```bash
curl http://localhost:3000/api/tareas/1
```

**Actualizar una tarea**

```bash
curl -X PUT http://localhost:3000/api/tareas/1 \
  -H "Content-Type: application/json" \
  -d '{"titulo":"Informe final","materia":"Desarrollo Basado en Plataformas","prioridad":"media","estado":"en progreso","fecha_entrega":"2026-12-22"}'
```

**Buscar y filtrar**

```bash
curl "http://localhost:3000/api/tareas?buscar=informe"
curl "http://localhost:3000/api/tareas?estado=en%20progreso"
curl "http://localhost:3000/api/tareas?prioridad=alta&estado=pendiente"
```

**Eliminar una tarea**

```bash
curl -X DELETE http://localhost:3000/api/tareas/1
```

## Conceptos aplicados

- **API REST:** cada operación usa un método HTTP distinto (POST, GET, PUT, DELETE) sobre el recurso `/api/tareas`.
- **Consultas parametrizadas:** los valores se envían a SQLite con `?` y nunca se pegan dentro del texto SQL, lo que evita la inyección SQL.
- **Validación en el servidor:** aunque el formulario valide, el backend revisa los datos otra vez, porque cualquiera puede llamar a la API directamente.
- **Seguridad en el frontend:** el texto del usuario se inserta con `textContent` y no con `innerHTML`, para que no se ejecute como HTML (XSS).
