const fs = require('fs');
const path = require('path');
const sqlite3 = require('sqlite3').verbose();

const archivo = process.env.NODE_ENV === 'test'
  ? ':memory:'
  : process.env.DB_RUTA || path.join(__dirname, '..', 'datos.db');

if (archivo !== ':memory:') {
  fs.mkdirSync(path.dirname(path.resolve(archivo)), { recursive: true });
}

const db = new sqlite3.Database(archivo);

const listo = new Promise((resolve, reject) => {
  db.serialize(() => {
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

        if (!existentes.includes('descripcion')) {
          migraciones.push(
            "ALTER TABLE productos ADD COLUMN descripcion TEXT NOT NULL DEFAULT ''"
          );
        }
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
        if (!existentes.includes('creado_en')) {
          migraciones.push('ALTER TABLE productos ADD COLUMN creado_en DATETIME');
        }

        const ejecutarMigraciones = () => {
          const sql = migraciones.shift();
          if (!sql) {
            crearTablasRestantes();
            return;
          }

          db.run(sql, (migrationError) => {
            if (migrationError) {
              reject(migrationError);
              return;
            }
            ejecutarMigraciones();
          });
        };

        const crearTablasRestantes = () => {
          db.run(`
            CREATE TABLE IF NOT EXISTS usuarios (
              id INTEGER PRIMARY KEY AUTOINCREMENT,
              nombre TEXT NOT NULL,
              correo TEXT NOT NULL UNIQUE,
              password TEXT NOT NULL,
              rol TEXT NOT NULL DEFAULT 'usuario' CHECK (rol IN ('usuario', 'admin')),
              creado_en DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
            )
          `, (userError) => {
            if (userError) {
              reject(userError);
              return;
            }

            db.run(
              'CREATE INDEX IF NOT EXISTS idx_productos_nombre ON productos(nombre)',
              (indexError) => {
                if (indexError) {
                  reject(indexError);
                  return;
                }

                db.run('SELECT 1', (readyError) => (
                  readyError ? reject(readyError) : resolve()
                ));
              }
            );
          });
        };

        ejecutarMigraciones();
      });
    });
  });
});

db.listo = listo;
db.ready = listo;

module.exports = { db, listo, ready: listo };
