const API_URL = 'https://rickandmortyapi.com/api/character';
const KEY_PERSONAJES = 'rm_personajes';
const IMAGEN_FALLBACK = 'https://rickandmortyapi.com/api/character/avatar/19.jpeg';

let sesionActual = null;
let modalEditarInstance = null;
let modalJSONInstance = null;
let modalComprobanteInstance = null;

function mostrarAlertaGlobal(mensaje, tipo = 'success') {
  const alerta = document.getElementById('alertaGlobal');
  alerta.className = `alert alert-${tipo} alert-dismissible fade show`;
  alerta.innerHTML = `${mensaje}<button type="button" class="btn-close" data-bs-dismiss="alert" aria-label="Cerrar"></button>`;
  alerta.classList.remove('d-none');
  setTimeout(() => alerta.classList.add('d-none'), 4000);
}

// ==========================================
// 1. CONSUMO DE API JSON Y SINCRONIZACIÓN
// ==========================================
async function cargarPersonajesIniciales(forzarAPI = false) {
  const guardados = localStorage.getItem(KEY_PERSONAJES);
  if (guardados && !forzarAPI) {
    return JSON.parse(guardados);
  }

  try {
    const respuesta = await fetch(API_URL);
    if (!respuesta.ok) throw new Error('Error al consultar la API JSON');
    const data = await respuesta.json();

    // Transformar estructura JSON de la API para el catálogo local
    const listaLimpia = data.results.map((item) => ({
      id: item.id,
      name: item.name,
      status: item.status,
      species: item.species,
      origin: item.origin?.name || 'Desconocido',
      image: item.image,
      origenDato: 'API JSON'
    }));

    localStorage.setItem(KEY_PERSONAJES, JSON.stringify(listaLimpia));
    return listaLimpia;
  } catch (error) {
    mostrarAlertaGlobal(`No se pudo conectar con la API: ${error.message}`, 'danger');
    return [];
  }
}

function obtenerPersonajes() {
  return JSON.parse(localStorage.getItem(KEY_PERSONAJES)) || [];
}

function guardarPersonajes(lista) {
  localStorage.setItem(KEY_PERSONAJES, JSON.stringify(lista));
}

// ==========================================
// 2. FUNCIONALIDADES DE ADMINISTRADOR
// ==========================================
function renderTablaAdmin(filtro = '') {
  const tbody = document.getElementById('tablaPersonajesAdmin');
  const contador = document.getElementById('contadorPersonajesAdmin');
  const personajes = obtenerPersonajes().filter((p) =>
    p.name.toLowerCase().includes(filtro.toLowerCase())
  );

  contador.textContent = personajes.length;
  tbody.innerHTML = personajes
    .map(
      (p) => `
      <tr>
        <td>#${p.id}</td>
        <td><img src="${p.image}" alt="${p.name}" width="38" height="38" class="rounded-circle object-fit-cover" onerror="this.src='${IMAGEN_FALLBACK}'"></td>
        <td class="fw-semibold">${p.name}</td>
        <td><span class="badge ${badgeEstado(p.status)}">${p.status}</span></td>
        <td>${p.species}</td>
        <td>${p.origin}</td>
        <td class="text-end text-nowrap">
          <button type="button" class="btn btn-outline-warning btn-sm me-1" onclick="abrirModalEditar(${p.id})" aria-label="Editar ${p.name}">
            <i class="bi bi-pencil-square"></i>
          </button>
          <button type="button" class="btn btn-outline-danger btn-sm" onclick="eliminarPersonaje(${p.id})" aria-label="Eliminar ${p.name}">
            <i class="bi bi-trash"></i>
          </button>
        </td>
      </tr>`
    )
    .join('');
}

function abrirModalEditar(id) {
  const p = obtenerPersonajes().find((item) => item.id === id);
  if (!p) return;

  document.getElementById('editId').value = p.id;
  document.getElementById('editNombre').value = p.name;
  document.getElementById('editEstado').value = p.status;
  document.getElementById('editEspecie').value = p.species;
  document.getElementById('editOrigen').value = p.origin;
  document.getElementById('editImagen').value = p.image;
  modalEditarInstance.show();
}

