const express = require('express');
const { db } = require('../db');
const { autenticar, requiereRol } = require('../auth');
const { validarProducto } = require('../validaciones');

const router = express.Router();

function validar(req, res, next) {
  const cuerpo = req.body || {};
  const errores = validarProducto(cuerpo);
  if (errores.length > 0) {
    return res.status(400).json({ mensaje: errores.join('. ') });
  }

  req.producto = {
    nombre: cuerpo.nombre.trim(),
    descripcion: (cuerpo.descripcion || '').trim(),
    precio: cuerpo.precio,
    stock: cuerpo.stock === undefined ? 0 : cuerpo.stock,
    stock_minimo: cuerpo.stock_minimo === undefined ? 6 : cuerpo.stock_minimo
  };
  next();
}

router.get('/', autenticar, (req, res, next) => {
  const pagina = Math.max(Number.parseInt(req.query.pagina, 10) || 1, 1);
  const limite = Math.min(Math.max(Number.parseInt(req.query.limite, 10) || 50, 1), 100);
  const buscar = `%${typeof req.query.buscar === 'string' ? req.query.buscar.trim() : ''}%`;
  const desde = (pagina - 1) * limite;
  const sql = `
    SELECT * FROM productos
    WHERE nombre LIKE ?
    ORDER BY id DESC
    LIMIT ? OFFSET ?
  `;

  db.all(sql, [buscar, limite, desde], (error, filas) => {
    if (error) {
      next(error);
      return;
    }
    res.json(filas);
  });
});

router.get('/:id', autenticar, (req, res, next) => {
  db.get('SELECT * FROM productos WHERE id = ?', [req.params.id], (error, fila) => {
    if (error) {
      next(error);
      return;
    }
    if (!fila) {
      return res.status(404).json({ mensaje: 'Producto no encontrado' });
    }
    res.json(fila);
  });
});

router.post('/', autenticar, requiereRol('admin'), validar, (req, res, next) => {
  const { nombre, descripcion, precio, stock, stock_minimo } = req.producto;
  const sql = `
    INSERT INTO productos (nombre, descripcion, precio, stock, stock_minimo)
    VALUES (?, ?, ?, ?, ?)
  `;

  db.run(sql, [nombre, descripcion, precio, stock, stock_minimo], function (error) {
    if (error) {
      next(error);
      return;
    }
    res.status(201).json({
      id: this.lastID,
      nombre,
      descripcion,
      precio,
      stock,
      stock_minimo
    });
  });
});

router.put('/:id', autenticar, requiereRol('admin'), validar, (req, res, next) => {
  const { nombre, descripcion, precio, stock, stock_minimo } = req.producto;
  const sql = `
    UPDATE productos
    SET nombre = ?, descripcion = ?, precio = ?, stock = ?, stock_minimo = ?
    WHERE id = ?
  `;

  db.run(sql, [nombre, descripcion, precio, stock, stock_minimo, req.params.id], function (error) {
    if (error) {
      next(error);
      return;
    }
    if (this.changes === 0) {
      return res.status(404).json({ mensaje: 'Producto no encontrado' });
    }
    res.json({ mensaje: 'Producto actualizado' });
  });
});

router.delete('/:id', autenticar, requiereRol('admin'), (req, res, next) => {
  db.run('DELETE FROM productos WHERE id = ?', [req.params.id], function (error) {
    if (error) {
      next(error);
      return;
    }
    if (this.changes === 0) {
      return res.status(404).json({ mensaje: 'Producto no encontrado' });
    }
    res.json({ mensaje: 'Producto eliminado' });
  });
});

module.exports = router;
