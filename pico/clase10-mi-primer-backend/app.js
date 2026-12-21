const compression = require('compression');
const express = require('express');
const path = require('path');
const rutasAuth = require('./src/rutas/auth');
const rutasProductos = require('./src/rutas/productos');

const app = express();

app.use(compression());
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public'), {
  maxAge: '1d',
  setHeaders(res, filePath) {
    const archivo = path.basename(filePath);
    if (archivo === 'index.html' || archivo === 'app.js') {
      res.setHeader('Cache-Control', 'no-cache');
    }
  }
}));
app.use('/api/auth', rutasAuth);
app.use('/api/productos', rutasProductos);
app.use('/api', (req, res) => {
  res.status(404).json({ mensaje: 'Recurso no encontrado' });
});
app.use((req, res) => {
  res.status(404).json({ mensaje: 'Recurso no encontrado' });
});
app.use((error, req, res, next) => {
  if (res.headersSent) {
    next(error);
    return;
  }
  if (error instanceof SyntaxError && error.status === 400 && 'body' in error) {
    return res.status(400).json({ mensaje: 'El JSON enviado no es válido' });
  }
  console.error('Error al procesar la solicitud:', error);
  res.status(500).json({ mensaje: 'Error interno del servidor' });
});

module.exports = app;
