// server.js — Punto de entrada de Planifica UTM.
// Aquí se crea el servidor Express, se sirven los archivos del frontend
// y se conectan las rutas de la API REST.

const express = require('express');
const path = require('path');
const rutasTareas = require('./src/rutas/tareas');
const { ready } = require('./src/db');

const app = express();

// El puerto se lee de una variable de entorno; si no existe, se usa 3000.
const PORT = process.env.PORT || 3000;

// Permite leer el cuerpo de las solicitudes en formato JSON (req.body).
app.use(express.json());

// Sirve el frontend (index.html, css y js) desde la carpeta "public".
app.use(express.static(path.join(__dirname, 'public')));

// Todas las rutas de tareas quedan bajo /api/tareas.
app.use('/api/tareas', rutasTareas);

// Cualquier otra ruta de la API que no exista responde 404 en JSON.
app.use('/api', (req, res) => {
  res.status(404).json({ mensaje: 'Ruta no encontrada' });
});

// Manejador de errores general. Express lo reconoce por tener 4 parámetros.
app.use((error, req, res, next) => {
  // Ocurre cuando el cliente envía un JSON mal escrito.
  if (error.type === 'entity.parse.failed') {
    return res.status(400).json({ mensaje: 'El cuerpo de la solicitud no es un JSON válido' });
  }
  console.error(error);
  res.status(500).json({ mensaje: 'Error interno del servidor' });
});

// El servidor solo empieza a escuchar cuando la base de datos está lista.
ready
  .then(() => {
    app.listen(PORT, () => {
      console.log(`Planifica UTM disponible en http://localhost:${PORT}`);
    });
  })
  .catch((error) => {
    console.error('No se pudo inicializar la base de datos:', error);
    process.exitCode = 1;
  });
