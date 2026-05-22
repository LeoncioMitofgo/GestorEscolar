async function renderAulas() {
  const content = document.getElementById('content');
  content.innerHTML = `<div class="loading"><div class="spin"></div> Cargando aulas...</div>`;
  try {
    const [aulas, grados, anios, profesores] = await Promise.all([
      API.get('/api/aulas/'),
      API.get('/api/aulas/grados'),
      API.get('/api/aulas/anios'),
      API.get('/api/profesores/')
    ]);

    content.innerHTML = `
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:20px;margin-bottom:20px">
        <div class="card">
          <div class="card-header">
            <span class="card-title">Aulas / Secciones</span>
            <button class="btn btn-gold btn-sm" onclick="openModalNuevaAula(${JSON.stringify(grados).replace(/"/g,'&quot;')},${JSON.stringify(anios).replace(/"/g,'&quot;')})">➕ Nueva Aula</button>
          </div>
          <div class="card-body" id="listaAulas">
            ${aulas.length === 0
              ? '<div class="empty-state"><div class="icon">🏫</div><h3>Sin aulas registradas</h3></div>'
              : `<div class="table-wrap"><table>
                  <thead>
                    <tr>
                      <th>Aula</th>
                      <th>Alumnos</th>
                      <th>Cap.</th>
                      <th class="no-print">Acc.</th>
                    </tr>
                  </thead>
                  <tbody>
                    ${aulas.map(a => `<tr>
                      <td><strong>${escHtml(a.nombre)}</strong><br><span style="font-size:0.72rem;color:var(--muted)">${escHtml(a.nivel||'')}</span></td>
                      <td><strong>${a.total_alumnos||0}</strong></td>
                      <td style="color:var(--muted)">${a.capacidad}</td>
                      <td class="no-print">
                        <div style="display:flex;gap:4px">
                          <button class="btn btn-sm btn-outline" onclick="verAlumnosAula(${a.id},'${escHtml(a.nombre)}')" title="Ver alumnos">👥</button>
                          <button class="btn btn-sm btn-outline" onclick="editarAula(${a.id},'${escHtml(a.nombre)}',${a.capacidad},${a.grado_id||'null'},${a.anio_escolar_id||'null'},'${escHtml(a.codigo||'')}',${JSON.stringify(grados).replace(/"/g,'&quot;')},${JSON.stringify(anios).replace(/"/g,'&quot;')})" title="Editar">✏️</button>
                        </div>
                      </td>
                    </tr>`).join('')}
                  </tbody>
                </table></div>`}
          </div>
        </div>

        <div class="card">
          <div class="card-header">
            <span class="card-title">Materias Registradas</span>
            <button class="btn btn-primary btn-sm" onclick="openModalNuevaMateria(${JSON.stringify(grados).replace(/"/g,'&quot;')},${JSON.stringify(profesores).replace(/"/g,'&quot;')})">➕ Nueva Materia</button>
          </div>
          <div class="card-body" id="listaMaterias">
            <div class="loading"><div class="spin"></div></div>
          </div>
        </div>
      </div>

      <!-- Años Escolares -->
      <div class="card">
        <div class="card-header">
          <span class="card-title">Años Escolares</span>
          <button class="btn btn-outline btn-sm" onclick="openModalNuevoAnio()">➕ Nuevo Año</button>
        </div>
        <div class="card-body">
          <div style="display:flex;gap:12px;flex-wrap:wrap">
            ${anios.map(a => `
              <div style="padding:14px 20px;border-radius:10px;border:1px solid ${a.activo?'var(--gold)':'var(--border)'};background:${a.activo?'var(--gold-pale)':'#f8fafc'};min-width:160px">
                <div style="font-weight:600;font-size:1rem">${escHtml(a.nombre)}</div>
                <div style="font-size:0.78rem;color:var(--muted);margin-top:2px">${formatDate(a.fecha_inicio)} — ${formatDate(a.fecha_fin)}</div>
                ${a.activo
                  ? '<div style="margin-top:6px"><span class="badge badge-gold">Año Activo</span></div>'
                  : `<button class="btn btn-sm btn-outline" style="margin-top:6px;font-size:0.75rem" onclick="activarAnio(${a.id})">Activar</button>`}
              </div>`).join('')}
          </div>
        </div>
      </div>

      <!-- Modal Aula -->
      <div class="modal-overlay" id="modalAula">
        <div class="modal" style="max-width:480px">
          <div class="modal-header">
            <h3 id="tituloAula">Nueva Aula</h3>
            <button class="btn-close" onclick="closeModal('modalAula')">✕</button>
          </div>
          <div class="modal-body" id="formAulaBody"></div>
          <div class="modal-footer">
            <button class="btn btn-outline" onclick="closeModal('modalAula')">Cancelar</button>
            <button class="btn btn-gold" onclick="guardarAula()">💾 Guardar</button>
          </div>
        </div>
      </div>

      <!-- Modal Materia -->
      <div class="modal-overlay" id="modalMateria">
        <div class="modal" style="max-width:480px">
          <div class="modal-header">
            <h3>Nueva Materia</h3>
            <button class="btn-close" onclick="closeModal('modalMateria')">✕</button>
          </div>
          <div class="modal-body" id="formMateriaBody"></div>
          <div class="modal-footer">
            <button class="btn btn-outline" onclick="closeModal('modalMateria')">Cancelar</button>
            <button class="btn btn-gold" onclick="guardarMateria()">💾 Guardar</button>
          </div>
        </div>
      </div>

      <!-- Modal Alumnos del Aula -->
      <div class="modal-overlay" id="modalAlumnosAula">
        <div class="modal modal-lg">
          <div class="modal-header">
            <h3 id="tituloAlumnosAula">Alumnos del Aula</h3>
            <div style="display:flex;gap:8px">
  <button class="btn btn-sm btn-outline no-print" onclick="imprimirListaAula()">🖨️ Asistencia</button>
  <button class="btn btn-sm btn-outline no-print" onclick="imprimirFichaNotas()">📝 Ficha Notas</button>
  <button class="btn-close" onclick="closeModal('modalAlumnosAula')">✕</button>
</div>
          </div>
          <div class="modal-body" id="listaAlumnosAula"></div>
        </div>
      </div>

      <!-- Modal Nuevo Año -->
      <div class="modal-overlay" id="modalAnio">
        <div class="modal" style="max-width:420px">
          <div class="modal-header">
            <h3>Nuevo Año Escolar</h3>
            <button class="btn-close" onclick="closeModal('modalAnio')">✕</button>
          </div>
          <div class="modal-body">
            <div class="form-grid">
              <div class="form-group" style="grid-column:1/-1"><label>Nombre *</label><input type="text" id="anioNombre" placeholder="Ej: 2025-2026"></div>
              <div class="form-group"><label>Fecha Inicio</label><input type="date" id="anioInicio"></div>
              <div class="form-group"><label>Fecha Fin</label><input type="date" id="anioFin"></div>
            </div>
          </div>
          <div class="modal-footer">
            <button class="btn btn-outline" onclick="closeModal('modalAnio')">Cancelar</button>
            <button class="btn btn-gold" onclick="guardarAnio()">💾 Guardar</button>
          </div>
        </div>
      </div>
    `;
    await cargarMaterias();
  } catch(e) {
    content.innerHTML = `<div class="empty-state"><div class="icon">⚠️</div><h3>${e.message}</h3></div>`;
  }
}

