let profesoresList = [];

async function renderProfesores() {
  const content = document.getElementById('content');
  content.innerHTML = `
    <div class="card">
      <div class="card-header">
        <div class="search-bar">
          <span>🔍</span>
          <input type="text" id="searchProfesor" placeholder="Buscar por nombre o especialidad..." oninput="filtrarProfesores()">
        </div>
        <div style="display:flex;gap:8px">
          <button class="btn btn-outline btn-sm no-print" onclick="imprimirListaProfesores()">🖨️ Imprimir Lista</button>
          <button class="btn btn-gold" onclick="openModalNuevoProfesor()">➕ Nuevo Profesor</button>
        </div>
      </div>
      <div id="tablaProfesores" class="card-body">
        <div class="loading"><div class="spin"></div> Cargando...</div>
      </div>
    </div>

    <!-- Modal Profesor -->
    <div class="modal-overlay" id="modalProfesor">
      <div class="modal">
        <div class="modal-header">
          <h3 id="tituloModalProfesor">Nuevo Profesor</h3>
          <button class="btn-close" onclick="closeModal('modalProfesor')">✕</button>
        </div>
        <div class="modal-body">
          <div class="form-grid">
            <div class="form-group"><label>Nombres *</label><input type="text" id="pNombres" placeholder="Nombres completos"></div>
            <div class="form-group"><label>Apellidos *</label><input type="text" id="pApellidos" placeholder="Apellidos completos"></div>
            <div class="form-group"><label>DIP/Pasaporte</label><input type="text" id="pCedula" placeholder="Número de documento"></div>
            <div class="form-group"><label>Especialidad</label><input type="text" id="pEspecialidad" placeholder="Ej: Matemáticas, Lengua..."></div>
            <div class="form-group"><label>Teléfono</label><input type="text" id="pTelefono" placeholder="Número de teléfono"></div>
            <div class="form-group"><label>Correo Electrónico</label><input type="email" id="pEmail" placeholder="correo@ejemplo.com"></div>
            <div class="form-group"><label>Fecha de Ingreso</label><input type="date" id="pFechaIngreso"></div>
            <div class="form-group" style="grid-column:1/-1"><label>Dirección</label><input type="text" id="pDireccion" placeholder="Dirección completa"></div>
            <div class="form-group" style="grid-column:1/-1"><label>Notas / Observaciones</label><textarea id="pNotas" rows="2" placeholder="Información adicional..."></textarea></div>
          </div>
        </div>
        <div class="modal-footer">
          <button class="btn btn-outline" onclick="closeModal('modalProfesor')">Cancelar</button>
          <button class="btn btn-gold" onclick="guardarProfesor()">💾 Guardar</button>
        </div>
      </div>
    </div>

    <!-- Modal Ver Profesor -->
    <div class="modal-overlay" id="modalVerProfesor">
      <div class="modal">
        <div class="modal-header">
          <h3>Ficha del Profesor</h3>
          <button class="btn-close" onclick="closeModal('modalVerProfesor')">✕</button>
        </div>
        <div class="modal-body" id="fichaProfesor">Cargando...</div>
      </div>
    </div>
  `;
  await cargarProfesores();
}

async function cargarProfesores() {
  try {
    profesoresList = await API.get('/api/profesores/');
    renderTablaProfesores(profesoresList);
  } catch (e) {
    document.getElementById('tablaProfesores').innerHTML = `<div class="empty-state"><div class="icon">⚠️</div><h3>${e.message}</h3></div>`;
  }
}

