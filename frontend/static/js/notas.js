async function renderNotas() {
  const content = document.getElementById('content');
  content.innerHTML = `<div class="loading"><div class="spin"></div> Cargando...</div>`;
  try {
    const [aulas, materias, anios] = await Promise.all([
      API.get('/api/aulas/'),
      API.get('/api/notas/materias'),
      API.get('/api/aulas/anios')
    ]);

    content.innerHTML = `
      <div class="card" style="margin-bottom:20px">
        <div class="card-header">
          <span class="card-title">Registro de Notas por Aula</span>
        </div>
        <div class="card-body">
          <div class="form-grid form-grid-3" style="margin-bottom:16px">
            <div class="form-group">
              <label>Aula</label>
              <select id="notasAula" onchange="cargarNotasAula()">
                <option value="">Seleccionar aula...</option>
                ${aulas.map(a=>`<option value="${a.id}" data-grado="${a.grado_id||''}">${escHtml(a.nombre)} — ${escHtml(a.grado||'')}</option>`).join('')}
              </select>
            </div>
            <div class="form-group">
              <label>Materia</label>
              <select id="notasMateria" onchange="cargarNotasAula()">
                <option value="">Seleccionar materia...</option>
                ${materias.map(m=>`<option value="${m.id}">${escHtml(m.nombre)} ${m.grado?'('+escHtml(m.grado)+')':''}</option>`).join('')}
              </select>
            </div>
            <div class="form-group">
              <label>Año Escolar</label>
              <select id="notasAnio" onchange="cargarNotasAula()">
                ${anios.map(a=>`<option value="${a.id}" ${a.activo?'selected':''}>${escHtml(a.nombre)}</option>`).join('')}
              </select>
            </div>
          </div>
          <div id="tablaNotas">
            <div class="empty-state"><div class="icon">📊</div><h3>Selecciona un aula y materia</h3></div>
          </div>
        </div>
      </div>

      <div class="card">
        <div class="card-header">
          <span class="card-title">Generar Boletín de Notas</span>
        </div>
        <div class="card-body">
          <div style="display:flex;gap:12px;align-items:flex-end;flex-wrap:wrap">
            <div class="form-group" style="min-width:260px">
              <label>Buscar Alumno</label>
              <input type="text" id="searchBoletin" placeholder="Nombre o apellido..." oninput="buscarParaBoletin()">
            </div>
            <div id="boletinAlumnoSelect" style="display:none;min-width:260px">
              <div class="form-group">
                <label>Seleccionar Alumno</label>
                <select id="boletinAlumnoId"><option value="">Seleccionar...</option></select>
              </div>
            </div>
            <div class="form-group">
              <label>Año Escolar</label>
              <select id="boletinAnio">
                ${anios.map(a=>`<option value="${a.id}" ${a.activo?'selected':''}>${escHtml(a.nombre)}</option>`).join('')}
              </select>
            </div>
            <button class="btn btn-gold" onclick="generarBoletin()">📄 Generar Boletín</button>
          </div>
        </div>
      </div>
    `;
  } catch(e) {
    content.innerHTML = `<div class="empty-state"><div class="icon">⚠️</div><h3>${e.message}</h3></div>`;
  }
}