function eliminarPersonaje(id) {
  if (!confirm('¿Seguro que deseas eliminar este personaje del catálogo?')) return;
  const actualizada = obtenerPersonajes().filter((p) => p.id !== id);
  guardarPersonajes(actualizada);
  renderTablaAdmin(document.getElementById('buscadorAdmin').value);
  mostrarAlertaGlobal('Personaje eliminado correctamente.', 'warning');
}

function renderUsuariosAdmin() {
  const tbody = document.getElementById('tablaUsuariosAdmin');
  const usuarios = obtenerUsuarios();

  tbody.innerHTML = usuarios
    .map(
      (u) => `
      <tr>
        <td>${u.nombre}</td>
        <td><code>${u.username}</code></td>
        <td><span class="badge ${u.rol === 'admin' ? 'bg-warning text-dark' : 'bg-info text-dark'}">${u.rol}</span></td>
        <td class="text-end">
          ${
            u.username === sesionActual.username
              ? '<span class="text-secondary small">Sesión actual</span>'
              : `<button type="button" class="btn btn-outline-danger btn-sm" onclick="eliminarUsuarioAdmin('${u.username}')"><i class="bi bi-trash"></i></button>`
          }
        </td>
      </tr>`
    )
    .join('');
}

function eliminarUsuarioAdmin(username) {
  if (!confirm(`¿Eliminar la cuenta "${username}"?`)) return;
  const filtrados = obtenerUsuarios().filter((u) => u.username !== username);
  localStorage.setItem(KEY_USUARIOS, JSON.stringify(filtrados));
  renderUsuariosAdmin();
  mostrarAlertaGlobal('Usuario eliminado.', 'warning');
}

function renderBitacoraAdmin() {
  const tbody = document.getElementById('tablaBitacoraAdmin');
  const bitacora = JSON.parse(localStorage.getItem(KEY_BITACORA)) || [];
  tbody.innerHTML = bitacora
    .map(
      (b) => `
      <tr>
        <td>${b.fecha}</td>
        <td><code>${b.username}</code></td>
        <td>${b.rol}</td>
      </tr>`
    )
    .join('');
}

// ==========================================
// 3. FUNCIONALIDADES DE USUARIO FINAL
// ==========================================
function keyEscuadronUsuario() {
  return `rm_escuadron_${sesionActual.username}`;
}

function obtenerEscuadron() {
  return JSON.parse(localStorage.getItem(keyEscuadronUsuario())) || [];
}

function guardarEscuadron(lista) {
  localStorage.setItem(keyEscuadronUsuario(), JSON.stringify(lista));
  document.getElementById('badgeContadorEscuadron').textContent = lista.length;
}

function renderCatalogoUsuario() {
  const grid = document.getElementById('gridCatalogoUsuario');
  const texto = document.getElementById('filtroNombreUsuario').value.toLowerCase();
  const estado = document.getElementById('filtroEstadoUsuario').value;

  const filtrados = obtenerPersonajes().filter((p) => {
    const coincideNombre = p.name.toLowerCase().includes(texto) || p.species.toLowerCase().includes(texto);
    const coincideEstado = estado === 'ALL' || p.status === estado;
    return coincideNombre && coincideEstado;
  });

  if (filtrados.length === 0) {
    grid.innerHTML = '<div class="col-12"><div class="alert alert-secondary">No se encontraron personajes con esos criterios.</div></div>';
    return;
  }

  grid.innerHTML = filtrados
    .map(
      (p) => `
      <div class="col-12 col-sm-6 col-md-4 col-lg-3">
        <article class="card bg-rm-card text-white h-100 card-character rounded-4 overflow-hidden">
          <img src="${p.image}" class="card-img-top" alt="Retrato de ${p.name}" onerror="this.src='${IMAGEN_FALLBACK}'" />
          <div class="card-body d-flex flex-column">
            <div class="d-flex justify-content-between align-items-start gap-1 mb-2">
              <h2 class="h6 fw-bold mb-0">${p.name}</h2>
              <span class="badge ${badgeEstado(p.status)}">${p.status}</span>
            </div>
            <p class="small text-secondary mb-1"><strong>Especie:</strong> ${p.species}</p>
            <p class="small text-secondary mb-3"><strong>Origen:</strong> ${p.origin}</p>
            <div class="mt-auto d-grid gap-2">
              <button type="button" class="btn btn-portal btn-sm" onclick="agregarAEscuadron(${p.id})">
                <i class="bi bi-plus-lg me-1"></i> Reclutar al Escuadrón
              </button>
              <button type="button" class="btn btn-outline-info btn-sm" onclick="verDetalleJSON(${p.id})">
                <i class="bi bi-code-slash me-1"></i> Ver Ficha JSON
              </button>
            </div>
          </div>
        </article>
      </div>`
    )
    .join('');
}

