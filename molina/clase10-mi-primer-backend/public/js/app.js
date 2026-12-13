// public/js/app.js — Lógica del frontend de Planifica UTM.
// Se comunica con la API REST usando Fetch. No hay datos simulados:
// todo lo que se muestra viene de la base de datos SQLite.

const API = '/api/tareas';

const formulario = document.querySelector('#form-tarea');
const campoId = document.querySelector('#tarea-id');
const campoTitulo = document.querySelector('#titulo');
const campoMateria = document.querySelector('#materia');
const campoDescripcion = document.querySelector('#descripcion');
const campoPrioridad = document.querySelector('#prioridad');
const campoEstado = document.querySelector('#estado-tarea');
const campoFecha = document.querySelector('#fecha-entrega');
const tituloFormulario = document.querySelector('#formulario-titulo');
const botonGuardar = document.querySelector('#guardar');
const botonCancelar = document.querySelector('#cancelar-edicion');

const mensaje = document.querySelector('#estado');
const lista = document.querySelector('#lista-tareas');
const contador = document.querySelector('#contador');

const campoBuscar = document.querySelector('#buscar');
const filtroEstado = document.querySelector('#filtro-estado');
const filtroPrioridad = document.querySelector('#filtro-prioridad');

const NOMBRES_ESTADO = {
  pendiente: 'Pendiente',
  'en progreso': 'En progreso',
  completada: 'Completada'
};

// ---------- Mensajes ----------

function mostrarMensaje(texto, tipo = 'exito') {
  mensaje.textContent = texto;
  mensaje.className = texto ? `mensaje mensaje-${tipo}` : 'mensaje';
}

// ---------- Comunicación con la API ----------

async function leerRespuesta(respuesta) {
  let datos = {};
  try {
    datos = await respuesta.json();
  } catch (error) {
    // La respuesta no era JSON; se usa el mensaje genérico de abajo.
  }
  if (!respuesta.ok) {
    throw new Error(datos.mensaje || 'Ocurrió un error al procesar la solicitud');
  }
  return datos;
}

async function listarTareas() {
  // URLSearchParams arma la parte "?buscar=...&estado=..." de la URL
  // y codifica caracteres especiales (por ejemplo, el espacio de "en progreso").
  const parametros = new URLSearchParams();
  if (campoBuscar.value.trim()) parametros.set('buscar', campoBuscar.value.trim());
  if (filtroEstado.value) parametros.set('estado', filtroEstado.value);
  if (filtroPrioridad.value) parametros.set('prioridad', filtroPrioridad.value);

  const consulta = parametros.toString();
  const respuesta = await fetch(consulta ? `${API}?${consulta}` : API);
  return leerRespuesta(respuesta);
}

async function guardarTarea(tarea, id) {
  const respuesta = await fetch(id ? `${API}/${id}` : API, {
    method: id ? 'PUT' : 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(tarea)
  });
  return leerRespuesta(respuesta);
}

async function eliminarTarea(id) {
  const respuesta = await fetch(`${API}/${id}`, { method: 'DELETE' });
  return leerRespuesta(respuesta);
}

// ---------- Dibujar la lista ----------
// Seguridad: el texto escrito por el usuario se inserta con textContent
// (nunca con innerHTML), así el navegador no lo interpreta como HTML
// y se evita la inyección de código (XSS).

function crearElemento(etiqueta, clase, texto) {
  const elemento = document.createElement(etiqueta);
  if (clase) elemento.className = clase;
  if (texto !== undefined) elemento.textContent = texto;
  return elemento;
}

function crearBoton(texto, accion, id, clase = '') {
  const boton = crearElemento('button', clase, texto);
  boton.type = 'button';
  boton.dataset.accion = accion;
  boton.dataset.id = id;
  return boton;
}

function formatearFecha(fecha) {
  // La API entrega AAAA-MM-DD; se muestra como DD/MM/AAAA.
  const [anio, mes, dia] = fecha.split('-');
  return `${dia}/${mes}/${anio}`;
}

function hayFiltrosActivos() {
  return Boolean(campoBuscar.value.trim() || filtroEstado.value || filtroPrioridad.value);
}