async function cargarMaterias() {
  try {
    const materias = await API.get('/api/notas/materias');
    document.getElementById('listaMaterias').innerHTML = materias.length === 0
      ? '<div class="empty-state"><div class="icon">📚</div><h3>Sin materias registradas</h3></div>'
      : `<div class="table-wrap"><table>
          <thead><tr><th>Materia</th><th>Grado</th><th>Profesor</th></tr></thead>
          <tbody>
            ${materias.map(m => `<tr>
              <td><strong>${escHtml(m.nombre)}</strong></td>
              <td style="font-size:0.82rem">${escHtml(m.grado||'—')}</td>
              <td style="font-size:0.82rem">${escHtml(m.profesor||'—')}</td>
            </tr>`).join('')}
          </tbody>
        </table></div>`;
  } catch(e) {}
}

let aulaModoEdicion = null;

function openModalNuevaAula(grados, anios) {
  aulaModoEdicion = null;
  document.getElementById('tituloAula').textContent = 'Nueva Aula';
  renderFormAula(grados, anios, {});
  openModal('modalAula');
}

function editarAula(id, nombre, capacidad, gradoId, anioId, codigo, grados, anios) {
  aulaModoEdicion = id;
  document.getElementById('tituloAula').textContent = 'Editar Aula';
  renderFormAula(grados, anios, { id, nombre, capacidad, grado_id: gradoId, anio_escolar_id: anioId, codigo });
  openModal('modalAula');
}