function verDetalleJSON(id) {
  const p = obtenerPersonajes().find((item) => item.id === id);
  if (!p) return;

  document.getElementById('contenidoDetalleJSON').innerHTML = `
    <div class="text-center mb-3">
      <img src="${p.image}" alt="${p.name}" class="rounded-circle border border-info" width="100" height="100" onerror="this.src='${IMAGEN_FALLBACK}'">
    </div>
    <pre class="bg-dark text-portal p-3 rounded small mb-0 overflow-auto">${JSON.stringify(p, null, 2)}</pre>
  `;
  modalJSONInstance.show();
}

function agregarAEscuadron(id) {
  const escuadron = obtenerEscuadron();
  if (escuadron.some((item) => item.id === id)) {
    mostrarAlertaGlobal('Este personaje ya forma parte de tu escuadrón.', 'info');
    return;
  }

  const personaje = obtenerPersonajes().find((p) => p.id === id);
  if (!personaje) return;

  escuadron.push({
    ...personaje,
    mision: 'Exploración Dimensional'
  });
  guardarEscuadron(escuadron);
  renderEscuadron();
  mostrarAlertaGlobal(`${personaje.name} se unió a tu escuadrón.`, 'success');
}

function renderEscuadron() {
  const contenedor = document.getElementById('listaEscuadronUsuario');
  const escuadron = obtenerEscuadron();
  document.getElementById('badgeContadorEscuadron').textContent = escuadron.length;

  if (escuadron.length === 0) {
    contenedor.innerHTML = '<p class="text-center text-secondary my-4">Tu escuadrón está vacío. Recluta personajes del catálogo.</p>';
    return;
  }

  contenedor.innerHTML = escuadron
    .map(
      (item) => `
      <div class="card bg-dark border-secondary p-2 mb-2">
        <div class="d-flex align-items-center gap-2">
          <img src="${item.image}" alt="${item.name}" width="48" height="48" class="rounded object-fit-cover" onerror="this.src='${IMAGEN_FALLBACK}'">
          <div class="flex-grow-1">
            <div class="fw-bold small">${item.name}</div>
            <label for="mision-${item.id}" class="visually-hidden">Misión asignada</label>
            <select id="mision-${item.id}" class="form-select form-select-sm bg-rm-card text-white border-secondary mt-1" onchange="actualizarMisionEscuadron(${item.id}, this.value)">
              <option value="Exploración Dimensional" ${item.mision === 'Exploración Dimensional' ? 'selected' : ''}>Exploración Dimensional</option>
              <option value="Defensa de la Ciudadela" ${item.mision === 'Defensa de la Ciudadela' ? 'selected' : ''}>Defensa de la Ciudadela</option>
              <option value="Recolección de Cristales" ${item.mision === 'Recolección de Cristales' ? 'selected' : ''}>Recolección de Cristales</option>
            </select>
          </div>
          <button type="button" class="btn btn-outline-danger btn-sm" onclick="quitarDeEscuadron(${item.id})" aria-label="Quitar a ${item.name}">
            <i class="bi bi-x-lg"></i>
          </button>
        </div>
      </div>`
    )
    .join('');
}

