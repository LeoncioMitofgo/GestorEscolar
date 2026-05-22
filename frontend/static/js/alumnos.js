let alumnosList = [];
let alumnoSeleccionado = null;

async function renderAlumnos() {
  const content = document.getElementById('content');
  content.innerHTML = `
    <div class="card">
      <div class="card-header">
        <div class="search-bar">
          <span>🔍</span>
          <input type="text" id="searchAlumno" placeholder="Buscar por nombre, apellido o carnet..." oninput="filtrarAlumnos()">
        </div>
        <div style="display:flex;gap:8px">
          <button class="btn btn-outline btn-sm no-print" onclick="imprimirListaAlumnos()">🖨️ Imprimir Lista</button>
          <button class="btn btn-gold" onclick="openModalNuevoAlumno()">➕ Nuevo Alumno</button>
        </div>
      </div>
      <div id="tablaAlumnos" class="card-body">
        <div class="loading"><div class="spin"></div> Cargando...</div>
      </div>
    </div>
    
    <!-- Modal Nuevo/Editar Alumno -->
    <div class="modal-overlay" id="modalAlumno">
      <div class="modal modal-lg">
        <div class="modal-header">
          <h3 id="tituloModalAlumno">Nuevo Alumno</h3>
          <button class="btn-close" onclick="closeModal('modalAlumno')">✕</button>
        </div>
        <div class="modal-body">
          <div class="tabs">
            <button class="tab-btn active" onclick="switchTab(this,'tabDatosPersonales','alumno-tab')">👤 Datos Personales</button>
            <button class="tab-btn" onclick="switchTab(this,'tabDatosTutor','alumno-tab')">👨‍👩‍👧 Tutor / Acudiente</button>
            <button class="tab-btn" onclick="switchTab(this,'tabDatosMedicos','alumno-tab')">🏥 Datos Médicos</button>
          </div>
          
          <div id="tabDatosPersonales" class="tab-content alumno-tab active">
            <div style="display:flex;gap:20px;align-items:flex-start;margin-bottom:20px">
              <div>
                <label style="font-size:0.75rem;color:var(--muted);display:block;margin-bottom:6px">FOTO</label>
                <div class="photo-preview" id="photoPreview" onclick="document.getElementById('fotoInput').click()">
                  <span style="font-size:2rem">📷</span>
                  <span style="font-size:0.7rem;color:var(--muted)">Clic para subir</span>
                </div>
                <input type="file" id="fotoInput" accept="image/*" style="display:none" onchange="previewFoto(this)">
              </div>
              <div class="form-grid" style="flex:1">
                <div class="form-group"><label>Nombres *</label><input type="text" id="aNombres" placeholder="Nombres completos"></div>
                <div class="form-group"><label>Apellidos *</label><input type="text" id="aApellidos" placeholder="Apellidos completos"></div>
                <div class="form-group"><label>Num Carnet/ Pasaporte</label><input type="text" id="aCedula" placeholder="Número de documento"></div>
                <div class="form-group"><label>Fecha de Nacimiento</label><input type="date" id="aFechaNac"></div>
                <div class="form-group"><label>Lugar de Nacimiento</label><input type="text" id="aLugarNac" placeholder="Ciudad, País"></div>
                <div class="form-group"><label>Género</label>
                  <select id="aGenero">
                    <option value="">Seleccionar...</option>
                    <option value="Masculino">Masculino</option>
                    <option value="Femenino">Femenino</option>
                  </select>
                </div>
              </div>
            </div>
            <div class="form-grid">
              <div class="form-group" style="grid-column:1/-1"><label>Dirección</label><input type="text" id="aDireccion" placeholder="Dirección completa"></div>
              <div class="form-group"><label>Teléfono</label><input type="text" id="aTelefono" placeholder="Número de teléfono"></div>
              <div class="form-group"><label>Correo Electrónico</label><input type="email" id="aEmail" placeholder="correo@ejemplo.com"></div>
            </div>
          </div>
          
          <div id="tabDatosTutor" class="tab-content alumno-tab">
            <div class="form-grid">
              <div class="form-group"><label>Nombre del Tutor *</label><input type="text" id="tNombre" placeholder="Nombre completo"></div>
              <div class="form-group"><label>Relación</label>
                <select id="tRelacion">
                  <option value="">Seleccionar...</option>
                  <option>Padre</option><option>Madre</option><option>Abuelo/a</option>
                  <option>Tío/a</option><option>Hermano/a</option><option>Tutor Legal</option><option>Otro</option>
                </select>
              </div>
              <div class="form-group"><label>DIP del Tutor</label><input type="text" id="tCedula" placeholder="Número de documento"></div>
              <div class="form-group"><label>Teléfono</label><input type="text" id="tTelefono" placeholder="Teléfono de contacto"></div>
              <div class="form-group"><label>Correo Electrónico</label><input type="email" id="tEmail" placeholder="correo@ejemplo.com"></div>
              <div class="form-group"><label>Lugar de Trabajo</label><input type="text" id="tTrabajo" placeholder="Empresa / Institución"></div>
              <div class="form-group" style="grid-column:1/-1"><label>Dirección del Tutor</label><input type="text" id="tDireccion" placeholder="Dirección completa"></div>
            </div>
          </div>
          
          <div id="tabDatosMedicos" class="tab-content alumno-tab">
            <div class="form-grid">
              <div class="form-group"><label>Tipo de Sangre</label>
                <select id="aSangre">
                  <option value="">Desconocido</option>
                  <option>A+</option><option>A-</option><option>B+</option><option>B-</option>
                  <option>AB+</option><option>AB-</option><option>O+</option><option>O-</option>
                </select>
              </div>
              <div class="form-group"><label>Alergias</label><input type="text" id="aAlergias" placeholder="Ej: Penicilina, mariscos..."></div>
              <div class="form-group" style="grid-column:1/-1">
                <label>Condición Médica / Observaciones</label>
                <textarea id="aCondicion" rows="3" placeholder="Enfermedades crónicas, medicamentos, necesidades especiales..."></textarea>
              </div>
              <div class="form-group" style="grid-column:1/-1">
                <label>Notas Adicionales</label>
                <textarea id="aNotas" rows="3" placeholder="Cualquier información adicional relevante..."></textarea>
              </div>
            </div>
          </div>
        </div>
        <div class="modal-footer">
          <button class="btn btn-outline" onclick="closeModal('modalAlumno')">Cancelar</button>
          <button class="btn btn-gold" onclick="guardarAlumno()">💾 Guardar Alumno</button>
        </div>
      </div>
    </div>
    
    <!-- Modal Ficha Alumno -->
    <div class="modal-overlay" id="modalFicha">
      <div class="modal modal-lg">
        <div class="modal-header">
          <h3>Ficha del Alumno</h3>
          <div style="display:flex;gap:8px">
            <button class="btn btn-sm btn-outline no-print" onclick="imprimirFicha()">🖨️ Imprimir</button>
            <button class="btn-close" onclick="closeModal('modalFicha')">✕</button>
          </div>
        </div>
        <div class="modal-body" id="fichaContent">Cargando...</div>
      </div>
    </div>
  `;

  await cargarAlumnos();
}