function renderFormAula(grados, anios, data) {
  document.getElementById('formAulaBody').innerHTML = `
    <div class="form-grid">
      <div class="form-group">
        <label>Nombre del Aula *</label>
        <input type="text" id="aulaNombre" placeholder="Ej: Primero ESBA A" value="${escHtml(data.nombre||'')}">
      </div>
      <div class="form-group">
        <label>Código de Aula *</label>
        <input type="text" id="aulaCodigo" placeholder="Ej: 1EA, 3PA..." value="${escHtml(data.codigo||'')}" style="text-transform:uppercase" maxlength="6">
        <span style="font-size:0.75rem;color:var(--muted)">Usado en el carnet: SA-<strong>1EA</strong>-0045</span>
      </div>
      <div class="form-group">
        <label>Grado</label>
        <select id="aulaGrado">
          <option value="">Sin grado</option>
          ${grados.map(g => `<option value="${g.id}" ${data.grado_id==g.id?'selected':''}>${escHtml(g.nombre)} (${escHtml(g.nivel||'')})</option>`).join('')}
        </select>
      </div>
      <div class="form-group">
        <label>Año Escolar</label>
        <select id="aulaAnio">
          <option value="">Sin año</option>
          ${anios.map(a => `<option value="${a.id}" ${data.anio_escolar_id==a.id||a.activo?'selected':''}>${escHtml(a.nombre)}</option>`).join('')}
        </select>
      </div>
      <div class="form-group">
        <label>Capacidad</label>
        <input type="number" id="aulaCapacidad" min="1" value="${data.capacidad||30}">
      </div>
    </div>
  `;
}

async function guardarAula() {
  const nombre = document.getElementById('aulaNombre').value.trim();
  const codigo = document.getElementById('aulaCodigo').value.trim().toUpperCase();
  if(!nombre) { toast('El nombre del aula es obligatorio','error'); return; }
  if(!codigo) { toast('El código del aula es obligatorio','error'); return; }
  const data = {
    nombre, codigo,
    capacidad: parseInt(document.getElementById('aulaCapacidad').value)||30,
    grado_id: document.getElementById('aulaGrado').value||null,
    anio_escolar_id: document.getElementById('aulaAnio').value||null,
  };
  try {
    if(aulaModoEdicion) {
      await API.put(`/api/aulas/${aulaModoEdicion}`, data);
      toast('Aula actualizada');
    } else {
      await API.post('/api/aulas/', data);
      toast('Aula creada');
    }
    closeModal('modalAula');
    renderAulas();
  } catch(e) { toast(e.message,'error'); }
}

let alumnosAulaData = [];
let nombreAulaActual = '';

