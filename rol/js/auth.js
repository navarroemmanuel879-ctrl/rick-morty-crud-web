const KEY_USUARIOS = 'rm_usuarios';
const KEY_SESION = 'rm_sesion';
const KEY_BITACORA = 'rm_bitacora';

// Inicializar usuarios base en localStorage si es la primera vez que se abre la app
function inicializarUsuarios() {
  if (!localStorage.getItem(KEY_USUARIOS)) {
    const usuariosBase = [
      { nombre: 'Rick Sánchez (Admin)', username: 'admin', password: '123', rol: 'admin' },
      { nombre: 'Morty Smith (Usuario)', username: 'morty', password: '123', rol: 'usuario' }
    ];
    // Contraseñas actualizadas a las mostradas en la interfaz
    usuariosBase[0].password = 'admin123';
    usuariosBase[1].password = 'morty123';
    localStorage.setItem(KEY_USUARIOS, JSON.stringify(usuariosBase));
  }
}

function obtenerUsuarios() {
  inicializarUsuarios();
  return JSON.parse(localStorage.getItem(KEY_USUARIOS)) || [];
}

function registrarEnBitacora(username, rol) {
  const bitacora = JSON.parse(localStorage.getItem(KEY_BITACORA)) || [];
  bitacora.unshift({
    fecha: new Date().toLocaleString('es-MX'),
    username,
    rol: rol === 'admin' ? 'Administrador' : 'Usuario Final'
  });
  localStorage.setItem(KEY_BITACORA, JSON.stringify(bitacora.slice(0, 30)));
}

function mostrarAlertaAuth(mensaje, tipo = 'danger') {
  const alerta = document.getElementById('alertaAuth');
  if (!alerta) return;
  alerta.className = `alert alert-${tipo}`;
  alerta.textContent = mensaje;
  alerta.classList.remove('d-none');
}

function autocompletar(user, pass) {
  document.getElementById('loginUsuario').value = user;
  document.getElementById('loginPassword').value = pass;
}

// Eventos en index.html
document.addEventListener('DOMContentLoaded', () => {
  inicializarUsuarios();

  const formLogin = document.getElementById('formLogin');
  if (formLogin) {
    formLogin.addEventListener('submit', (e) => {
      e.preventDefault();
      const user = document.getElementById('loginUsuario').value.trim();
      const pass = document.getElementById('loginPassword').value.trim();

      const encontrado = obtenerUsuarios().find(
        (u) => u.username.toLowerCase() === user.toLowerCase() && u.password === pass
      );

      if (!encontrado) {
        mostrarAlertaAuth('Credenciales incorrectas. Verifica tu usuario y contraseña.', 'danger');
        return;
      }

      // Guardar sesión activa en sessionStorage
      const sesion = {
        nombre: encontrado.nombre,
        username: encontrado.username,
        rol: encontrado.rol,
        inicio: new Date().toISOString()
      };
      sessionStorage.setItem(KEY_SESION, JSON.stringify(sesion));
      registrarEnBitacora(encontrado.username, encontrado.rol);

      window.location.replace('panel.html');
    });
  }

  const formRegistro = document.getElementById('formRegistro');
  if (formRegistro) {
    formRegistro.addEventListener('submit', (e) => {
      e.preventDefault();
      const nombre = document.getElementById('regNombre').value.trim();
      const username = document.getElementById('regUsuario').value.trim();
      const password = document.getElementById('regPassword').value.trim();

      if (!nombre || !username || password.length < 4) {
        mostrarAlertaAuth('Completa todos los campos (contraseña mínima de 4 caracteres).', 'warning');
        return;
      }

      const usuarios = obtenerUsuarios();
      if (usuarios.some((u) => u.username.toLowerCase() === username.toLowerCase())) {
        mostrarAlertaAuth('Ese nombre de usuario ya está registrado.', 'danger');
        return;
      }

      usuarios.push({ nombre, username, password, rol: 'usuario' });
      localStorage.setItem(KEY_USUARIOS, JSON.stringify(usuarios));
      formRegistro.reset();
      mostrarAlertaAuth('Cuenta creada exitosamente. Ya puedes iniciar sesión.', 'success');
      document.getElementById('login-tab').click();
    });
  }

  // Botón cerrar sesión en panel.html
  const btnCerrar = document.getElementById('btnCerrarSesion');
  if (btnCerrar) {
    btnCerrar.addEventListener('click', () => {
      if (confirm('¿Deseas cerrar tu sesión activa?')) {
        sessionStorage.removeItem(KEY_SESION);
        window.location.replace('index.html');
      }
    });
  }
});