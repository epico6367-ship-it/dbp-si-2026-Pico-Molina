const sqlite3 = require('sqlite3').verbose();
const path = require('path');

const archivo = path.join(__dirname, '..', 'datos.db');
const db = new sqlite3.Database(archivo);

const ready = new Promise((resolve, reject) => {
  db.run(`
    CREATE TABLE IF NOT EXISTS productos (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      nombre TEXT NOT NULL,
      descripcion TEXT NOT NULL DEFAULT '',
      precio REAL NOT NULL CHECK (precio >= 0),
      creado_en DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
    )
  `, (error) => {
    if (error) {
      reject(error);
      return;
    }
    resolve();
  });
});

module.exports = { db, ready };