async function verAlumnosAula(id, nombre) {
  nombreAulaActual = nombre;
  document.getElementById('tituloAlumnosAula').textContent = `Alumnos — ${nombre}`;
  document.getElementById('listaAlumnosAula').innerHTML = '<div class="loading"><div class="spin"></div></div>';
  openModal('modalAlumnosAula');
  try {
    alumnosAulaData = await API.get(`/api/aulas/${id}/alumnos`);
    document.getElementById('listaAlumnosAula').innerHTML = alumnosAulaData.length === 0
      ? '<div class="empty-state"><div class="icon">👥</div><h3>Sin alumnos en esta aula</h3></div>'
      : `<div class="table-wrap"><table>
          <thead>
            <tr>
              <th>#</th>
              <th>Apellidos y Nombres</th>
              <th>Num. Carnet</th>
              <th>Tipo Matrícula</th>
            </tr>
          </thead>
          <tbody>
            ${alumnosAulaData.map((a,i) => `<tr>
              <td style="color:var(--muted)">${i+1}</td>
              <td><strong>${escHtml(a.apellidos)}, ${escHtml(a.nombres)}</strong></td>
              <td style="font-family:monospace;font-size:0.82rem">${escHtml(a.numero_carnet||'—')}</td>
              <td><span class="badge ${a.tipo==='total'?'badge-green':'badge-gold'}">${escHtml(a.tipo||'—')}</span></td>
            </tr>`).join('')}
          </tbody>
        </table></div>
        <div style="padding:10px 0;color:var(--muted);font-size:0.82rem;text-align:right">
          Total: <strong>${alumnosAulaData.length}</strong> alumno(s)
        </div>`;
  } catch(e) {
    document.getElementById('listaAlumnosAula').innerHTML = `<p style="color:red">${e.message}</p>`;
  }
}