async function cargarAlumnos() {
  try {
    alumnosList = await API.get('/api/alumnos/');
    renderTablaAlumnos(alumnosList);
  } catch (e) {
    document.getElementById('tablaAlumnos').innerHTML = `<div class="empty-state"><div class="icon">⚠️</div><h3>${e.message}</h3></div>`;
  }
}

function renderTablaAlumnos(lista) {
  const el = document.getElementById('tablaAlumnos');
  if (!lista.length) {
    el.innerHTML = '<div class="empty-state"><div class="icon">🎓</div><h3>No hay alumnos registrados</h3><p>Haz clic en "Nuevo Alumno" para registrar el primero</p></div>';
    return;
  }
  el.innerHTML = `
    <div class="table-wrap">
      <table>
        <thead><tr><th>#</th><th>Alumno</th><th>a</th><th>Aula / Grado</th><th>Tutor</th><th>Estado</th><th class="no-print">Acciones</th></tr></thead>
        <tbody>
          ${lista.map((a, i) => `
            <tr>
              <td style="color:var(--muted);font-size:0.8rem">${i + 1}</td>
              <td>
                <div style="display:flex;align-items:center;gap:10px">
                  ${a.foto
      ? `<img src="/uploads/${a.foto}" style="width:34px;height:34px;border-radius:50%;object-fit:cover;flex-shrink:0">`
      : `<div style="width:34px;height:34px;border-radius:50%;background:linear-gradient(135deg,var(--navy),var(--navy-light));display:flex;align-items:center;justify-content:center;color:#fff;font-weight:600;font-size:0.8rem;flex-shrink:0">${escHtml(a.apellidos[0] || '?')}</div>`
    }
                  <div>
                    <div style="font-weight:500">${escHtml(a.apellidos)}, ${escHtml(a.nombres)}</div>
                    <div style="font-size:0.75rem;color:var(--muted)">${a.fecha_nacimiento ? formatDate(a.fecha_nacimiento) : 'Sin fecha'}</div>
                  </div>
                </div>
              </td>
              <td>${escHtml(a.cedula || '—')}</td>
              <td>${a.aula_nombre ? `<span class="badge badge-gold">${escHtml(a.aula_nombre)}</span><br><span style="font-size:0.75rem;color:var(--muted)">${escHtml(a.grado_nombre || '')}</span>` : '<span class="badge badge-gray">Sin asignar</span>'}</td>
              <td style="font-size:0.85rem">${escHtml(a.tutor_nombre || '—')}</td>
              <td><span class="badge ${a.activo ? 'badge-green' : 'badge-red'}">${a.activo ? 'Activo' : 'Inactivo'}</span></td>
              <td class="no-print">
                <div style="display:flex;gap:6px">
                  <button class="btn btn-sm btn-outline" onclick="verFicha(${a.id})" title="Ver ficha">👁️</button>
                  <button class="btn btn-sm btn-outline" onclick="editarAlumno(${a.id})" title="Editar">✏️</button>
                  <button class="btn btn-sm btn-outline" onclick="loadModule('matriculas')" title="Matrícula">📋</button>
                </div>
              </td>
            </tr>`).join('')}
        </tbody>
      </table>
    </div>
    <div style="padding:12px 0;color:var(--muted);font-size:0.82rem;text-align:right">
      Total: <strong>${lista.length}</strong> alumno(s)
    </div>
  `;
}

