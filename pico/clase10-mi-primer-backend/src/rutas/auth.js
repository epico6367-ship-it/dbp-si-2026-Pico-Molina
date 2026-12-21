const bcrypt = require('bcryptjs');
const express = require('express');
const jwt = require('jsonwebtoken');
const { db } = require('../db');
const { JWT_SECRET } = require('../auth');

const router = express.Router();

router.post('/registro', (req, res, next) => {
  const cuerpo = req.body || {};
  const nombre = typeof cuerpo.nombre === 'string' ? cuerpo.nombre.trim() : '';
  const correo = typeof cuerpo.correo === 'string'
    ? cuerpo.correo.trim().toLowerCase()
    : '';
  const password = cuerpo.password;

  if (nombre.length < 2 || nombre.length > 100) {
    return res.status(400).json({ mensaje: 'El nombre debe tener entre 2 y 100 caracteres' });
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correo)) {
    return res.status(400).json({ mensaje: 'Ingresa un correo válido' });
  }
  if (typeof password !== 'string' || password.length < 8 || password.length > 72) {
    return res.status(400).json({ mensaje: 'La contraseña debe tener entre 8 y 72 caracteres' });
  }

  bcrypt.hash(password, 10, (hashError, hash) => {
    if (hashError) {
      next(hashError);
      return;
    }

    db.run(
      'INSERT INTO usuarios (nombre, correo, password, rol) VALUES (?, ?, ?, ?)',
      [nombre, correo, hash, 'usuario'],
      function (error) {
        if (error) {
          if (error.code === 'SQLITE_CONSTRAINT') {
            return res.status(409).json({ mensaje: 'Ya existe una cuenta con ese correo' });
          }
          next(error);
          return;
        }
        res.status(201).json({
          id: this.lastID,
          nombre,
          correo,
          rol: 'usuario'
        });
      }
    );
  });
});

router.post('/login', (req, res, next) => {
  const cuerpo = req.body || {};
  const correo = typeof cuerpo.correo === 'string'
    ? cuerpo.correo.trim().toLowerCase()
    : '';
  const password = cuerpo.password;

  db.get('SELECT id, nombre, correo, password, rol FROM usuarios WHERE correo = ?', [correo], (error, usuario) => {
    if (error) {
      next(error);
      return;
    }
    if (!usuario || typeof password !== 'string') {
      return res.status(401).json({ mensaje: 'Correo o contraseña incorrectos' });
    }
    if (!JWT_SECRET) {
      return res.status(500).json({ mensaje: 'La autenticación no está configurada' });
    }

    bcrypt.compare(password, usuario.password, (compareError, coincide) => {
      if (compareError) {
        next(compareError);
        return;
      }
      if (!coincide) {
        return res.status(401).json({ mensaje: 'Correo o contraseña incorrectos' });
      }

      const token = jwt.sign(
        { sub: usuario.id, correo: usuario.correo, rol: usuario.rol },
        JWT_SECRET,
        { expiresIn: '1h' }
      );
      res.json({
        token,
        usuario: {
          id: usuario.id,
          nombre: usuario.nombre,
          correo: usuario.correo,
          rol: usuario.rol
        }
      });
    });
  });
});

module.exports = router;
