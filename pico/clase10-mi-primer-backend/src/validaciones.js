function validarProducto({ nombre, precio, descripcion = '', stock, stock_minimo }) {
  const errores = [];

  if (typeof nombre !== 'string' || nombre.trim().length < 3 || nombre.trim().length > 120) {
    errores.push('Nombre: entre 3 y 120 caracteres');
  }
  if (typeof descripcion !== 'string' || descripcion.length > 500) {
    errores.push('Descripción: máximo 500 caracteres');
  }
  if (typeof precio !== 'number' || !Number.isFinite(precio) || precio < 0) {
    errores.push('Precio: número mayor o igual a 0');
  }
  if (stock !== undefined && (!Number.isInteger(stock) || stock < 0)) {
    errores.push('Stock: entero mayor o igual a 0');
  }
  if (stock_minimo !== undefined && (!Number.isInteger(stock_minimo) || stock_minimo < 0)) {
    errores.push('Stock mínimo: entero mayor o igual a 0');
  }

  return errores;
}

module.exports = { validarProducto };