function imprimirListaAula() {
  const mesAnio = prompt("Introduce el mes y año (Ej: Enero 2025):",
    new Date().toLocaleDateString('es-ES', {month:'long', year:'numeric'}));
  if(!mesAnio) return;

  const meses = {
    'enero':0,'febrero':1,'marzo':2,'abril':3,'mayo':4,'junio':5,
    'julio':6,'agosto':7,'septiembre':8,'octubre':9,'noviembre':10,'diciembre':11
  };
  const partes = mesAnio.toLowerCase().trim().split(/\s+/);
  const mesNum = meses[partes[0]];
  const anio = parseInt(partes[1]) || new Date().getFullYear();

  let diasHabiles = [];
  if(mesNum !== undefined) {
    const diasCortos = {1:'L',2:'M',3:'X',4:'J',5:'V'};
    const totalDias = new Date(anio, mesNum+1, 0).getDate();
    for(let d=1; d<=totalDias; d++) {
      const dSem = new Date(anio, mesNum, d).getDay();
      if(dSem>=1 && dSem<=5) diasHabiles.push({ num:d, inicial:diasCortos[dSem] });
    }
  }
  if(!diasHabiles.length) {
    for(let i=1; i<=23; i++) diasHabiles.push({ num:i, inicial:'' });
  }

  const cellStyle = `width:18px;min-width:18px;max-width:18px;height:22px;border:1px solid #ccc;padding:0;`;
  const filas = alumnosAulaData.map((a,i) => `
    <tr>
      <td style="padding:4px 6px;text-align:center;border:1px solid #ddd;font-size:0.75rem;color:#666">${i+1}</td>
      <td style="padding:4px 8px;border:1px solid #ddd;font-size:0.78rem;white-space:nowrap">${escHtml(a.apellidos)}</td>
      <td style="padding:4px 8px;border:1px solid #ddd;font-size:0.78rem;white-space:nowrap">${escHtml(a.nombres)}</td>
      <td style="padding:4px 8px;border:1px solid #ddd;font-size:0.72rem;font-family:monospace;text-align:center">${escHtml(a.numero_carnet||'—')}</td>
      ${diasHabiles.map(()=>`<td style="${cellStyle}"></td>`).join('')}
    </tr>`).join('');

  const w = window.open('','_blank');
  w.document.write(`<!DOCTYPE html><html><head>
    <title>Asistencia — ${nombreAulaActual} — ${mesAnio}</title>
    <link href="https://fonts.googleapis.com/css2?family=Playfair+Display:wght@600;700&family=DM+Sans:wght@400;500&display=swap" rel="stylesheet">
    <style>
      *{margin:0;padding:0;box-sizing:border-box}
      body{font-family:'DM Sans',sans-serif;padding:16px 20px;color:#1a2740}
      .header{display:flex;align-items:center;justify-content:space-between;border-bottom:2px solid #c9a84c;padding-bottom:10px;margin-bottom:14px}
      .header-left{display:flex;align-items:center;gap:12px}
      .header h1{font-family:'Playfair Display',serif;font-size:1.1rem;margin:0}
      .header p{font-size:0.72rem;color:#6b7c99;margin:2px 0 0;letter-spacing:1px;text-transform:uppercase}
      .meta{display:flex;gap:24px;margin-bottom:12px;font-size:0.8rem}
      .meta span{color:#6b7c99;margin-right:4px}
      table{width:100%;border-collapse:collapse;table-layout:fixed}
      thead tr th{background:#0f2744;color:#fff;padding:6px 8px;font-size:0.72rem;text-align:left;white-space:nowrap}
      thead tr th.dh{background:#0f2744;color:#fff;width:18px;min-width:18px;padding:2px 0;text-align:center;vertical-align:bottom;font-size:0.55rem}
      tbody tr:nth-child(even) td{background:#f8fafc}
      .firmas{display:grid;grid-template-columns:1fr 1fr;gap:40px;margin-top:30px}
      .firma-box{text-align:center;border-top:1px solid #ccc;padding-top:6px;font-size:0.72rem;color:#6b7c99}
      .footer{margin-top:12px;display:flex;justify-content:space-between;font-size:0.7rem;color:#999}
      @page{size:A4 landscape;margin:12mm}
      @media print{body{padding:0}}
    </style>
  </head><body>
    <div class="header">
      <div class="header-left">
        <img src="/static/img/logo.png" style="height:40px;object-fit:contain">
        <div>
          <h1>Colegio Santo Angel</h1>
          <p>Control de Asistencia Mensual</p>
        </div>
      </div>
      <div style="text-align:right;font-size:0.8rem">
        <div style="font-weight:600;font-size:1rem;color:#c9a84c">${mesAnio.charAt(0).toUpperCase()+mesAnio.slice(1)}</div>
        <div style="color:#6b7c99;margin-top:2px">Impreso el ${new Date().toLocaleDateString('es-ES')}</div>
      </div>
    </div>
    <div class="meta">
      <div><span>Aula:</span><strong>${escHtml(nombreAulaActual)}</strong></div>
      <div><span>Total alumnos:</span><strong>${alumnosAulaData.length}</strong></div>
      <div><span>Dias habiles:</span><strong>${diasHabiles.length}</strong></div>
    </div>
    <table>
      <thead>
        <tr>
          <th style="width:28px;text-align:center">#</th>
          <th style="width:150px">Apellidos</th>
          <th style="width:130px">Nombres</th>
          <th style="width:90px;text-align:center">Num. Carnet</th>
          ${diasHabiles.map(d=>`
            <th class="dh">
              <div style="color:#c9a84c;font-weight:400">${d.inicial}</div>
              <div>${d.num}</div>
            </th>`).join('')}
        </tr>
      </thead>
      <tbody>${filas}</tbody>
    </table>
    <div class="firmas">
      <div class="firma-box">Firma del Profesor/a Tutor/a</div>
      <div class="firma-box">Firma del Director/a</div>
    </div>
    <div class="footer">
      <span>Colegio Santo Angel — Lista de Asistencia</span>
      <span>${escHtml(nombreAulaActual)} — ${mesAnio}</span>
    </div>
  </body></html>`);
  w.document.close();
  setTimeout(()=>w.print(), 800);
}

