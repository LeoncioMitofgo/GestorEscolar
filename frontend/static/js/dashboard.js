function goToMatriculasIncompletas() {
  window.matriculasFilterIncomplete = true;
  loadModule('matriculas');
}

async function renderDashboard() {
  const content = document.getElementById('content');
  content.innerHTML = `<div class="loading"><div class="spin"></div> Cargando estadísticas...</div>`;
  
  try {
    const [alumnos, profesores, aulas, matriculas] = await Promise.all([
      API.get('/api/alumnos/'),
      API.get('/api/profesores/'),
      API.get('/api/aulas/'),
      API.get('/api/matriculas/')
    ]);

    const totalAlumnos = alumnos.length;
    const totalProfesores = profesores.length;
    const totalAulas = aulas.length;
    const matriculasIncompletas = matriculas.filter(m => 
      m.estado === 'activa' && (m.monto_total || 0) > (m.monto_pagado || 0)
    ).length;

    content.innerHTML = `
      <!-- KPIs -->
      <div class="stats-grid" style="margin-bottom:20px">
        <div class="stat-card">
          <div class="stat-icon" style="background:rgba(15,39,68,0.08)">🎓</div>
          <div class="stat-info">
            <div class="num">${totalAlumnos}</div>
            <div class="lbl">Alumnos registrados</div>
          </div>
        </div>
        <div class="stat-card" style="cursor:pointer" onclick="goToMatriculasIncompletas()">
          <div class="stat-icon" style="background:rgba(220,53,69,0.1)">⚠️</div>
          <div class="stat-info">
            <div class="num">${matriculasIncompletas}</div>
            <div class="lbl">Matrículas incompletas</div>
          </div>
        </div>
        <div class="stat-card">
          <div class="stat-icon" style="background:rgba(45,158,107,0.1)">👨‍🏫</div>
          <div class="stat-info">
            <div class="num">${totalProfesores}</div>
            <div class="lbl">Profesores activos</div>
          </div>
        </div>
        <div class="stat-card">
          <div class="stat-icon" style="background:rgba(59,130,246,0.1)">🏫</div>
          <div class="stat-info">
            <div class="num">${totalAulas}</div>
            <div class="lbl">Aulas registradas</div>
          </div>
        </div>
      </div>

      <!-- Accesos Rápidos -->
      <div class="card" style="margin-bottom:20px">
        <div class="card-body" style="padding:16px 22px">
          <div style="display:flex;gap:10px;flex-wrap:wrap;align-items:center">
            <span style="font-size:0.78rem;font-weight:600;color:var(--muted);text-transform:uppercase;letter-spacing:1px;margin-right:4px">Acceso rápido</span>
            <button class="btn btn-gold btn-sm" onclick="loadModule('alumnos');setTimeout(()=>openModalNuevoAlumno(),300)">➕ Nuevo Alumno</button>
            <button class="btn btn-primary btn-sm" onclick="loadModule('matriculas')">📋 Nueva Matrícula</button>
            <button class="btn btn-outline btn-sm" onclick="loadModule('notas')">📊 Registrar Notas</button>
            <button class="btn btn-outline btn-sm" onclick="loadModule('profesores');setTimeout(()=>openModalNuevoProfesor(),300)">👨‍🏫 Nuevo Profesor</button>
            <button class="btn btn-outline btn-sm" onclick="loadModule('circulares')">📢 Nueva Circular</button>
          </div>
        </div>
      </div>

      <!-- Tablas -->
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:20px">
        <div class="card">
          <div class="card-header">
            <span class="card-title">Distribución por Aula</span>
            <button class="btn btn-sm btn-outline" onclick="loadModule('aulas')">Ver todo</button>
          </div>
          <div class="card-body">
            ${aulas.length === 0 
              ? '<div class="empty-state"><div class="icon">🏫</div><h3>Sin aulas registradas</h3></div>' 
              : `<div class="table-wrap"><table>
                  <thead><tr><th>Aula</th><th>Grado</th><th>Alumnos</th><th>Cap.</th></tr></thead>
                  <tbody>${aulas.slice(0,8).map(a=>`
                    <tr>
                      <td><strong>${escHtml(a.nombre)}</strong></td>
                      <td><span class="badge badge-blue">${escHtml(a.grado||'—')}</span></td>
                      <td>${a.total_alumnos||0}</td>
                      <td style="color:var(--muted)">${a.capacidad}</td>
                    </tr>`).join('')}
                  </tbody>
                </table></div>`}
          </div>
        </div>

        <div class="card">
          <div class="card-header">
            <span class="card-title">Últimos Alumnos Registrados</span>
            <button class="btn btn-sm btn-outline" onclick="loadModule('alumnos')">Ver todo</button>
          </div>
          <div class="card-body">
            ${alumnos.length === 0 
              ? '<div class="empty-state"><div class="icon">🎓</div><h3>Sin alumnos registrados</h3></div>' 
              : `<div class="table-wrap"><table>
                  <thead><tr><th>Alumno</th><th>Aula</th><th>Estado</th></tr></thead>
                  <tbody>${alumnos.slice(0,8).map(a=>`
                    <tr>
                      <td>
                        <div style="font-weight:500">${escHtml(a.apellidos)}, ${escHtml(a.nombres)}</div>
                        <div style="font-size:0.75rem;color:var(--muted)">${escHtml(a.cedula||'Sin cédula')}</div>
                      </td>
                      <td>${a.aula_nombre 
                        ? `<span class="badge badge-gold">${escHtml(a.aula_nombre)}</span>` 
                        : '<span class="badge badge-gray">Sin aula</span>'}</td>
                      <td><span class="badge ${a.activo ? 'badge-green':'badge-red'}">${a.activo?'Activo':'Inactivo'}</span></td>
                    </tr>`).join('')}
                  </tbody>
                </table></div>`}
          </div>
        </div>
      </div>
    `;
  } catch(e) {
    content.innerHTML = `<div class="empty-state"><div class="icon">⚠️</div><h3>Error cargando datos</h3><p>${e.message}</p></div>`;
  }
}