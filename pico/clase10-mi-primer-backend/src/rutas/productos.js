const express = require('express');
const { db } = require('../db');

const router = express.Router();

function validarProducto(req, res, next) {
  const { nombre, descripcion = '', precio } = req.body;

  if (typeof nombre !== 'string' || nombre.trim() === '') {
    return res.status(400).json({ mensaje: 'El nombre es obligatorio' });
  }

  if (typeof descripcion !== 'string') {
    return res.status(400).json({ mensaje: 'La descripción debe ser texto' });
  }

  if (typeof precio !== 'number' || !Number.isFinite(precio) || precio < 0) {
    return res.status(400).json({ mensaje: 'El precio debe ser un número mayor o igual a 0' });
  }

  req.producto = {
    nombre: nombre.trim(),
    descripcion: descripcion.trim(),
    precio
  };
  next();
}

router.get('/', (req, res) => {
  db.all('SELECT * FROM productos ORDER BY id DESC', [], (error, filas) => {
    if (error) {
      return res.status(500).json({ mensaje: 'Error al consultar el catálogo' });
    }
    res.json(filas);
  });
});

router.get('/:id', (req, res) => {
  db.get('SELECT * FROM productos WHERE id = ?', [req.params.id], (error, fila) => {
    if (error) {
      return res.status(500).json({ mensaje: 'Error al consultar el producto' });
    }
    if (!fila) {
      return res.status(404).json({ mensaje: 'Producto no encontrado' });
    }
    res.json(fila);
  });
});

router.post('/', validarProducto, (req, res) => {
  const { nombre, descripcion, precio } = req.producto;
  const sql = `
    INSERT INTO productos (nombre, descripcion, precio)
    VALUES (?, ?, ?)
  `;

  db.run(sql, [nombre, descripcion, precio], function (error) {
    if (error) {
      return res.status(500).json({ mensaje: 'Error al guardar el producto' });
    }
    res.status(201).json({
      id: this.lastID,
      nombre,
      descripcion,
      precio
    });
  });
});

router.put('/:id', validarProducto, (req, res) => {
  const { nombre, descripcion, precio } = req.producto;
  const sql = `
    UPDATE productos
    SET nombre = ?, descripcion = ?, precio = ?
    WHERE id = ?
  `;

  db.run(sql, [nombre, descripcion, precio, req.params.id], function (error) {
    if (error) {
      return res.status(500).json({ mensaje: 'Error al actualizar el producto' });
    }
    if (this.changes === 0) {
      return res.status(404).json({ mensaje: 'Producto no encontrado' });
    }
    res.json({ mensaje: 'Producto actualizado' });
  });
});

router.delete('/:id', (req, res) => {
  db.run('DELETE FROM productos WHERE id = ?', [req.params.id], function (error) {
    if (error) {
      return res.status(500).json({ mensaje: 'Error al eliminar el producto' });
    }
    if (this.changes === 0) {
      return res.status(404).json({ mensaje: 'Producto no encontrado' });
    }
    res.json({ mensaje: 'Producto eliminado' });
  });
});

module.exports = router;
