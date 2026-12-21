const jwt = require('jsonwebtoken');

const JWT_SECRET = process.env.JWT_SECRET
  || (process.env.NODE_ENV === 'production' ? null : 'local-development-secret-change-me');

function autenticar(req, res, next) {
  const autorizacion = req.get('Authorization') || '';
  const coincidencia = autorizacion.match(/^Bearer\s+(.+)$/i);

  if (!coincidencia) {
    return res.status(401).json({ mensaje: 'Se requiere un token de acceso' });
  }

  if (!JWT_SECRET) {
    return res.status(500).json({ mensaje: 'La autenticación no está configurada' });
  }

  try {
    req.usuario = jwt.verify(coincidencia[1], JWT_SECRET);
    next();
  } catch (error) {
    if (error instanceof jwt.JsonWebTokenError || error instanceof jwt.TokenExpiredError) {
      return res.status(401).json({ mensaje: 'Token inválido o expirado' });
    }
    next(error);
  }
}

function requiereRol(rol) {
  return (req, res, next) => {
    if (req.usuario.rol !== rol) {
      return res.status(403).json({ mensaje: 'No tienes permisos para realizar esta acción' });
    }
    next();
  };
}

module.exports = { autenticar, requiereRol, JWT_SECRET };
