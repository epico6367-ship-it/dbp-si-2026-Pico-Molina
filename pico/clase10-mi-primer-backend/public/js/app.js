const API = '/api/productos';
const AUTH = '/api/auth';
const LIMITE = 10;
const formulario = document.querySelector('#form-producto');
const campoId = document.querySelector('#producto-id');
const campoNombre = document.querySelector('#nombre');
const campoDescripcion = document.querySelector('#descripcion');
const campoPrecio = document.querySelector('#precio');
const campoStock = document.querySelector('#stock');
const campoStockMinimo = document.querySelector('#stock-minimo');
const estado = document.querySelector('#estado');
const estadoSesion = document.querySelector('#sesion-estado');
const lista = document.querySelector('#lista-productos');
const contador = document.querySelector('#contador');
const botonGuardar = document.querySelector('#guardar');
const botonCancelar = document.querySelector('#cancelar-edicion');
const formularioLogin = document.querySelector('#form-login');
const formularioRegistro = document.querySelector('#form-registro');
const botonAlternarRegistro = document.querySelector('#alternar-registro');
const formularioBusqueda = document.querySelector('#form-busqueda');
const campoBusqueda = document.querySelector('#buscar');
const formulariosCuenta = document.querySelector('#formularios-cuenta');
const panelProducto = document.querySelector('#panel-producto');
const catalogo = document.querySelector('#catalogo');
const botonCerrarSesion = document.querySelector('#cerrar-sesion');
const botonAnterior = document.querySelector('#pagina-anterior');
const botonSiguiente = document.querySelector('#pagina-siguiente');
const paginaActual = document.querySelector('#pagina-actual');

let pagina = 1;
let totalEnPagina = 0;
let sesion = {
  token: sessionStorage.getItem('token'),
  usuario: sessionStorage.getItem('usuario'),
  rol: sessionStorage.getItem('rol')
};

async function leerRespuesta(respuesta) {
  const datos = await respuesta.json();
  if (!respuesta.ok) {
    const error = new Error(datos.mensaje || 'Ocurrió un error al procesar la solicitud');
    error.status = respuesta.status;
    throw error;
  }
  return datos;
}

function encabezadosAutorizacion() {
  return sesion.token ? { Authorization: `Bearer ${sesion.token}` } : {};
}

function urlCatalogo() {
  const parametros = new URLSearchParams({
    pagina: String(pagina),
    limite: String(LIMITE),
    buscar: campoBusqueda.value.trim()
  });
  return `${API}?${parametros}`;
}

async function listarProductos() {
  return leerRespuesta(await fetch(urlCatalogo(), {
    headers: encabezadosAutorizacion()
  }));
}

async function guardarProducto(producto, id) {
  const respuesta = await fetch(id ? `${API}/${id}` : API, {
    method: id ? 'PUT' : 'POST',
    headers: { 'Content-Type': 'application/json', ...encabezadosAutorizacion() },
    body: JSON.stringify(producto)
  });
  return leerRespuesta(respuesta);
}

async function eliminarProducto(id) {
  const respuesta = await fetch(`${API}/${id}`, {
    method: 'DELETE',
    headers: encabezadosAutorizacion()
  });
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

function actualizarInterfazSesion() {
  const autenticado = Boolean(sesion.token && sesion.usuario);
  formulariosCuenta.hidden = autenticado;
  botonCerrarSesion.hidden = !autenticado;
  catalogo.hidden = !autenticado;
  panelProducto.hidden = sesion.rol !== 'admin';
  estadoSesion.textContent = autenticado
    ? `Sesión iniciada como ${sesion.usuario} (${sesion.rol}).`
    : 'Inicia sesión o crea una cuenta para consultar el catálogo.';
}

function cerrarSesionLocal(mensaje) {
  sessionStorage.removeItem('token');
  sessionStorage.removeItem('usuario');
  sessionStorage.removeItem('rol');
  sesion = { token: null, usuario: null, rol: null };
  actualizarInterfazSesion();
  estadoSesion.textContent = mensaje;
}

function mostrarError(error, destino = estado) {
  if (error.status === 401 && sesion.token) {
    cerrarSesionLocal('La sesión expiró o dejó de ser válida. Inicia sesión nuevamente.');
    estado.textContent = '';
    return;
  }
  destino.textContent = error.message;
}

function mostrarRegistro(mostrar) {
  formularioRegistro.hidden = !mostrar;
  botonAlternarRegistro.setAttribute('aria-expanded', String(mostrar));
  botonAlternarRegistro.textContent = mostrar
    ? '¿Ya tienes cuenta? Iniciar sesión'
    : '¿No tienes cuenta? Crear cuenta de usuario';
}

function ocultarContrasenas(formularioCuenta) {
  formularioCuenta.querySelectorAll('[data-toggle-password]').forEach((boton) => {
    const campo = document.getElementById(boton.dataset.togglePassword);
    campo.type = 'password';
    boton.setAttribute('aria-label', 'Mostrar contraseña');
    boton.setAttribute('aria-pressed', 'false');
    boton.querySelector('.icono-ojo').hidden = false;
    boton.querySelector('.icono-ojo-tachado').hidden = true;
  });
}

async function pintarProductos() {
  const productos = await listarProductos();
  lista.replaceChildren();
  contador.textContent = `${productos.length} ${productos.length === 1 ? 'producto' : 'productos'}`;
  paginaActual.textContent = `Página ${pagina}`;
  totalEnPagina = productos.length;
  botonAnterior.disabled = pagina === 1;
  botonSiguiente.disabled = productos.length < LIMITE;

  if (productos.length === 0) {
    const vacio = document.createElement('li');
    vacio.className = 'mensaje-vacio';
    vacio.textContent = pagina === 1
      ? 'No hay productos que coincidan con la búsqueda.'
      : 'No hay más productos en esta página.';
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

    item.append(informacion);
    if (sesion.rol === 'admin') {
      const acciones = document.createElement('div');
      acciones.className = 'producto-acciones';
      acciones.append(
        crearBoton('Editar', 'editar', producto.id),
        crearBoton('Eliminar', 'eliminar', producto.id, 'boton-eliminar')
      );
      item.append(acciones);
    }
    lista.append(item);
  });
}