function actualizarMisionEscuadron(id, nuevaMision) {
  const escuadron = obtenerEscuadron().map((item) =>
    item.id === id ? { ...item, mision: nuevaMision } : item
  );
  guardarEscuadron(escuadron);
}

function quitarDeEscuadron(id) {
  const escuadron = obtenerEscuadron().filter((item) => item.id !== id);
  guardarEscuadron(escuadron);
  renderEscuadron();
}

function generarComprobante() {
  const escuadron = obtenerEscuadron();
  if (escuadron.length === 0) {
    mostrarAlertaGlobal('Agrega al menos un personaje antes de generar tu pase oficial.', 'warning');
    return;
  }

  const folio = `RM-${Date.now().toString().slice(-6)}`;
  const fecha = new Date().toLocaleString('es-MX');

  document.getElementById('areaImpresionTicket').innerHTML = `
    <div class="p-3 border border-secondary rounded bg-dark text-white">
      <div class="d-flex justify-content-between border-bottom border-secondary pb-2 mb-3">
        <div>
          <h4 class="h5 text-portal mb-0">CONSEJO DE RICKS • PASE DE ESCUADRÓN</h4>
          <small class="text-secondary">Comprobante generado desde JSON Multiverse App</small>
        </div>
        <div class="text-end small">
          <div><strong>Folio:</strong> ${folio}</div>
          <div><strong>Fecha:</strong> ${fecha}</div>
        </div>
      </div>
      <p class="small mb-3"><strong>Comandante:</strong> ${sesionActual.nombre} (<code>@${sesionActual.username}</code>)</p>
      <table class="table table-dark table-sm table-bordered small">
        <thead>
          <tr>
            <th>#</th>
            <th>Integrante</th>
            <th>Especie</th>
            <th>Misión Asignada</th>
          </tr>
        </thead>
        <tbody>
          ${escuadron
            .map(
              (m, i) => `
            <tr>
              <td>${i + 1}</td>
              <td>${m.name}</td>
              <td>${m.species}</td>
              <td>${m.mision}</td>
            </tr>`
            )
            .join('')}
        </tbody>
      </table>
      <div class="text-end fw-bold text-cyan small">Total de integrantes autorizados: ${escuadron.length}</div>
    </div>
  `;
  modalComprobanteInstance.show();
}

function badgeEstado(status) {
  if (status === 'Alive') return 'bg-success';
  if (status === 'Dead') return 'bg-danger';
  return 'bg-secondary';
}