function filtrarAlumnos() {
  const q = document.getElementById('searchAlumno').value.toLowerCase();
  const filtrados = alumnosList.filter(a =>
    (a.nombres + ' ' + a.apellidos).toLowerCase().includes(q) ||
    (a.cedula || '').toLowerCase().includes(q)
  );
  renderTablaAlumnos(filtrados);
}

function openModalNuevoAlumno() {
  alumnoSeleccionado = null;
  document.getElementById('tituloModalAlumno').textContent = 'Nuevo Alumno';
  ['aNombres', 'aApellidos', 'aCedula', 'aFechaNac', 'aLugarNac', 'aDireccion', 'aTelefono', 'aEmail',
    'tNombre', 'tCedula', 'tTelefono', 'tEmail', 'tDireccion', 'tTrabajo', 'aAlergias', 'aCondicion', 'aNotas']
    .forEach(id => { const el = document.getElementById(id); if (el) el.value = ''; });
  ['aGenero', 'tRelacion', 'aSangre'].forEach(id => { const el = document.getElementById(id); if (el) el.value = ''; });
  document.getElementById('photoPreview').innerHTML = '<span style="font-size:2rem">📷</span><span style="font-size:0.7rem;color:var(--muted)">Clic para subir</span>';
  openModal('modalAlumno');
}

function previewFoto(input) {
  if (input.files && input.files[0]) {
    const reader = new FileReader();
    reader.onload = e => {
      document.getElementById('photoPreview').innerHTML = `<img src="${e.target.result}" alt="Foto">`;
    };
    reader.readAsDataURL(input.files[0]);
  }
}

