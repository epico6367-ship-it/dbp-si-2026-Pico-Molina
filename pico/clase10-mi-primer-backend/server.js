const bcrypt = require('bcryptjs');
const app = require('./app');
const { db, listo } = require('./src/db');

const PORT = process.env.PORT || 3000;

async function iniciarServidor() {
  if (process.env.NODE_ENV === 'production' && !process.env.JWT_SECRET) {
    throw new Error('JWT_SECRET es obligatorio en producción');
  }

  await listo;

  const { ADMIN_CORREO, ADMIN_PASSWORD } = process.env;
  if (ADMIN_CORREO && ADMIN_PASSWORD) {
    const correo = ADMIN_CORREO.trim().toLowerCase();
    const hash = await bcrypt.hash(ADMIN_PASSWORD, 10);
    await new Promise((resolve, reject) => {
      db.run(
        `INSERT OR IGNORE INTO usuarios (nombre, correo, password, rol)
         VALUES ('Administrador', ?, ?, 'admin')`,
        [correo, hash],
        (error) => (error ? reject(error) : resolve())
      );
    });
  }

  return app.listen(PORT, () => {
    console.log(`Servidor en http://localhost:${PORT}`);
  });
}

if (require.main === module) {
  iniciarServidor().catch((error) => {
    console.error('No se pudo iniciar el servidor:', error);
    process.exitCode = 1;
  });
}

module.exports = { iniciarServidor };