function renderTablaProfesores(lista) {
  const el = document.getElementById('tablaProfesores');
  if (!lista.length) {
    el.innerHTML = '<div class="empty-state"><div class="icon">👨‍🏫</div><h3>No hay profesores registrados</h3><p>Haz clic en "Nuevo Profesor" para comenzar</p></div>';
    return;
  }
  el.innerHTML = `
    <div class="table-wrap"><table>
      <thead><tr><th>#</th><th>Profesor</th><th>DIP/Pasaporte</th><th>Especialidad</th><th>Teléfono</th><th class="no-print">Acciones</th></tr></thead>
      <tbody>
        ${lista.map((p, i) => `<tr>
          <td style="color:var(--muted);font-size:0.8rem">${i + 1}</td>
          <td>
            <div style="display:flex;align-items:center;gap:10px">
              <div style="width:34px;height:34px;border-radius:50%;background:linear-gradient(135deg,#2d9e6b,#1a7a50);display:flex;align-items:center;justify-content:center;color:#fff;font-weight:600;font-size:0.8rem;flex-shrink:0">
                ${escHtml(p.apellidos[0] || '?')}
              </div>
              <div>
                <div style="font-weight:500">${escHtml(p.apellidos)}, ${escHtml(p.nombres)}</div>
              </div>
            </div>
          </td>
          <td>${escHtml(p.cedula || '—')}</td>
          <td>${p.especialidad ? `<span class="badge badge-blue">${escHtml(p.especialidad)}</span>` : '—'}</td>
          <td>${escHtml(p.telefono || '—')}</td>
          <td class="no-print">
            <div style="display:flex;gap:6px">
              <button class="btn btn-sm btn-outline" onclick="verProfesor(${p.id})" title="Ver ficha">👁️</button>
              <button class="btn btn-sm btn-outline" onclick="editarProfesor(${p.id})" title="Editar">✏️</button>
            </div>
          </td>
        </tr>`).join('')}
      </tbody>
    </table></div>
    <div style="padding:12px 0;color:var(--muted);font-size:0.82rem;text-align:right">Total: <strong>${lista.length}</strong> profesor(es)</div>
  `;
}

function filtrarProfesores() {
  const q = document.getElementById('searchProfesor').value.toLowerCase();
  const filtrados = profesoresList.filter(p =>
    (p.nombres + ' ' + p.apellidos).toLowerCase().includes(q) ||
    (p.especialidad || '').toLowerCase().includes(q)
  );
  renderTablaProfesores(filtrados);
}

let profesorSeleccionado = null;

function openModalNuevoProfesor() {
  profesorSeleccionado = null;
  document.getElementById('tituloModalProfesor').textContent = 'Nuevo Profesor';
  ['pNombres', 'pApellidos', 'pCedula', 'pEspecialidad', 'pTelefono', 'pEmail', 'pFechaIngreso', 'pDireccion', 'pNotas']
    .forEach(id => { const el = document.getElementById(id); if (el) el.value = ''; });
  openModal('modalProfesor');
}

async function editarProfesor(id) {
  profesorSeleccionado = id;
  document.getElementById('tituloModalProfesor').textContent = 'Editar Profesor';
  try {
    const p = await API.get(`/api/profesores/${id}`);
    const fields = { pNombres: p.nombres, pApellidos: p.apellidos, pCedula: p.cedula, pEspecialidad: p.especialidad, pTelefono: p.telefono, pEmail: p.email, pFechaIngreso: p.fecha_ingreso, pDireccion: p.direccion, pNotas: p.notas };
    Object.entries(fields).forEach(([k, v]) => { const el = document.getElementById(k); if (el) el.value = v || ''; });
    openModal('modalProfesor');
  } catch (e) { toast(e.message, 'error'); }
}

async function guardarProfesor() {
  const nombres = document.getElementById('pNombres').value.trim();
  const apellidos = document.getElementById('pApellidos').value.trim();
  if (!nombres || !apellidos) { toast('Nombres y apellidos son obligatorios', 'error'); return; }
  const data = {
    nombres, apellidos,
    cedula: document.getElementById('pCedula').value,
    especialidad: document.getElementById('pEspecialidad').value,
    telefono: document.getElementById('pTelefono').value,
    email: document.getElementById('pEmail').value,
    fecha_ingreso: document.getElementById('pFechaIngreso').value,
    direccion: document.getElementById('pDireccion').value,
    notas: document.getElementById('pNotas').value,
  };
  try {
    if (profesorSeleccionado) {
      await API.put(`/api/profesores/${profesorSeleccionado}`, data);
      toast('Profesor actualizado correctamente');
    } else {
      await API.post('/api/profesores/', data);
      toast('Profesor registrado correctamente');
    }
    closeModal('modalProfesor');
    await cargarProfesores();
  } catch (e) { toast(e.message, 'error'); }
}