async function guardarAlumno() {
  const nombres = document.getElementById('aNombres').value.trim();
  const apellidos = document.getElementById('aApellidos').value.trim();
  if (!nombres || !apellidos) { toast('Nombres y apellidos son obligatorios', 'error'); return; }

  const data = {
    nombres, apellidos,
    cedula: document.getElementById('aCedula').value,
    fecha_nacimiento: document.getElementById('aFechaNac').value,
    lugar_nacimiento: document.getElementById('aLugarNac').value,
    genero: document.getElementById('aGenero').value,
    direccion: document.getElementById('aDireccion').value,
    telefono: document.getElementById('aTelefono').value,
    email: document.getElementById('aEmail').value,
    tutor_nombre: document.getElementById('tNombre').value,
    tutor_relacion: document.getElementById('tRelacion').value,
    tutor_cedula: document.getElementById('tCedula').value,
    tutor_telefono: document.getElementById('tTelefono').value,
    tutor_email: document.getElementById('tEmail').value,
    tutor_direccion: document.getElementById('tDireccion').value,
    tutor_trabajo: document.getElementById('tTrabajo').value,
    tipo_sangre: document.getElementById('aSangre').value,
    alergias: document.getElementById('aAlergias').value,
    condicion_medica: document.getElementById('aCondicion').value,
    notas: document.getElementById('aNotas').value,
  };

  try {
    let alumnoId;
    if (alumnoSeleccionado) {
      await API.put(`/api/alumnos/${alumnoSeleccionado}`, data);
      alumnoId = alumnoSeleccionado;
      toast('Alumno actualizado correctamente');
    } else {
      const res = await API.post('/api/alumnos/', data);
      alumnoId = res.id;
      toast('Alumno registrado correctamente');
    }

    // Upload photo if selected
    const fotoInput = document.getElementById('fotoInput');
    if (fotoInput.files && fotoInput.files[0]) {
      const fd = new FormData();
      fd.append('file', fotoInput.files[0]);
      await API.upload(`/api/alumnos/${alumnoId}/foto`, fd);
    }

    closeModal('modalAlumno');
    await cargarAlumnos();
  } catch (e) {
    toast(e.message, 'error');
  }
}

async function editarAlumno(id) {
  alumnoSeleccionado = id;
  document.getElementById('tituloModalAlumno').textContent = 'Editar Alumno';
  try {
    const a = await API.get(`/api/alumnos/${id}`);
    const fields = {
      aNombres: a.nombres, aApellidos: a.apellidos, aCedula: a.cedula,
      aFechaNac: a.fecha_nacimiento, aLugarNac: a.lugar_nacimiento,
      aGenero: a.genero, aDireccion: a.direccion, aTelefono: a.telefono, aEmail: a.email,
      tNombre: a.tutor_nombre, tRelacion: a.tutor_relacion, tCedula: a.tutor_cedula,
      tTelefono: a.tutor_telefono, tEmail: a.tutor_email,
      tDireccion: a.tutor_direccion, tTrabajo: a.tutor_trabajo,
      aSangre: a.tipo_sangre, aAlergias: a.alergias,
      aCondicion: a.condicion_medica, aNotas: a.notas,
    };
    Object.entries(fields).forEach(([k, v]) => {
      const el = document.getElementById(k);
      if (el) el.value = v || '';
    });
    openModal('modalAlumno');
  } catch (e) { toast(e.message, 'error'); }
}