botonAlternarRegistro.addEventListener('click', () => {
  const mostrar = formularioRegistro.hidden;
  mostrarRegistro(mostrar);
  if (mostrar) document.querySelector('#registro-nombre').focus();
});

document.querySelectorAll('[data-toggle-password]').forEach((boton) => {
  boton.addEventListener('click', () => {
    const campo = document.getElementById(boton.dataset.togglePassword);
    const mostrar = campo.type === 'password';
    campo.type = mostrar ? 'text' : 'password';
    boton.setAttribute('aria-label', mostrar ? 'Ocultar contraseña' : 'Mostrar contraseña');
    boton.setAttribute('aria-pressed', String(mostrar));
    boton.querySelector('.icono-ojo').hidden = mostrar;
    boton.querySelector('.icono-ojo-tachado').hidden = !mostrar;
  });
});

function limpiarFormulario() {
  formulario.reset();
  campoId.value = '';
  botonGuardar.textContent = 'Guardar producto';
  botonCancelar.hidden = true;
}

function guardarSesion(datos) {
  sesion = {
    token: datos.token,
    usuario: datos.usuario.nombre,
    rol: datos.usuario.rol
  };
  sessionStorage.setItem('token', sesion.token);
  sessionStorage.setItem('usuario', sesion.usuario);
  sessionStorage.setItem('rol', sesion.rol);
  actualizarInterfazSesion();
}

formularioLogin.addEventListener('submit', async (evento) => {
  evento.preventDefault();
  estadoSesion.textContent = '';
  try {
    const respuesta = await fetch(`${AUTH}/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        correo: document.querySelector('#login-correo').value.trim(),
        password: document.querySelector('#login-password').value
      })
    });
    const datos = await leerRespuesta(respuesta);
    guardarSesion(datos);
    formularioLogin.reset();
    ocultarContrasenas(formularioLogin);
    estado.textContent = 'Sesión iniciada correctamente.';
    await pintarProductos();
  } catch (error) {
    mostrarError(error, estadoSesion);
  }
});

formularioRegistro.addEventListener('submit', async (evento) => {
  evento.preventDefault();
  estadoSesion.textContent = '';
  try {
    const respuesta = await fetch(`${AUTH}/registro`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        nombre: document.querySelector('#registro-nombre').value.trim(),
        correo: document.querySelector('#registro-correo').value.trim(),
        password: document.querySelector('#registro-password').value
      })
    });
    const datos = await leerRespuesta(respuesta);
    formularioRegistro.reset();
    ocultarContrasenas(formularioRegistro);
    estadoSesion.textContent = `Cuenta creada para ${datos.correo}. Inicia sesión para continuar.`;
    document.querySelector('#login-correo').value = datos.correo;
    mostrarRegistro(false);
    document.querySelector('#login-password').focus();
  } catch (error) {
    mostrarError(error, estadoSesion);
  }
});

botonCerrarSesion.addEventListener('click', () => {
  cerrarSesionLocal('Sesión cerrada.');
  ocultarContrasenas(formularioLogin);
  ocultarContrasenas(formularioRegistro);
  limpiarFormulario();
  estado.textContent = 'Sesión cerrada.';
});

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
    pagina = 1;
    await pintarProductos();
  } catch (error) {
    mostrarError(error);
  }
});

botonCancelar.addEventListener('click', () => {
  limpiarFormulario();
  estado.textContent = 'Edición cancelada.';
  campoNombre.focus();
});

formularioBusqueda.addEventListener('submit', (evento) => {
  evento.preventDefault();
  pagina = 1;
  pintarProductos().catch((error) => {
    mostrarError(error);
  });
});

botonAnterior.addEventListener('click', () => {
  if (pagina > 1) pagina -= 1;
  pintarProductos().catch((error) => {
    mostrarError(error);
  });
});

botonSiguiente.addEventListener('click', () => {
  if (totalEnPagina === LIMITE) pagina += 1;
  pintarProductos().catch((error) => {
    mostrarError(error);
  });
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

    const producto = await leerRespuesta(await fetch(`${API}/${id}`, {
      headers: encabezadosAutorizacion()
    }));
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
    mostrarError(error);
  }
});

actualizarInterfazSesion();
if (sesion.token && sesion.usuario) {
  pintarProductos().catch((error) => {
    mostrarError(error);
  });
}
