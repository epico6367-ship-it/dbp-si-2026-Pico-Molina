const { validarProducto } = require('../src/validaciones');

describe('validarProducto', () => {
  test('acepta un producto válido', () => {
    expect(validarProducto({
      nombre: 'Cuaderno',
      descripcion: 'Universitario',
      precio: 3.5,
      stock: 12,
      stock_minimo: 6
    })).toEqual([]);
  });

  test('rechaza nombre corto y precio negativo', () => {
    const errores = validarProducto({ nombre: 'A', precio: -1 });
    expect(errores).toHaveLength(2);
  });

  test('rechaza valores de stock que no son enteros no negativos', () => {
    const errores = validarProducto({
      nombre: 'Cuaderno',
      precio: 1,
      stock: 1.5,
      stock_minimo: -1
    });
    expect(errores).toHaveLength(2);
  });
});