// ==========================================
// 4. INICIALIZACIÓN POR ROL
// ==========================================
document.addEventListener('DOMContentLoaded', async () => {
  const rawSesion = sessionStorage.getItem(KEY_SESION);
  if (!rawSesion) {
    window.location.replace('index.html');
    return;
  }

  sesionActual = JSON.parse(rawSesion);
  document.getElementById('navNombreUsuario').textContent = sesionActual.nombre;

  const badgeRol = document.getElementById('navBadgeRol');
  badgeRol.textContent = sesionActual.rol === 'admin' ? 'Administrador' : 'Usuario Final';
  badgeRol.className = `badge ${sesionActual.rol === 'admin' ? 'bg-warning text-dark' : 'bg-info text-dark'}`;

  modalEditarInstance = new bootstrap.Modal(document.getElementById('modalEditarPersonaje'));
  modalJSONInstance = new bootstrap.Modal(document.getElementById('modalDetalleJSON'));
  modalComprobanteInstance = new bootstrap.Modal(document.getElementById('modalComprobante'));

  await cargarPersonajesIniciales(false);

  if (sesionActual.rol === 'admin') {
    document.getElementById('vistaAdmin').classList.remove('d-none');
    renderTablaAdmin();
    renderUsuariosAdmin();
    renderBitacoraAdmin();

    // Insertar nuevo personaje
    document.getElementById('formNuevoPersonaje').addEventListener('submit', (e) => {
      e.preventDefault();
      const lista = obtenerPersonajes();
      const nuevoId = lista.length > 0 ? Math.max(...lista.map((p) => p.id)) + 1 : 1;

      lista.unshift({
        id: nuevoId,
        name: document.getElementById('nuevoNombre').value.trim(),
        status: document.getElementById('nuevoEstado').value,
        species: document.getElementById('nuevaEspecie').value.trim(),
        origin: document.getElementById('nuevoOrigen').value.trim(),
        image: document.getElementById('nuevaImagen').value.trim() || IMAGEN_FALLBACK,
        origenDato: 'Local Admin'
      });

      guardarPersonajes(lista);
      e.target.reset();
      renderTablaAdmin();
      mostrarAlertaGlobal('Personaje agregado al catálogo.', 'success');
    });

    // Guardar edición de personaje
    document.getElementById('formEditarPersonaje').addEventListener('submit', (e) => {
      e.preventDefault();
      const id = Number(document.getElementById('editId').value);
      const actualizada = obtenerPersonajes().map((p) =>
        p.id === id
          ? {
              ...p,
              name: document.getElementById('editNombre').value.trim(),
              status: document.getElementById('editEstado').value,
              species: document.getElementById('editEspecie').value.trim(),
              origin: document.getElementById('editOrigen').value.trim(),
              image: document.getElementById('editImagen').value.trim() || IMAGEN_FALLBACK
            }
          : p
      );

      guardarPersonajes(actualizada);
      modalEditarInstance.hide();
      renderTablaAdmin(document.getElementById('buscadorAdmin').value);
      mostrarAlertaGlobal('Registro actualizado correctamente.', 'success');
    });

    // Buscador en tabla Admin
    document.getElementById('buscadorAdmin').addEventListener('input', (e) => {
      renderTablaAdmin(e.target.value);
    });

    // Sincronizar de nuevo con la API
    document.getElementById('btnSincronizarAPI').addEventListener('click', async () => {
      if (!confirm('Esto reemplazará los cambios locales del catálogo con los datos originales de la API. ¿Continuar?')) return;
      await cargarPersonajesIniciales(true);
      renderTablaAdmin();
      mostrarAlertaGlobal('Catálogo restablecido desde Rick and Morty API.', 'info');
    });

    // Alta de usuarios por Admin
    document.getElementById('formAdminUsuario').addEventListener('submit', (e) => {
      e.preventDefault();
      const nombre = document.getElementById('adminRegNombre').value.trim();
      const username = document.getElementById('adminRegUser').value.trim();
      const password = document.getElementById('adminRegPass').value.trim();
      const rol = document.getElementById('adminRegRol').value;

      const usuarios = obtenerUsuarios();
      if (usuarios.some((u) => u.username.toLowerCase() === username.toLowerCase())) {
        mostrarAlertaGlobal('El nombre de usuario ya existe.', 'danger');
        return;
      }

      usuarios.push({ nombre, username, password, rol });
      localStorage.setItem(KEY_USUARIOS, JSON.stringify(usuarios));
      e.target.reset();
      renderUsuariosAdmin();
      mostrarAlertaGlobal('Cuenta registrada exitosamente.', 'success');
    });
  } else {
    // Rol Usuario Final
    document.getElementById('vistaUsuario').classList.remove('d-none');
    renderCatalogoUsuario();
    renderEscuadron();

    document.getElementById('filtroNombreUsuario').addEventListener('input', renderCatalogoUsuario);
    document.getElementById('filtroEstadoUsuario').addEventListener('change', renderCatalogoUsuario);
    document.getElementById('btnLimpiarFiltros').addEventListener('click', () => {
      document.getElementById('filtroNombreUsuario').value = '';
      document.getElementById('filtroEstadoUsuario').value = 'ALL';
      renderCatalogoUsuario();
    });

    document.getElementById('btnGenerarComprobante').addEventListener('click', generarComprobante);
  }
});