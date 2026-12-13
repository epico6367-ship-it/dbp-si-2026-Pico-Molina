// src/rutas/tareas.js — Endpoints de la API REST de tareas (CRUD).
// Todas las consultas SQL usan parámetros (?) para evitar inyección SQL.

const express = require('express');
const { db } = require('../db');

const router = express.Router();

const PRIORIDADES = ['baja', 'media', 'alta'];
const ESTADOS = ['pendiente', 'en progreso', 'completada'];

// Comprueba que la fecha tenga el formato AAAA-MM-DD y que exista en el calendario.
function esFechaValida(texto) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(texto)) return false;
  const fecha = new Date(`${texto}T00:00:00Z`);
  if (Number.isNaN(fecha.getTime())) return false;
  // Evita fechas imposibles como 2026-02-31 (JavaScript las "corrige" solo).
  return fecha.toISOString().slice(0, 10) === texto;
}

// Pasa un texto a minúsculas y le quita las tildes, para que la búsqueda
// encuentre "Cálculo" aunque el usuario escriba "calculo".
function normalizar(texto) {
  return texto
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
}

// Middleware: valida el :id de la URL (debe ser un entero positivo).
function validarId(req, res, next) {
  if (!/^[1-9]\d*$/.test(req.params.id)) {
    return res.status(400).json({ mensaje: 'El id debe ser un número entero positivo' });
  }
  next();
}

// Middleware: valida los datos de la tarea antes de crear o actualizar.
function validarTarea(req, res, next) {
  const cuerpo = req.body || {};
  const {
    titulo,
    materia,
    descripcion = '',
    prioridad = 'media',
    estado = 'pendiente',
    fecha_entrega = null
  } = cuerpo;

  if (typeof titulo !== 'string' || titulo.trim() === '') {
    return res.status(400).json({ mensaje: 'El título es obligatorio' });
  }
  if (titulo.trim().length > 120) {
    return res.status(400).json({ mensaje: 'El título no puede superar los 120 caracteres' });
  }
  if (typeof materia !== 'string' || materia.trim() === '') {
    return res.status(400).json({ mensaje: 'La materia es obligatoria' });
  }
  if (materia.trim().length > 120) {
    return res.status(400).json({ mensaje: 'La materia no puede superar los 120 caracteres' });
  }
  if (typeof descripcion !== 'string') {
    return res.status(400).json({ mensaje: 'La descripción debe ser texto' });
  }
  if (descripcion.trim().length > 500) {
    return res.status(400).json({ mensaje: 'La descripción no puede superar los 500 caracteres' });
  }
  if (!PRIORIDADES.includes(prioridad)) {
    return res.status(400).json({ mensaje: 'La prioridad debe ser: baja, media o alta' });
  }
  if (!ESTADOS.includes(estado)) {
    return res.status(400).json({ mensaje: 'El estado debe ser: pendiente, en progreso o completada' });
  }

  // La fecha de entrega es opcional; si se envía, debe ser válida.
  const sinFecha = fecha_entrega === null || fecha_entrega === '';
  if (!sinFecha && (typeof fecha_entrega !== 'string' || !esFechaValida(fecha_entrega))) {
    return res.status(400).json({ mensaje: 'La fecha de entrega debe tener el formato AAAA-MM-DD y ser una fecha real' });
  }

  // Guardamos los datos ya limpios para usarlos en la ruta.
  req.tarea = {
    titulo: titulo.trim(),
    materia: materia.trim(),
    descripcion: descripcion.trim(),
    prioridad,
    estado,
    fecha_entrega: sinFecha ? null : fecha_entrega
  };
  next();
}