async function verFicha(id) {
  openModal('modalFicha');
  document.getElementById('fichaContent').innerHTML = '<div class="loading"><div class="spin"></div> Cargando ficha...</div>';
  try {
    const a = await API.get(`/api/alumnos/${id}`);
    const historial = await API.get(`/api/alumnos/${id}/historial`);

    document.getElementById('fichaContent').innerHTML = `
      <div id="printFicha">
        <div style="display:flex;align-items:flex-start;gap:24px;margin-bottom:28px">
          ${a.foto
        ? `<img src="/uploads/${a.foto}" style="width:90px;height:110px;border-radius:10px;object-fit:cover">`
        : `<div style="width:90px;height:110px;border-radius:10px;background:linear-gradient(135deg,var(--navy),var(--navy-light));display:flex;align-items:center;justify-content:center;font-size:2.5rem;color:#fff;font-family:'Playfair Display',serif">${escHtml(a.apellidos[0])}</div>`
      }
          <div style="flex:1">
            <h2 style="font-family:'Playfair Display',serif;font-size:1.4rem;margin-bottom:4px">${escHtml(a.nombres)} ${escHtml(a.apellidos)}</h2>
            ${a.matriculas.length ? `<span class="badge badge-gold">${escHtml(a.matriculas[0]?.grado || '')} — ${escHtml(a.matriculas[0]?.aula || '')}</span>` : '<span class="badge badge-gray">Sin matrícula activa</span>'}
            <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:12px">
              <div style="font-size:0.85rem"><span style="color:var(--muted)">Num Carnet:</span> <strong>${escHtml(a.cedula || '—')}</strong></div>
              <div style="font-size:0.85rem"><span style="color:var(--muted)">Nacimiento:</span> <strong>${formatDate(a.fecha_nacimiento)}</strong></div>
              <div style="font-size:0.85rem"><span style="color:var(--muted)">Género:</span> <strong>${escHtml(a.genero || '—')}</strong></div>
              <div style="font-size:0.85rem"><span style="color:var(--muted)">Tipo Sangre:</span> <strong>${escHtml(a.tipo_sangre || '—')}</strong></div>
            </div>
          </div>
        </div>
        
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:16px;margin-bottom:20px">
          <div class="card" style="padding:16px">
            <div style="font-size:0.75rem;font-weight:600;color:var(--muted);text-transform:uppercase;letter-spacing:1px;margin-bottom:10px">Tutor / Acudiente</div>
            <div style="font-weight:500;margin-bottom:4px">${escHtml(a.tutor_nombre || '—')}</div>
            <div style="font-size:0.83rem;color:var(--muted)">${escHtml(a.tutor_relacion || '')}</div>
            <div style="font-size:0.83rem;margin-top:6px">📞 ${escHtml(a.tutor_telefono || '—')}</div>
            <div style="font-size:0.83rem">✉️ ${escHtml(a.tutor_email || '—')}</div>
          </div>
          <div class="card" style="padding:16px">
            <div style="font-size:0.75rem;font-weight:600;color:var(--muted);text-transform:uppercase;letter-spacing:1px;margin-bottom:10px">Datos Médicos</div>
            <div style="font-size:0.85rem"><strong>Alergias:</strong> ${escHtml(a.alergias || 'Ninguna')}</div>
            <div style="font-size:0.85rem;margin-top:4px"><strong>Condición:</strong> ${escHtml(a.condicion_medica || 'Sin condición especial')}</div>
          </div>
        </div>
        
        ${historial.length ? `
        <div class="card">
          <div style="padding:14px 18px;border-bottom:1px solid var(--border);font-family:'Playfair Display',serif">Historial Académico</div>
          <div style="padding:16px">
            <table style="width:100%;border-collapse:collapse">
              <thead><tr style="background:#f8fafc">
                <th style="text-align:left;padding:8px 12px;font-size:0.75rem;color:var(--muted);text-transform:uppercase">Año</th>
                <th style="text-align:left;padding:8px 12px;font-size:0.75rem;color:var(--muted);text-transform:uppercase">Materia</th>
                <th style="text-align:center;padding:8px 12px;font-size:0.75rem;color:var(--muted);text-transform:uppercase">T1</th>
                <th style="text-align:center;padding:8px 12px;font-size:0.75rem;color:var(--muted);text-transform:uppercase">T2</th>
                <th style="text-align:center;padding:8px 12px;font-size:0.75rem;color:var(--muted);text-transform:uppercase">T3</th>
              </tr></thead>
              <tbody>
                ${(() => {
          const byMateria = {};
          historial.forEach(n => {
            const key = `${n.anio}|${n.materia}`;
            if (!byMateria[key]) byMateria[key] = { anio: n.anio, materia: n.materia, notas: {} };
            byMateria[key].notas[n.trimestre] = n.nota;
          });
          return Object.values(byMateria).map(m => `
                    <tr style="border-bottom:1px solid var(--border)">
                      <td style="padding:8px 12px;font-size:0.83rem">${escHtml(m.anio || '—')}</td>
                      <td style="padding:8px 12px;font-size:0.83rem;font-weight:500">${escHtml(m.materia || '—')}</td>
                      <td style="padding:8px 12px;text-align:center;font-size:0.83rem">${m.notas[1] != null ? `<strong>${m.notas[1]}</strong>` : '—'}</td>
                      <td style="padding:8px 12px;text-align:center;font-size:0.83rem">${m.notas[2] != null ? `<strong>${m.notas[2]}</strong>` : '—'}</td>
                      <td style="padding:8px 12px;text-align:center;font-size:0.83rem">${m.notas[3] != null ? `<strong>${m.notas[3]}</strong>` : '—'}</td>
                    </tr>`).join('');
        })()}
              </tbody>
            </table>
          </div>
        </div>` : ''}
      </div>
    `;
  } catch (e) { document.getElementById('fichaContent').innerHTML = `<p style="color:red">${e.message}</p>`; }
}

