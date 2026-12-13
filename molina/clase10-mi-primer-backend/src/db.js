// src/db.js — Conexión a SQLite y creación de la tabla de tareas.

const sqlite3 = require('sqlite3').verbose();
const path = require('path');

// El archivo datos.db se guarda en la raíz del proyecto.
// Si no existe, SQLite lo crea automáticamente.
const archivo = path.join(__dirname, '..', 'datos.db');
const db = new sqlite3.Database(archivo);

// "ready" es una promesa que se cumple cuando la tabla ya existe.
// server.js la espera antes de iniciar el servidor.
const ready = new Promise((resolve, reject) => {
  db.run(
    `
    CREATE TABLE IF NOT EXISTS tareas (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      titulo TEXT NOT NULL,
      materia TEXT NOT NULL,
      descripcion TEXT NOT NULL DEFAULT '',
      prioridad TEXT NOT NULL DEFAULT 'media'
        CHECK (prioridad IN ('baja', 'media', 'alta')),
      estado TEXT NOT NULL DEFAULT 'pendiente'
        CHECK (estado IN ('pendiente', 'en progreso', 'completada')),
      fecha_entrega TEXT,
      creado_en DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
    )
    `,
    (error) => {
      if (error) {
        reject(error);
        return;
      }
      resolve();
    }
  );
});

module.exports = { db, ready };