function openModalNuevaMateria(grados, profesores) {
  document.getElementById('formMateriaBody').innerHTML = `
    <div class="form-grid">
      <div class="form-group" style="grid-column:1/-1">
        <label>Nombre de la Materia *</label>
        <input type="text" id="materiaNombre" placeholder="Ej: Matematicas, Lengua...">
      </div>
      <div class="form-group">
        <label>Grado</label>
        <select id="materiaGrado">
          <option value="">Todos los grados</option>
          ${grados.map(g=>`<option value="${g.id}">${escHtml(g.nombre)}</option>`).join('')}
        </select>
      </div>
      <div class="form-group">
        <label>Profesor Asignado</label>
        <select id="materiaProfesor">
          <option value="">Sin asignar</option>
          ${profesores.map(p=>`<option value="${p.id}">${escHtml(p.apellidos)}, ${escHtml(p.nombres)}</option>`).join('')}
        </select>
      </div>
    </div>
  `;
  openModal('modalMateria');
}

async function guardarMateria() {
  const nombre = document.getElementById('materiaNombre').value.trim();
  if(!nombre) { toast('El nombre es obligatorio','error'); return; }
  try {
    await API.post('/api/notas/materias', {
      nombre,
      grado_id: document.getElementById('materiaGrado').value||null,
      profesor_id: document.getElementById('materiaProfesor').value||null,
    });
    toast('Materia creada');
    closeModal('modalMateria');
    cargarMaterias();
  } catch(e) { toast(e.message,'error'); }
}

function openModalNuevoAnio() { openModal('modalAnio'); }

async function guardarAnio() {
  const nombre = document.getElementById('anioNombre').value.trim();
  if(!nombre) { toast('El nombre es obligatorio','error'); return; }
  try {
    await API.post('/api/aulas/anios-crear', {
      nombre,
      fecha_inicio: document.getElementById('anioInicio').value,
      fecha_fin: document.getElementById('anioFin').value,
    });
    toast('Año escolar creado');
    closeModal('modalAnio');
    renderAulas();
  } catch(e) { toast('No se pudo crear: '+e.message,'error'); }
}

async function activarAnio(id) {
  try {
    await API.put(`/api/aulas/anios/${id}/activar`, {});
    toast('Año escolar activado');
    renderAulas();
  } catch(e) { toast(e.message,'error'); }
}

async function imprimirFichaNotas() {
  // Cargar materias disponibles
  let materias = [];
  try {
    materias = await API.get('/api/notas/materias');
  } catch(e) { toast('Error cargando materias','error'); return; }

  // Filtrar materias relevantes al aula actual
  const aulaActualId = alumnosAulaData.length ? alumnosAulaData[0].aula_id : null;

  // Crear modal de selección
  const overlay = document.createElement('div');
  overlay.className = 'modal-overlay open';
  overlay.innerHTML = `
    <div class="modal" style="max-width:420px">
      <div class="modal-header">
        <h3>Ficha de Notas del Profesor</h3>
        <button class="btn-close" onclick="this.closest('.modal-overlay').remove()">✕</button>
      </div>
      <div class="modal-body">
        <div class="form-grid">
          <div class="form-group" style="grid-column:1/-1">
            <label>Materia *</label>
            <select id="fichaMateria">
              <option value="">Seleccionar materia...</option>
              ${materias.map(m=>`<option value="${m.id}">${escHtml(m.nombre)} ${m.grado?'('+escHtml(m.grado)+')':''}</option>`).join('')}
            </select>
          </div>
          <div class="form-group" style="grid-column:1/-1">
            <label>Trimestre *</label>
            <select id="fichaTrimestre">
              <option value="1">1er Trimestre</option>
              <option value="2">2do Trimestre</option>
              <option value="3">3er Trimestre</option>
            </select>
          </div>
        </div>
      </div>
      <div class="modal-footer">
        <button class="btn btn-outline" onclick="this.closest('.modal-overlay').remove()">Cancelar</button>
        <button class="btn btn-gold" onclick="generarFichaNotas()">🖨️ Generar Ficha</button>
      </div>
    </div>
  `;
  document.body.appendChild(overlay);
}

