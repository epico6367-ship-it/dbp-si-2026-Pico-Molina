const API = '/api/productos';
const formulario = document.querySelector('#form-producto');
const campoId = document.querySelector('#producto-id');
const campoNombre = document.querySelector('#nombre');
const campoDescripcion = document.querySelector('#descripcion');
const campoPrecio = document.querySelector('#precio');
const campoStock = document.querySelector('#stock');
const campoStockMinimo = document.querySelector('#stock-minimo');
const estado = document.querySelector('#estado');
const lista = document.querySelector('#lista-productos');
const contador = document.querySelector('#contador');
const botonGuardar = document.querySelector('#guardar');
const botonCancelar = document.querySelector('#cancelar-edicion');

async function leerRespuesta(respuesta) {
  const datos = await respuesta.json();
  if (!respuesta.ok) {
    throw new Error(datos.mensaje || 'Ocurrió un error al procesar la solicitud');
  }
  return datos;
}

async function listarProductos() {
  const respuesta = await fetch(API);
  return leerRespuesta(respuesta);
}

async function guardarProducto(producto, id) {
  const respuesta = await fetch(id ? `${API}/${id}` : API, {
    method: id ? 'PUT' : 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(producto)
  });
  return leerRespuesta(respuesta);
}

async function eliminarProducto(id) {
  const respuesta = await fetch(`${API}/${id}`, { method: 'DELETE' });
  return leerRespuesta(respuesta);
}

function crearBoton(texto, accion, id, clase = '') {
  const boton = document.createElement('button');
  boton.type = 'button';
  boton.textContent = texto;
  boton.dataset.accion = accion;
  boton.dataset.id = id;
  if (clase) boton.className = clase;
  return boton;
}

async function pintarProductos() {
  const productos = await listarProductos();
  lista.replaceChildren();
  contador.textContent = `${productos.length} ${productos.length === 1 ? 'producto' : 'productos'}`;

  if (productos.length === 0) {
    const vacio = document.createElement('li');
    vacio.className = 'mensaje-vacio';
    vacio.textContent = 'Aún no hay productos. Agrega el primero usando el formulario.';
    lista.append(vacio);
    return;
  }

  productos.forEach((producto) => {
    const item = document.createElement('li');
    item.className = 'producto';

    const informacion = document.createElement('div');
    informacion.className = 'producto-info';

    const nombre = document.createElement('h3');
    nombre.className = 'producto-nombre';
    nombre.textContent = producto.nombre;

    informacion.append(nombre);

    if (producto.descripcion) {
      const descripcion = document.createElement('p');
      descripcion.className = 'producto-descripcion';
      descripcion.textContent = producto.descripcion;
      informacion.append(descripcion);
    }

    const precio = document.createElement('span');
    precio.className = 'producto-precio';
    precio.textContent = new Intl.NumberFormat('es-EC', {
      style: 'currency',
      currency: 'USD'
    }).format(producto.precio);
    informacion.append(precio);

    const stock = document.createElement('p');
    stock.className = 'producto-stock';
    stock.textContent = `Stock: ${producto.stock} unidades · Alerta en ${producto.stock_minimo}`;
    informacion.append(stock);

    if (producto.stock <= producto.stock_minimo) {
      const alerta = document.createElement('p');
      alerta.className = 'stock-bajo';
      alerta.setAttribute('role', 'status');
      alerta.textContent = `Alerta: quedan ${producto.stock} unidades (límite: ${producto.stock_minimo}).`;
      informacion.append(alerta);
    }

    const acciones = document.createElement('div');
    acciones.className = 'producto-acciones';
    acciones.append(
      crearBoton('Editar', 'editar', producto.id),
      crearBoton('Eliminar', 'eliminar', producto.id, 'boton-eliminar')
    );

    item.append(informacion, acciones);
    lista.append(item);
  });
}

function limpiarFormulario() {
  formulario.reset();
  campoId.value = '';
  botonGuardar.textContent = 'Guardar producto';
  botonCancelar.hidden = true;
}

formulario.addEventListener('submit', async (evento) => {
  evento.preventDefault();
  estado.textContent = '';

  const id = campoId.value;
  const producto = {
    nombre: campoNombre.value.trim(),
    descripcion: campoDescripcion.value.trim(),
    precio: Number(campoPrecio.value),
    stock: Number(campoStock.value),
    stock_minimo: Number(campoStockMinimo.value)
  };

  try {
    await guardarProducto(producto, id);
    estado.textContent = id ? 'Producto actualizado correctamente.' : 'Producto creado correctamente.';
    limpiarFormulario();
    await pintarProductos();
  } catch (error) {
    estado.textContent = error.message;
  }
});

botonCancelar.addEventListener('click', () => {
  limpiarFormulario();
  estado.textContent = 'Edición cancelada.';
  campoNombre.focus();
});

lista.addEventListener('click', async (evento) => {
  const objetivo = evento.target;
  if (!(objetivo instanceof Element)) return;
  const boton = objetivo.closest('button[data-accion]');
  if (!boton) return;

  const { id, accion } = boton.dataset;
  estado.textContent = '';

  try {
    if (accion === 'eliminar') {
      if (!window.confirm('¿Eliminar este producto?')) return;
      await eliminarProducto(id);
      estado.textContent = 'Producto eliminado correctamente.';
      if (campoId.value === id) limpiarFormulario();
      await pintarProductos();
      return;
    }

    const producto = await leerRespuesta(await fetch(`${API}/${id}`));
    campoId.value = producto.id;
    campoNombre.value = producto.nombre;
    campoDescripcion.value = producto.descripcion || '';
    campoPrecio.value = producto.precio;
    campoStock.value = producto.stock;
    campoStockMinimo.value = producto.stock_minimo;
    botonGuardar.textContent = 'Actualizar producto';
    botonCancelar.hidden = false;
    estado.textContent = `Editando: ${producto.nombre}`;
    campoNombre.focus();
  } catch (error) {
    estado.textContent = error.message;
  }
});

pintarProductos().catch((error) => {
  estado.textContent = error.message;
});