async function pintarTareas() {
  const tareas = await listarTareas();
  lista.replaceChildren();
  contador.textContent = `${tareas.length} ${tareas.length === 1 ? 'tarea' : 'tareas'}`;

  // Estado vacío
  if (tareas.length === 0) {
    const texto = hayFiltrosActivos()
      ? 'No se encontraron tareas con esos filtros.'
      : 'Aún no hay tareas. Registra la primera usando el formulario.';
    lista.append(crearElemento('li', 'mensaje-vacio', texto));
    return;
  }

  tareas.forEach((tarea) => {
    const item = crearElemento('li', tarea.estado === 'completada' ? 'tarea tarea-completada' : 'tarea');

    const informacion = crearElemento('div', 'tarea-info');
    informacion.append(
      crearElemento('h3', 'tarea-titulo', tarea.titulo),
      crearElemento('p', 'tarea-materia', `Materia: ${tarea.materia}`)
    );

    if (tarea.descripcion) {
      informacion.append(crearElemento('p', 'tarea-descripcion', tarea.descripcion));
    }
    if (tarea.fecha_entrega) {
      informacion.append(crearElemento('p', 'tarea-fecha', `Entrega: ${formatearFecha(tarea.fecha_entrega)}`));
    }

    const etiquetas = crearElemento('div', 'etiquetas');
    etiquetas.append(
      crearElemento('span', `insignia prioridad-${tarea.prioridad}`, `Prioridad ${tarea.prioridad}`),
      crearElemento('span', `insignia estado-${tarea.estado.replace(' ', '-')}`, NOMBRES_ESTADO[tarea.estado] || tarea.estado)
    );
    informacion.append(etiquetas);

    const acciones = crearElemento('div', 'tarea-acciones');
    acciones.append(
      crearBoton('Editar', 'editar', tarea.id, 'boton-secundario'),
      crearBoton('Eliminar', 'eliminar', tarea.id, 'boton-eliminar')
    );

    item.append(informacion, acciones);
    lista.append(item);
  });
}

// Vuelve a cargar la lista y muestra el error si la API falla.
function recargarLista() {
  pintarTareas().catch((error) => mostrarMensaje(error.message, 'error'));
}

// ---------- Formulario ----------

function limpiarFormulario() {
  formulario.reset();
  campoId.value = '';
  tituloFormulario.textContent = 'Nueva tarea';
  botonGuardar.textContent = 'Guardar tarea';
  botonCancelar.hidden = true;
}

formulario.addEventListener('submit', async (evento) => {
  evento.preventDefault();
  mostrarMensaje('');

  const id = campoId.value;
  const tarea = {
    titulo: campoTitulo.value.trim(),
    materia: campoMateria.value.trim(),
    descripcion: campoDescripcion.value.trim(),
    prioridad: campoPrioridad.value,
    estado: campoEstado.value,
    fecha_entrega: campoFecha.value || null
  };

  try {
    await guardarTarea(tarea, id);
    limpiarFormulario();
    await pintarTareas();
    mostrarMensaje(id ? 'Tarea actualizada correctamente.' : 'Tarea registrada correctamente.');
  } catch (error) {
    mostrarMensaje(error.message, 'error');
  }
});

botonCancelar.addEventListener('click', () => {
  limpiarFormulario();
  mostrarMensaje('Edición cancelada.');
  campoTitulo.focus();
});

// ---------- Botones Editar / Eliminar de cada tarea ----------

lista.addEventListener('click', async (evento) => {
  const objetivo = evento.target;
  if (!(objetivo instanceof Element)) return;
  const boton = objetivo.closest('button[data-accion]');
  if (!boton) return;

  const { id, accion } = boton.dataset;
  mostrarMensaje('');

  try {
    if (accion === 'eliminar') {
      if (!window.confirm('¿Seguro que deseas eliminar esta tarea?')) return;
      await eliminarTarea(id);
      if (campoId.value === id) limpiarFormulario();
      await pintarTareas();
      mostrarMensaje('Tarea eliminada correctamente.');
      return;
    }

    // Editar: se consulta la tarea por su ID y se carga en el formulario.
    const tarea = await leerRespuesta(await fetch(`${API}/${id}`));
    campoId.value = tarea.id;
    campoTitulo.value = tarea.titulo;
    campoMateria.value = tarea.materia;
    campoDescripcion.value = tarea.descripcion || '';
    campoPrioridad.value = tarea.prioridad;
    campoEstado.value = tarea.estado;
    campoFecha.value = tarea.fecha_entrega || '';
    tituloFormulario.textContent = 'Editar tarea';
    botonGuardar.textContent = 'Actualizar tarea';
    botonCancelar.hidden = false;
    mostrarMensaje(`Editando: ${tarea.titulo}`);
    campoTitulo.focus();
  } catch (error) {
    mostrarMensaje(error.message, 'error');
  }
});

// ---------- Búsqueda y filtros ----------

// Se espera un momento después de escribir para no llamar a la API en cada tecla.
let temporizador;
campoBuscar.addEventListener('input', () => {
  clearTimeout(temporizador);
  temporizador = setTimeout(recargarLista, 300);
});
filtroEstado.addEventListener('change', recargarLista);
filtroPrioridad.addEventListener('change', recargarLista);

// Carga inicial
recargarLista();
