process.env.JWT_SECRET = 'test-secret-for-isolated-suite';

const request = require('supertest');
const app = require('../app');
const { db, listo } = require('../src/db');
const { configurarAdministrador } = require('../server');

let tokenAdmin;
let tokenUsuario;
let productoCreado;

beforeAll(async () => {
  await listo;

  await request(app)
    .post('/api/auth/registro')
    .send({ nombre: 'Admin', correo: 'admin@test.com', password: 'clave-anterior' })
    .expect(201);
  await configurarAdministrador('ADMIN@test.com', 'admin12345');
  await request(app)
    .post('/api/auth/registro')
    .send({ nombre: 'Ana', correo: 'ana@test.com', password: 'ana123456' })
    .expect(201);

  const respuestaAdmin = await request(app)
    .post('/api/auth/login')
    .send({ correo: 'admin@test.com', password: 'admin12345' })
    .expect(200);
  const respuestaUsuario = await request(app)
    .post('/api/auth/login')
    .send({ correo: 'ana@test.com', password: 'ana123456' })
    .expect(200);
  expect(respuestaAdmin.body.usuario.rol).toBe('admin');
  tokenAdmin = respuestaAdmin.body.token;
  tokenUsuario = respuestaUsuario.body.token;
});

afterAll(async () => {
  await new Promise((resolve, reject) => {
    db.close((error) => (error ? reject(error) : resolve()));
  });
});

describe('autenticación', () => {
  test('rechaza el registro con correo duplicado (409)', async () => {
    const respuesta = await request(app)
      .post('/api/auth/registro')
      .send({ nombre: 'Otra Ana', correo: 'ANA@test.com', password: 'otra12345' });
    expect(respuesta.status).toBe(409);
  });

  test('rechaza credenciales incorrectas (401)', async () => {
    const respuesta = await request(app)
      .post('/api/auth/login')
      .send({ correo: 'ana@test.com', password: 'incorrecta' });
    expect(respuesta.status).toBe(401);
  });

  test('el administrador configurado reemplaza la contraseña anterior del correo', async () => {
    const respuesta = await request(app)
      .post('/api/auth/login')
      .send({ correo: 'admin@test.com', password: 'clave-anterior' });
    expect(respuesta.status).toBe(401);
  });
});

describe('caché de la interfaz', () => {
  test('el navegador revalida el JavaScript de sesión y administración', async () => {
    const respuesta = await request(app).get('/js/app.js').expect(200);
    expect(respuesta.headers['cache-control']).toBe('no-cache');
  });
});

describe('interfaz de acceso', () => {
  test('oculta el catálogo sin sesión y muestra acceso y registro', async () => {
    const respuesta = await request(app).get('/').expect(200);
    expect(respuesta.text).toContain('id="form-login"');
    expect(respuesta.text).toContain('id="alternar-registro"');
    expect(respuesta.text).toMatch(/id="form-registro" hidden/);
    expect(respuesta.text).toMatch(/id="catalogo"[^>]*hidden/);
    expect(respuesta.text.match(/data-toggle-password=/g)).toHaveLength(2);
  });
});

describe('GET /api/productos', () => {
  test('sin sesión responde 401', async () => {
    await request(app).get('/api/productos?buscar=cuaderno&pagina=1&limite=10').expect(401);
  });

  test('un usuario puede consultar el catálogo con búsqueda y paginación', async () => {
    const respuesta = await request(app)
      .get('/api/productos?buscar=cuaderno&pagina=1&limite=10')
      .set('Authorization', `Bearer ${tokenUsuario}`)
      .expect(200);
    expect(Array.isArray(respuesta.body)).toBe(true);
  });

  test('admin puede consultar el catálogo', async () => {
    const respuesta = await request(app)
      .get('/api/productos')
      .set('Authorization', `Bearer ${tokenAdmin}`)
      .expect(200);
    expect(Array.isArray(respuesta.body)).toBe(true);
  });

  test('consultar un producto sin sesión responde 401', async () => {
    await request(app).get('/api/productos/999999').expect(401);
  });

  test('id inexistente responde 404 a una sesión válida', async () => {
    await request(app)
      .get('/api/productos/999999')
      .set('Authorization', `Bearer ${tokenUsuario}`)
      .expect(404);
  });
});

describe('POST /api/productos', () => {
  test('sin token responde 401', async () => {
    const respuesta = await request(app)
      .post('/api/productos')
      .send({ nombre: 'Gorra', precio: 1 });
    expect(respuesta.status).toBe(401);
  });

  test('con rol usuario responde 403', async () => {
    const respuesta = await request(app)
      .post('/api/productos')
      .set('Authorization', `Bearer ${tokenUsuario}`)
      .send({ nombre: 'Gorra', precio: 1 });
    expect(respuesta.status).toBe(403);
  });

  test('datos inválidos responden 400', async () => {
    const respuesta = await request(app)
      .post('/api/productos')
      .set('Authorization', `Bearer ${tokenAdmin}`)
      .send({ nombre: 'A', precio: -5 });
    expect(respuesta.status).toBe(400);
  });

  test('admin crea un producto válido (201)', async () => {
    const respuesta = await request(app)
      .post('/api/productos')
      .set('Authorization', `Bearer ${tokenAdmin}`)
      .send({ nombre: 'Cuaderno de prueba', precio: 4.5, stock: 10, stock_minimo: 2 });
    expect(respuesta.status).toBe(201);
    expect(respuesta.body).toHaveProperty('id');
    productoCreado = respuesta.body;
  });
});

describe('PUT y DELETE /api/productos/:id', () => {
  test('admin actualiza un producto existente', async () => {
    const respuesta = await request(app)
      .put(`/api/productos/${productoCreado.id}`)
      .set('Authorization', `Bearer ${tokenAdmin}`)
      .send({ nombre: 'Cuaderno actualizado', precio: 5, stock: 8, stock_minimo: 2 });
    expect(respuesta.status).toBe(200);
  });

  test('actualizar id inexistente responde 404', async () => {
    const respuesta = await request(app)
      .put('/api/productos/999999')
      .set('Authorization', `Bearer ${tokenAdmin}`)
      .send({ nombre: 'Cuaderno nuevo', precio: 5 });
    expect(respuesta.status).toBe(404);
  });

  test('eliminar id inexistente responde 404', async () => {
    const respuesta = await request(app)
      .delete('/api/productos/999999')
      .set('Authorization', `Bearer ${tokenAdmin}`);
    expect(respuesta.status).toBe(404);
  });

  test('admin elimina un producto existente', async () => {
    const respuesta = await request(app)
      .delete(`/api/productos/${productoCreado.id}`)
      .set('Authorization', `Bearer ${tokenAdmin}`);
    expect(respuesta.status).toBe(200);
  });
});
