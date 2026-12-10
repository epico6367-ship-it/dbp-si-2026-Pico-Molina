const express = require('express');
const path = require('path');
const rutasProductos = require('./src/rutas/productos');
const { ready } = require('./src/db');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));
app.use('/api/productos', rutasProductos);

ready.then(() => {
  app.listen(PORT, () => {
    console.log(`Servidor en http://localhost:${PORT}`);
  });
}).catch((error) => {
  console.error('No se pudo inicializar la base de datos:', error);
  process.exitCode = 1;
});