// GET /api/tareas — Lista las tareas.
// Filtros opcionales: ?buscar=texto  ?estado=pendiente  ?prioridad=alta
router.get('/', (req, res) => {
  const { buscar, estado, prioridad } = req.query;
  const condiciones = [];
  const parametros = [];

  if (estado) {
    if (!ESTADOS.includes(estado)) {
      return res.status(400).json({ mensaje: 'Filtro de estado no válido' });
    }
    condiciones.push('estado = ?');
    parametros.push(estado);
  }

  if (prioridad) {
    if (!PRIORIDADES.includes(prioridad)) {
      return res.status(400).json({ mensaje: 'Filtro de prioridad no válido' });
    }
    condiciones.push('prioridad = ?');
    parametros.push(prioridad);
  }

  const where = condiciones.length > 0 ? `WHERE ${condiciones.join(' AND ')}` : '';
  const sql = `SELECT * FROM tareas ${where} ORDER BY id DESC`;

  db.all(sql, parametros, (error, filas) => {
    if (error) {
      return res.status(500).json({ mensaje: 'Error al consultar las tareas' });
    }

    // Búsqueda por texto: se hace en JavaScript porque el LIKE de SQLite
    // distingue mayúsculas en letras con tilde ("ética" no encontraría "Ética").
    if (typeof buscar === 'string' && buscar.trim() !== '') {
      const texto = normalizar(buscar.trim());
      filas = filas.filter((tarea) =>
        normalizar(`${tarea.titulo} ${tarea.materia} ${tarea.descripcion}`).includes(texto)
      );
    }

    res.json(filas);
  });
});

// GET /api/tareas/:id — Consulta una tarea.
router.get('/:id', validarId, (req, res) => {
  db.get('SELECT * FROM tareas WHERE id = ?', [req.params.id], (error, fila) => {
    if (error) {
      return res.status(500).json({ mensaje: 'Error al consultar la tarea' });
    }
    if (!fila) {
      return res.status(404).json({ mensaje: 'Tarea no encontrada' });
    }
    res.json(fila);
  });
});

// POST /api/tareas — Crea una tarea.
router.post('/', validarTarea, (req, res) => {
  const { titulo, materia, descripcion, prioridad, estado, fecha_entrega } = req.tarea;
  const sql = `
    INSERT INTO tareas (titulo, materia, descripcion, prioridad, estado, fecha_entrega)
    VALUES (?, ?, ?, ?, ?, ?)
  `;

  // Se usa "function" (no flecha) para poder leer this.lastID.
  db.run(sql, [titulo, materia, descripcion, prioridad, estado, fecha_entrega], function (error) {
    if (error) {
      return res.status(500).json({ mensaje: 'Error al guardar la tarea' });
    }
    res.status(201).json({ id: this.lastID, ...req.tarea });
  });
});

// PUT /api/tareas/:id — Actualiza una tarea completa.
router.put('/:id', validarId, validarTarea, (req, res) => {
  const { titulo, materia, descripcion, prioridad, estado, fecha_entrega } = req.tarea;
  const sql = `
    UPDATE tareas
    SET titulo = ?, materia = ?, descripcion = ?, prioridad = ?, estado = ?, fecha_entrega = ?
    WHERE id = ?
  `;

  db.run(sql, [titulo, materia, descripcion, prioridad, estado, fecha_entrega, req.params.id], function (error) {
    if (error) {
      return res.status(500).json({ mensaje: 'Error al actualizar la tarea' });
    }
    if (this.changes === 0) {
      return res.status(404).json({ mensaje: 'Tarea no encontrada' });
    }
    res.json({ mensaje: 'Tarea actualizada', tarea: { id: Number(req.params.id), ...req.tarea } });
  });
});

// DELETE /api/tareas/:id — Elimina una tarea.
router.delete('/:id', validarId, (req, res) => {
  db.run('DELETE FROM tareas WHERE id = ?', [req.params.id], function (error) {
    if (error) {
      return res.status(500).json({ mensaje: 'Error al eliminar la tarea' });
    }
    if (this.changes === 0) {
      return res.status(404).json({ mensaje: 'Tarea no encontrada' });
    }
    res.json({ mensaje: 'Tarea eliminada' });
  });
});

module.exports = router;