function imprimirFicha() {
  const content = document.getElementById('printFicha').innerHTML;
  const w = window.open('', '_blank');
  w.document.write(`<!DOCTYPE html><html><head><title>Ficha Alumno — Colegio Santo Ángel</title>
    <link href="https://fonts.googleapis.com/css2?family=Playfair+Display:wght@600;700&family=DM+Sans:wght@400;500&display=swap" rel="stylesheet">
    <style>
      body{font-family:'DM Sans',sans-serif;padding:30px;color:#1a2740;max-width:800px;margin:0 auto}
      .card{border:1px solid #e2e8f0;border-radius:8px;padding:12px;margin-bottom:12px}
      .badge{display:inline-block;padding:2px 8px;border-radius:10px;font-size:0.72rem;font-weight:600;background:#f1f5f9;color:#6b7c99}
      .badge-gold{background:rgba(201,168,76,0.15);color:#c9a84c}
      .badge-gray{background:#f1f5f9;color:#6b7c99}
      table{width:100%;border-collapse:collapse}
      th,td{padding:6px 10px;text-align:left;font-size:0.82rem}
      thead{background:#f8fafc}
      h2{font-family:'Playfair Display',serif}
      @media print{body{padding:15px}}
    </style>
    </head><body>
    <div style="text-align:center;margin-bottom:20px;border-bottom:2px solid #c9a84c;padding-bottom:14px">
      <img src="/static/img/logo.png" style="height:60px;object-fit:contain;margin-bottom:6px">
      <h1 style="font-family:'Playfair Display',serif;font-size:1.4rem;margin:4px 0">Colegio Santo Ángel</h1>
      <p style="font-size:0.8rem;color:#6b7c99;letter-spacing:2px;text-transform:uppercase">Ficha del Alumno</p>
    </div>
    ${content}
    <div style="margin-top:40px;text-align:right;font-size:0.75rem;color:#999">Impreso el ${new Date().toLocaleDateString('es-ES')}</div>
    </body></html>`);
  w.document.close();
  setTimeout(() => w.print(), 800);
}

function imprimirListaAlumnos() {
  const w = window.open('', '_blank');
  w.document.write(`<!DOCTYPE html><html><head><title>Lista de Alumnos — Colegio Santo Ángel</title>
    <link href="https://fonts.googleapis.com/css2?family=Playfair+Display:wght@600&family=DM+Sans:wght@400;500&display=swap" rel="stylesheet">
    <style>
      body{font-family:'DM Sans',sans-serif;padding:30px;color:#1a2740}
      table{width:100%;border-collapse:collapse;margin-top:20px}
      th{background:#0f2744;color:#fff;padding:8px 12px;font-size:0.8rem;text-align:left}
      td{padding:8px 12px;font-size:0.82rem;border-bottom:1px solid #e2e8f0}
      tr:nth-child(even)td{background:#f8fafc}
    </style></head><body>
    <div style="text-align:center;margin-bottom:20px;border-bottom:2px solid #c9a84c;padding-bottom:14px">
      <h1 style="font-family:'Playfair Display',serif;font-size:1.4rem">Colegio Santo Ángel</h1>
      <p style="font-size:0.8rem;color:#6b7c99;letter-spacing:2px;text-transform:uppercase">Lista General de Alumnos</p>
    </div>
    <table>
      <thead><tr><th>#</th><th>Apellidos</th><th>Nombres</th><th>Num Carnet</th><th>Aula</th><th>Tutor</th><th>Teléfono Tutor</th></tr></thead>
      <tbody>
        ${alumnosList.map((a, i) => `<tr>
          <td>${i + 1}</td><td>${escHtml(a.apellidos)}</td><td>${escHtml(a.nombres)}</td>
          <td>${escHtml(a.cedula || '—')}</td><td>${escHtml(a.aula_nombre || '—')}</td>
          <td>${escHtml(a.tutor_nombre || '—')}</td><td>${escHtml(a.tutor_telefono || '—')}</td>
        </tr>`).join('')}
      </tbody>
    </table>
    <div style="margin-top:20px;font-size:0.75rem;color:#999;text-align:right">
      Total: ${alumnosList.length} alumno(s) — Impreso el ${new Date().toLocaleDateString('es-ES')}
    </div>
    </body></html>`);
  w.document.close();
  setTimeout(() => w.print(), 600);
}
