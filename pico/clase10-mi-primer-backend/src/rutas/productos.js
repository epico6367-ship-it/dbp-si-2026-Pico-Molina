const express = require('express');
const { db } = require('../db');

const router = express.Router();

function validarProducto(req, res, next) {
  const { nombre, descripcion = '', precio } = req.body;
  const stock = req.body.stock === undefined ? null : req.body.stock;
  const stockMinimo = req.body.stock_minimo === undefined ? null : req.body.stock_minimo;

  if (typeof nombre !== 'string' || nombre.trim() === '') {
    return res.status(400).json({ mensaje: 'El nombre es obligatorio' });
  }

  if (typeof descripcion !== 'string') {
    return res.status(400).json({ mensaje: 'La descripción debe ser texto' });
  }

  if (typeof precio !== 'number' || !Number.isFinite(precio) || precio < 0) {
    return res.status(400).json({ mensaje: 'El precio debe ser un número mayor o igual a 0' });
  }

  if (stock !== null && (!Number.isInteger(stock) || stock < 0)) {
    return res.status(400).json({ mensaje: 'El stock debe ser un número entero mayor o igual a 0' });
  }

  if (stockMinimo !== null && (!Number.isInteger(stockMinimo) || stockMinimo < 0)) {
    return res.status(400).json({ mensaje: 'El stock mínimo debe ser un número entero mayor o igual a 0' });
  }

  req.producto = {
    nombre: nombre.trim(),
    descripcion: descripcion.trim(),
    precio,
    stock,
    stock_minimo: stockMinimo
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
  const { nombre, descripcion, precio, stock, stock_minimo } = req.producto;
  const sql = `
    INSERT INTO productos (nombre, descripcion, precio, stock, stock_minimo)
    VALUES (?, ?, ?, ?, ?)
  `;

  const valores = [
    nombre,
    descripcion,
    precio,
    stock === null ? 0 : stock,
    stock_minimo === null ? 6 : stock_minimo
  ];

  db.run(sql, valores, function (error) {
    if (error) {
      return res.status(500).json({ mensaje: 'Error al guardar el producto' });
    }
    res.status(201).json({
      id: this.lastID,
      nombre,
      descripcion,
      precio,
      stock: valores[3],
      stock_minimo: valores[4]
    });
  });
});

router.put('/:id', validarProducto, (req, res) => {
  const { nombre, descripcion, precio, stock, stock_minimo } = req.producto;
  const sql = `
    UPDATE productos
    SET nombre = ?, descripcion = ?, precio = ?,
        stock = COALESCE(?, stock), stock_minimo = COALESCE(?, stock_minimo)
    WHERE id = ?
  `;

  db.run(sql, [nombre, descripcion, precio, stock, stock_minimo, req.params.id], function (error) {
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