async function cargarNotasAula() {
  const aulaId = document.getElementById('notasAula').value;
  const materiaId = document.getElementById('notasMateria').value;
  const anioId = document.getElementById('notasAnio').value;
  if(!aulaId || !materiaId) return;

  document.getElementById('tablaNotas').innerHTML = '<div class="loading"><div class="spin"></div> Cargando...</div>';

  try {
    const alumnos = await API.get(`/api/notas/aula/${aulaId}?materia_id=${materiaId}&anio_id=${anioId}`);

    if(!alumnos.length) {
      document.getElementById('tablaNotas').innerHTML = '<div class="empty-state"><div class="icon">👥</div><h3>No hay alumnos en esta aula</h3></div>';
      return;
    }

    document.getElementById('tablaNotas').innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px">
        <span style="color:var(--muted);font-size:0.85rem">${alumnos.length} alumno(s) — Notas de 0 a 10</span>
        <button class="btn btn-gold btn-sm" onclick="guardarTodasNotas(${materiaId},${anioId})">💾 Guardar Notas</button>
      </div>
      <div class="table-wrap">
        <table>
          <thead>
            <tr>
              <th>#</th>
              <th>Alumno</th>
              <th style="text-align:center;width:100px">T1</th>
              <th style="text-align:center;width:100px">T2</th>
              <th style="text-align:center;width:100px">T3</th>
              <th style="text-align:center;width:100px">Final</th>
              <th style="text-align:center;width:110px">Recuperación</th>
              <th style="text-align:center">Estado</th>
            </tr>
          </thead>
          <tbody id="notasBody">
            ${alumnos.map((a,i) => {
              const final = calcFinal(a.t1, a.t2, a.t3);
              const needsRec = final !== null && final < 5.0;
              return `<tr data-alumno="${a.id}">
                <td style="color:var(--muted)">${i+1}</td>
                <td><strong>${escHtml(a.apellidos)}, ${escHtml(a.nombres)}</strong></td>
                <td style="text-align:center"><input type="number" class="nota-cell t1" min="0" max="10" step="0.1" value="${a.t1??''}" placeholder="—" oninput="onNotaRowChange(this)" data-alumno="${a.id}"></td>
                <td style="text-align:center"><input type="number" class="nota-cell t2" min="0" max="10" step="0.1" value="${a.t2??''}" placeholder="—" oninput="onNotaRowChange(this)" data-alumno="${a.id}"></td>
                <td style="text-align:center"><input type="number" class="nota-cell t3" min="0" max="10" step="0.1" value="${a.t3??''}" placeholder="—" oninput="onNotaRowChange(this)" data-alumno="${a.id}"></td>
                <td style="text-align:center"><strong id="final-${a.id}" style="color:${final===null?'var(--muted)':final>=5?'var(--success)':'var(--danger)'}">${final!==null?final.toFixed(1):'—'}</strong></td>
                <td style="text-align:center"><input type="number" class="nota-cell rec" min="0" max="10" step="0.1" value="${a.recuperacion??''}" placeholder="—" data-alumno="${a.id}" style="opacity:${needsRec?1:0.3}"></td>
                <td style="text-align:center"><span id="estado-${a.id}" class="badge ${getEstadoBadge(final, a.recuperacion)}">${getEstadoLabel(final, a.recuperacion)}</span></td>
              </tr>`;
            }).join('')}
          </tbody>
        </table>
      </div>
      <style>
        .nota-cell {
          width:72px; padding:6px 8px; border:1px solid var(--border);
          border-radius:6px; font-size:0.88rem; text-align:center;
          font-family:'DM Sans',sans-serif;
        }
        .nota-cell:focus { outline:none; border-color:var(--navy); }
      </style>
    `;
  } catch(e) {
    document.getElementById('tablaNotas').innerHTML = `<div class="empty-state"><div class="icon">⚠️</div><h3>${e.message}</h3></div>`;
  }
}

function calcFinal(t1, t2, t3) {
  const vals = [t1, t2, t3].filter(v => v !== null && v !== undefined && v !== '');
  if(!vals.length) return null;
  return vals.reduce((a,b) => parseFloat(a)+parseFloat(b), 0) / vals.length;
}

function onNotaRowChange(input) {
  const row = input.closest('tr');
  const alumnoId = row.dataset.alumno;
  const t1 = row.querySelector('.t1').value;
  const t2 = row.querySelector('.t2').value;
  const t3 = row.querySelector('.t3').value;
  const recInput = row.querySelector('.rec');
  const final = calcFinal(t1, t2, t3);

  // Update final display
  const finalEl = document.getElementById(`final-${alumnoId}`);
  if(finalEl) {
    if(final !== null) {
      finalEl.textContent = final.toFixed(1);
      finalEl.style.color = final >= 5 ? 'var(--success)' : 'var(--danger)';
    } else {
      finalEl.textContent = '—';
      finalEl.style.color = 'var(--muted)';
    }
  }

  // Enable/disable recuperacion
  const needsRec = final !== null && final < 5.0;
  recInput.style.opacity = needsRec ? '1' : '0.3';
  if(!needsRec) recInput.value = '';

  // Update estado badge
  const rec = parseFloat(recInput.value) || null;
  const estadoEl = document.getElementById(`estado-${alumnoId}`);
  if(estadoEl) {
    estadoEl.className = 'badge ' + getEstadoBadge(final, needsRec ? rec : null);
    estadoEl.textContent = getEstadoLabel(final, needsRec ? rec : null);
  }
}

function getEstadoBadge(final, rec) {
  if(final === null) return 'badge-gray';
  if(final >= 5) return 'badge-green';
  if(rec !== null && rec >= 5) return 'badge-gold';
  if(rec !== null && rec < 5) return 'badge-red';
  return 'badge-red';
}

function getEstadoLabel(final, rec) {
  if(final === null) return 'Sin notas';
  if(final >= 5) return '✅ Aprobado';
  if(rec !== null && rec >= 5) return '⚠️ Recuperado';
  if(rec !== null && rec < 5) return '❌ Reprobado';
  return '❌ Suspenso';
}

async function guardarTodasNotas(materiaId, anioId) {
  const rows = document.querySelectorAll('#notasBody tr');
  const lote = [];
  rows.forEach(row => {
    const alumnoId = parseInt(row.dataset.alumno);
    const t1 = row.querySelector('.t1').value;
    const t2 = row.querySelector('.t2').value;
    const t3 = row.querySelector('.t3').value;
    const rec = row.querySelector('.rec').value;
    [1,2,3].forEach(trim => {
      const val = [t1,t2,t3][trim-1];
      if(val !== '') {
        lote.push({
          alumno_id: alumnoId,
          materia_id: parseInt(materiaId),
          anio_escolar_id: parseInt(anioId),
          trimestre: trim,
          nota: parseFloat(val),
          recuperacion: trim === 3 && rec !== '' ? parseFloat(rec) : null
        });
      }
    });
  });
  if(!lote.length) { toast('No hay notas para guardar','info'); return; }
  try {
    await API.post('/api/notas/batch', lote);
    toast(`Notas guardadas correctamente`);
  } catch(e) { toast(e.message,'error'); }
}

let alumnosCache = [];
async function buscarParaBoletin() {
  const q = document.getElementById('searchBoletin').value.trim();
  if(q.length < 2) { document.getElementById('boletinAlumnoSelect').style.display='none'; return; }
  try {
    if(!alumnosCache.length) alumnosCache = await API.get('/api/alumnos/');
    const filtrados = alumnosCache.filter(a =>
      (a.nombres+' '+a.apellidos).toLowerCase().includes(q.toLowerCase())
    );
    const sel = document.getElementById('boletinAlumnoId');
    sel.innerHTML = '<option value="">Seleccionar...</option>' +
      filtrados.map(a=>`<option value="${a.id}">${escHtml(a.apellidos)}, ${escHtml(a.nombres)}</option>`).join('');
    document.getElementById('boletinAlumnoSelect').style.display = filtrados.length ? 'block' : 'none';
  } catch(e) {}
}

async function generarBoletin() {
  const alumnoId = document.getElementById('boletinAlumnoId').value;
  const anioId = document.getElementById('boletinAnio').value;
  if(!alumnoId) { toast('Selecciona un alumno','error'); return; }
  try {
    const boletin = await API.get(`/api/notas/boletin/${alumnoId}?anio_id=${anioId}`);
    imprimirBoletin(boletin);
  } catch(e) { toast(e.message,'error'); }
}

function imprimirBoletin(data) {
  const { alumno, aula_info, notas } = data;

  // Group by materia
  const porMateria = {};
  notas.forEach(n => {
    if(!porMateria[n.materia]) porMateria[n.materia] = { t1:null, t2:null, t3:null, rec:null };
    porMateria[n.materia][`t${n.trimestre}`] = n.nota;
    if(n.recuperacion !== null && n.recuperacion !== undefined)
      porMateria[n.materia].rec = n.recuperacion;
  });

  const filas = Object.entries(porMateria).map(([materia, ns]) => {
    const final = calcFinal(ns.t1, ns.t2, ns.t3);
    const needsRec = final !== null && final < 5.0;
    const recVal = needsRec ? ns.rec : null;
    const aprobado = final !== null && (final >= 5 || (recVal !== null && recVal >= 5));
    const estado = final === null ? '—'
      : final >= 5 ? 'Aprobado'
      : recVal !== null && recVal >= 5 ? 'Recuperado'
      : recVal !== null ? 'Reprobado'
      : 'Suspenso';
    const color = final === null ? '#999'
      : final >= 5 ? '#2d9e6b'
      : recVal !== null && recVal >= 5 ? '#c9a84c'
      : '#dc3545';

    return `<tr>
      <td style="padding:8px 12px;font-weight:500;border-bottom:1px solid #e2e8f0">${escHtml(materia||'—')}</td>
      <td style="padding:8px 12px;text-align:center;border-bottom:1px solid #e2e8f0">${ns.t1!=null?ns.t1.toFixed(1):'—'}</td>
      <td style="padding:8px 12px;text-align:center;border-bottom:1px solid #e2e8f0">${ns.t2!=null?ns.t2.toFixed(1):'—'}</td>
      <td style="padding:8px 12px;text-align:center;border-bottom:1px solid #e2e8f0">${ns.t3!=null?ns.t3.toFixed(1):'—'}</td>
      <td style="padding:8px 12px;text-align:center;border-bottom:1px solid #e2e8f0;font-weight:700;color:${final!==null&&final>=5?'#2d9e6b':'#dc3545'}">${final!==null?final.toFixed(1):'—'}</td>
      <td style="padding:8px 12px;text-align:center;border-bottom:1px solid #e2e8f0;color:#c9a84c;font-weight:600">${needsRec?(recVal!=null?recVal.toFixed(1):'Pendiente'):'—'}</td>
      <td style="padding:8px 12px;text-align:center;border-bottom:1px solid #e2e8f0;font-weight:600;font-size:0.82rem;color:${color}">${estado}</td>
    </tr>`;
  }).join('');

  const w = window.open('','_blank');
  w.document.write(`<!DOCTYPE html><html><head>
    <title>Boletin — ${escHtml(alumno.nombre_completo||'')}</title>
    <link href="https://fonts.googleapis.com/css2?family=Playfair+Display:wght@600;700&family=DM+Sans:wght@400;500&display=swap" rel="stylesheet">
    <style>
      *{margin:0;padding:0;box-sizing:border-box}
      body{font-family:'DM Sans',sans-serif;padding:32px;color:#1a2740;max-width:750px;margin:0 auto}
      h1,h2{font-family:'Playfair Display',serif}
      table{width:100%;border-collapse:collapse}
      th{background:#0f2744;color:#fff;padding:10px 12px;font-size:0.78rem;text-align:center;letter-spacing:0.5px;text-transform:uppercase}
      th:first-child{text-align:left}
      tr:nth-child(even) td{background:#f8fafc}
      .header{text-align:center;border-bottom:3px solid #c9a84c;padding-bottom:18px;margin-bottom:22px}
      .info-box{display:grid;grid-template-columns:1fr 1fr 1fr;gap:10px;margin-bottom:22px;padding:14px;background:#f8fafc;border-radius:8px;border:1px solid #e2e8f0}
      .info-item span{display:block;font-size:0.68rem;color:#6b7c99;text-transform:uppercase;letter-spacing:0.8px;margin-bottom:2px}
      .info-item strong{font-size:0.88rem}
      .firma{display:grid;grid-template-columns:1fr 1fr;gap:40px;margin-top:44px}
      .firma-box{text-align:center;border-top:1px solid #ccc;padding-top:8px;font-size:0.78rem;color:#6b7c99}
      @media print{body{padding:16px}}
    </style>
  </head><body>
    <div class="header">
      <div style="font-size:2.2rem;margin-bottom:8px">✦</div>
      <h1 style="font-size:1.5rem;margin-bottom:4px">Colegio Santo Angel</h1>
      <p style="color:#6b7c99;font-size:0.72rem;letter-spacing:3px;text-transform:uppercase">Boletin de Calificaciones</p>
      <p style="color:#c9a84c;font-size:0.88rem;font-weight:600;margin-top:4px">${escHtml(aula_info.anio||'')}</p>
    </div>
    <div class="info-box">
      <div class="info-item"><span>Alumno</span><strong>${escHtml(alumno.nombre_completo||'—')}</strong></div>
      <div class="info-item"><span>Cedula</span><strong>${escHtml(alumno.cedula||'—')}</strong></div>
      <div class="info-item"><span>Grado / Seccion</span><strong>${escHtml(aula_info.grado||'—')} — ${escHtml(aula_info.aula||'—')}</strong></div>
    </div>
    <table>
      <thead><tr>
        <th style="text-align:left;width:30%">Asignatura</th>
        <th>1er Trim.</th>
        <th>2do Trim.</th>
        <th>3er Trim.</th>
        <th>Final</th>
        <th>Recuper.</th>
        <th>Resultado</th>
      </tr></thead>
      <tbody>${filas||'<tr><td colspan="7" style="padding:20px;text-align:center;color:#999">Sin notas registradas</td></tr>'}</tbody>
    </table>
    <div class="firma">
      <div class="firma-box">Director(a)</div>
      <div class="firma-box">Tutor / Acudiente</div>
    </div>
    <div style="margin-top:20px;text-align:right;font-size:0.7rem;color:#bbb">Emitido el ${new Date().toLocaleDateString('es-ES')}</div>
  </body></html>`);
  w.document.close();
  setTimeout(()=>w.print(), 800);
}