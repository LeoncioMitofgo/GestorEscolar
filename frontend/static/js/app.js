// App controller
let currentModule = 'dashboard';
let currentUser = null;
let anioActivo = null;

async function initApp() {
  const token = localStorage.getItem('token');
  if(!token) { window.location.href='/'; return; }
  
  currentUser = JSON.parse(localStorage.getItem('user') || '{}');
  
  // Update UI with user info
  document.getElementById('userName').textContent = currentUser.nombre || 'Usuario';
  document.getElementById('userRole').textContent = currentUser.rol === 'administrador' ? 'Administrador' : 'Secretaria';
  document.getElementById('avatarLetter').textContent = (currentUser.nombre||'A')[0].toUpperCase();
  
  // Hide admin nav if not admin
  if(currentUser.rol !== 'administrador') {
    document.getElementById('adminNav').style.display = 'none';
  }
  
  // Load active year
  try {
    const anios = await API.get('/api/aulas/anios');
    anioActivo = anios.find(a => a.activo) || anios[0];
    if(anioActivo) document.getElementById('badgeAnio').textContent = '📅 ' + anioActivo.nombre;
  } catch(e) {}
  
  loadModule('dashboard');
}

function loadModule(name) {
  currentModule = name;
  
  // Update nav active state
  document.querySelectorAll('.nav-item').forEach(el => {
    el.classList.toggle('active', el.dataset.mod === name);
  });
  
  const titles = {
    dashboard: 'Panel Principal', alumnos: 'Gestión de Alumnos',
    matriculas: 'Matrículas', notas: 'Notas y Boletines',
    profesores: 'Profesores', aulas: 'Aulas y Secciones',
    circulares: 'Circulares y Avisos', usuarios: 'Usuarios del Sistema'
  };
  document.getElementById('pageTitle').textContent = titles[name] || name;
  
  const modules = {
    dashboard: renderDashboard, alumnos: renderAlumnos,
    matriculas: renderMatriculas, notas: renderNotas,
    profesores: renderProfesores, aulas: renderAulas,
    circulares: renderCirculares, usuarios: renderUsuarios
  };
  
  if(modules[name]) modules[name]();
}

function logout() {
  localStorage.removeItem('token');
  localStorage.removeItem('user');
  window.location.href = '/';
}

// Close modals on overlay click
document.addEventListener('click', e => {
  if(e.target.classList.contains('modal-overlay')) {
    e.target.classList.remove('open');
  }
});

window.addEventListener('DOMContentLoaded', initApp);