async function verProfesor(id) {
  openModal('modalVerProfesor');
  document.getElementById('fichaProfesor').innerHTML = '<div class="loading"><div class="spin"></div></div>';
  try {
    const p = await API.get(`/api/profesores/${id}`);
    document.getElementById('fichaProfesor').innerHTML = `
      <div style="display:flex;align-items:center;gap:16px;margin-bottom:24px;padding-bottom:20px;border-bottom:1px solid var(--border)">
        <div style="width:60px;height:60px;border-radius:50%;background:linear-gradient(135deg,#2d9e6b,#1a7a50);display:flex;align-items:center;justify-content:center;font-size:1.6rem;color:#fff;font-family:'Playfair Display',serif;font-weight:700">
          ${escHtml(p.apellidos[0])}
        </div>
        <div>
          <h3 style="font-family:'Playfair Display',serif">${escHtml(p.nombres)} ${escHtml(p.apellidos)}</h3>
          ${p.especialidad ? `<span class="badge badge-blue">${escHtml(p.especialidad)}</span>` : ''}
        </div>
      </div>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:12px;margin-bottom:16px">
        <div><span style="color:var(--muted);font-size:0.8rem">DIP/Pasaporte</span><div style="font-weight:500">${escHtml(p.cedula || '—')}</div></div>
        <div><span style="color:var(--muted);font-size:0.8rem">Teléfono</span><div style="font-weight:500">${escHtml(p.telefono || '—')}</div></div>
        <div><span style="color:var(--muted);font-size:0.8rem">Correo</span><div style="font-weight:500;font-size:0.88rem">${escHtml(p.email || '—')}</div></div>
        <div><span style="color:var(--muted);font-size:0.8rem">Fecha de Ingreso</span><div style="font-weight:500">${formatDate(p.fecha_ingreso)}</div></div>
        <div style="grid-column:1/-1"><span style="color:var(--muted);font-size:0.8rem">Dirección</span><div style="font-weight:500">${escHtml(p.direccion || '—')}</div></div>
      </div>
      ${p.notas ? `<div class="card" style="padding:14px;background:#f8fafc"><div style="font-size:0.78rem;color:var(--muted);margin-bottom:4px">NOTAS</div><div style="font-size:0.88rem">${escHtml(p.notas)}</div></div>` : ''}
      ${p.aulas && p.aulas.length ? `
        <div style="margin-top:16px">
          <div style="font-size:0.78rem;font-weight:600;color:var(--muted);text-transform:uppercase;letter-spacing:1px;margin-bottom:8px">Aulas Asignadas</div>
          ${p.aulas.map(a => `<span class="badge badge-gold" style="margin-right:6px;margin-bottom:4px">${escHtml(a.aula || '')} — ${escHtml(a.materia || '')}</span>`).join('')}
        </div>` : ''}
    `;
  } catch (e) { document.getElementById('fichaProfesor').innerHTML = `<p style="color:red">${e.message}</p>`; }
}

function imprimirListaProfesores() {
  const w = window.open('', '_blank');
  w.document.write(`<!DOCTYPE html><html><head><title>Lista de Profesores — Colegio Santo Ángel</title>
    <link href="https://fonts.googleapis.com/css2?family=Playfair+Display:wght@600&family=DM+Sans:wght@400;500&display=swap" rel="stylesheet">
    <style>body{font-family:'DM Sans',sans-serif;padding:30px;color:#1a2740}table{width:100%;border-collapse:collapse;margin-top:20px}th{background:#0f2744;color:#fff;padding:8px 12px;font-size:0.8rem;text-align:left}td{padding:8px 12px;font-size:0.82rem;border-bottom:1px solid #e2e8f0}tr:nth-child(even)td{background:#f8fafc}</style>
    </head><body>
    <div style="text-align:center;margin-bottom:20px;border-bottom:2px solid #c9a84c;padding-bottom:14px">
      <h1 style="font-family:'Playfair Display',serif;font-size:1.4rem">Colegio Santo Ángel</h1>
      <p style="font-size:0.8rem;color:#6b7c99;letter-spacing:2px;text-transform:uppercase">Lista General de Profesores</p>
    </div>
    <table><thead><tr><th>#</th><th>Apellidos</th><th>Nombres</th><th>a</th><th>Especialidad</th><th>Teléfono</th><th>Correo</th></tr></thead>
    <tbody>${profesoresList.map((p, i) => `<tr><td>${i + 1}</td><td>${escHtml(p.apellidos)}</td><td>${escHtml(p.nombres)}</td><td>${escHtml(p.cedula || '—')}</td><td>${escHtml(p.especialidad || '—')}</td><td>${escHtml(p.telefono || '—')}</td><td>${escHtml(p.email || '—')}</td></tr>`).join('')}</tbody>
    </table>
    <div style="margin-top:20px;font-size:0.75rem;color:#999;text-align:right">Total: ${profesoresList.length} profesor(es) — Impreso el ${new Date().toLocaleDateString('es-ES')}</div>
    </body></html>`);
  w.document.close();
  setTimeout(() => w.print(), 600);
}
