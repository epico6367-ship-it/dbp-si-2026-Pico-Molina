const sqlite3 = require('sqlite3').verbose();
const fs = require('fs');
const path = require('path');

const archivo = process.env.DB_RUTA || path.join(__dirname, '..', 'datos.db');
if (archivo !== ':memory:') {
  fs.mkdirSync(path.dirname(path.resolve(archivo)), { recursive: true });
}
const db = new sqlite3.Database(archivo);

const ready = new Promise((resolve, reject) => {
  db.run(`
    CREATE TABLE IF NOT EXISTS productos (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      nombre TEXT NOT NULL,
      descripcion TEXT NOT NULL DEFAULT '',
      precio REAL NOT NULL CHECK (precio >= 0),
      stock INTEGER NOT NULL DEFAULT 0 CHECK (stock >= 0),
      stock_minimo INTEGER NOT NULL DEFAULT 6 CHECK (stock_minimo >= 0),
      creado_en DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
    )
  `, (error) => {
    if (error) {
      reject(error);
      return;
    }

    db.all('PRAGMA table_info(productos)', (columnError, columnas) => {
      if (columnError) {
        reject(columnError);
        return;
      }

      const existentes = columnas.map((columna) => columna.name);
      const migraciones = [];

      if (!existentes.includes('stock')) {
        migraciones.push(
          'ALTER TABLE productos ADD COLUMN stock INTEGER NOT NULL DEFAULT 0 CHECK (stock >= 0)'
        );
      }

      if (!existentes.includes('stock_minimo')) {
        migraciones.push(
          'ALTER TABLE productos ADD COLUMN stock_minimo INTEGER NOT NULL DEFAULT 6 CHECK (stock_minimo >= 0)'
        );
      }

      const ejecutarMigracion = () => {
        const sql = migraciones.shift();
        if (!sql) {
          resolve();
          return;
        }

        db.run(sql, (migrationError) => {
          if (migrationError) {
            reject(migrationError);
            return;
          }
          ejecutarMigracion();
        });
      };

      ejecutarMigracion();
    });
  });
});

module.exports = { db, ready };