function generarFichaNotas() {
  const materiaId = document.getElementById('fichaMateria').value;
  const trimestre = document.getElementById('fichaTrimestre').value;
  const materiaNombre = document.getElementById('fichaMateria').selectedOptions[0]?.text || '—';
  const trimestreNombre = ['','1er Trimestre','2do Trimestre','3er Trimestre'][trimestre];

  if(!materiaId) { toast('Selecciona una materia','error'); return; }

  // Cerrar modal de selección
  document.querySelector('.modal-overlay.open:last-child')?.remove();

  // Columnas: T1 T2 T3 E1 T4 T5 T6 E2 T7 T8 T9 E3 FINAL
  const columnas = [
    { label:'T1',  tipo:'trabajo' },
    { label:'T2',  tipo:'trabajo' },
    { label:'T3',  tipo:'trabajo' },
    { label:'E1',  tipo:'examen'  },
    { label:'T4',  tipo:'trabajo' },
    { label:'T5',  tipo:'trabajo' },
    { label:'T6',  tipo:'trabajo' },
    { label:'E2',  tipo:'examen'  },
    { label:'T7',  tipo:'trabajo' },
    { label:'T8',  tipo:'trabajo' },
    { label:'T9',  tipo:'trabajo' },
    { label:'E3',  tipo:'examen'  },
    { label:'FINAL', tipo:'final' },
  ];

  const headerCols = columnas.map(col => {
    if(col.tipo === 'examen') return `
      <th style="
        width:28px;text-align:center;padding:6px 2px;
        background:#0f2744;color:#c9a84c;
        font-size:0.68rem;font-weight:700;
        border-left:2px solid #c9a84c;
        border-right:2px solid #c9a84c;
      ">${col.label}</th>`;
    if(col.tipo === 'final') return `
      <th style="
        width:36px;text-align:center;padding:6px 4px;
        background:#c9a84c;color:#0f2744;
        font-size:0.68rem;font-weight:700;
      ">${col.label}</th>`;
    return `
      <th style="
        width:24px;text-align:center;padding:6px 2px;
        background:#1a3a5c;color:#fff;
        font-size:0.68rem;font-weight:400;
      ">${col.label}</th>`;
  }).join('');

  const filas = alumnosAulaData.map((a,i) => {
    const celdas = columnas.map(col => {
      if(col.tipo === 'examen') return `
        <td style="
          border:1px solid #999;border-left:2px solid #c9a84c;border-right:2px solid #c9a84c;
          height:22px;padding:0;background:#fffdf5;
        "></td>`;
      if(col.tipo === 'final') return `
        <td style="
          border:2px solid #c9a84c;
          height:22px;padding:0;background:#fdf8ec;
        "></td>`;
      return `<td style="border:1px solid #ddd;height:22px;padding:0;"></td>`;
    }).join('');

    return `<tr>
      <td style="padding:4px 6px;text-align:center;border:1px solid #ddd;font-size:0.74rem;color:#666">${i+1}</td>
      <td style="padding:4px 8px;border:1px solid #ddd;font-size:0.76rem;white-space:nowrap">${escHtml(a.apellidos)}</td>
      <td style="padding:4px 8px;border:1px solid #ddd;font-size:0.76rem;white-space:nowrap">${escHtml(a.nombres)}</td>
      ${celdas}
    </tr>`;
  }).join('');

  const w = window.open('','_blank');
  w.document.write(`<!DOCTYPE html><html><head>
    <title>Ficha Notas — ${materiaNombre} — ${nombreAulaActual}</title>
    <link href="https://fonts.googleapis.com/css2?family=Playfair+Display:wght@600;700&family=DM+Sans:wght@400;500&display=swap" rel="stylesheet">
    <style>
      *{margin:0;padding:0;box-sizing:border-box}
      body{font-family:'DM Sans',sans-serif;padding:16px 20px;color:#1a2740}
      .header{display:flex;align-items:center;justify-content:space-between;border-bottom:2px solid #c9a84c;padding-bottom:10px;margin-bottom:14px}
      .header-left{display:flex;align-items:center;gap:12px}
      .header h1{font-family:'Playfair Display',serif;font-size:1.1rem;margin:0}
      .header p{font-size:0.72rem;color:#6b7c99;margin:2px 0 0;letter-spacing:1px;text-transform:uppercase}
      .meta{display:flex;gap:24px;margin-bottom:14px;font-size:0.82rem}
      .meta span{color:#6b7c99;margin-right:4px}
      table{width:100%;border-collapse:collapse;table-layout:fixed}
      .leyenda{display:flex;gap:16px;margin-bottom:10px;font-size:0.72rem;align-items:center}
      .leyenda-item{display:flex;align-items:center;gap:5px}
      .leyenda-box{width:14px;height:14px;border-radius:2px}
      .firmas{display:grid;grid-template-columns:1fr 1fr;gap:40px;margin-top:32px}
      .firma-box{text-align:center;border-top:1px solid #ccc;padding-top:6px;font-size:0.72rem;color:#6b7c99}
      .footer{margin-top:12px;display:flex;justify-content:space-between;font-size:0.7rem;color:#999}
      @page{size:A4 landscape;margin:12mm}
      @media print{body{padding:0}}
    </style>
  </head><body>

    <div class="header">
      <div class="header-left">
        <img src="/static/img/logo.png" style="height:40px;object-fit:contain">
        <div>
          <h1>Colegio Santo Angel</h1>
          <p>Ficha de Registro de Notas</p>
        </div>
      </div>
      <div style="text-align:right;font-size:0.8rem">
        <div style="color:#6b7c99">Impreso el ${new Date().toLocaleDateString('es-ES')}</div>
      </div>
    </div>

    <div class="meta">
      <div><span>Aula:</span><strong>${escHtml(nombreAulaActual)}</strong></div>
      <div><span>Materia:</span><strong>${escHtml(materiaNombre)}</strong></div>
      <div><span>Trimestre:</span><strong>${trimestreNombre}</strong></div>
      <div><span>Total alumnos:</span><strong>${alumnosAulaData.length}</strong></div>
    </div>

    <div class="leyenda">
      <span style="font-size:0.72rem;color:#6b7c99;font-weight:600">LEYENDA:</span>
      <div class="leyenda-item">
        <div class="leyenda-box" style="background:#1a3a5c"></div>
        <span>Trabajo (T)</span>
      </div>
      <div class="leyenda-item">
        <div class="leyenda-box" style="background:#0f2744;border:1px solid #c9a84c"></div>
        <span>Examen (E) — columna resaltada</span>
      </div>
      <div class="leyenda-item">
        <div class="leyenda-box" style="background:#c9a84c"></div>
        <span>Nota Final</span>
      </div>
    </div>

    <table>
      <thead>
        <tr>
          <th style="width:28px;text-align:center;background:#0f2744;color:#fff;padding:6px;font-size:0.72rem">#</th>
          <th style="width:150px;background:#0f2744;color:#fff;padding:6px;font-size:0.72rem;text-align:left">Apellidos</th>
          <th style="width:130px;background:#0f2744;color:#fff;padding:6px;font-size:0.72rem;text-align:left">Nombres</th>
          ${headerCols}
        </tr>
      </thead>
      <tbody>${filas}</tbody>
    </table>

    <div class="firmas">
      <div class="firma-box">Firma del Profesor/a</div>
      <div class="firma-box">Firma del Director/a</div>
    </div>

    <div class="footer">
      <span>Colegio Santo Angel — Ficha de Notas</span>
      <span>${escHtml(nombreAulaActual)} — ${escHtml(materiaNombre)} — ${trimestreNombre}</span>
    </div>

  </body></html>`);
  w.document.close();
  setTimeout(()=>w.print(), 800);
}