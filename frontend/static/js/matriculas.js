async function renderMatriculas(onlyIncomplete = false) {
  const content = document.getElementById('content');
  content.innerHTML = `<div class="loading"><div class="spin"></div> Cargando matrículas...</div>`;
  
  try {
    const [matriculas, alumnos, aulas, anios] = await Promise.all([
      API.get('/api/matriculas/'),
      API.get('/api/alumnos/'),
      API.get('/api/aulas/'),
      API.get('/api/aulas/anios')
    ]);
    
    const anioActual = anios.find(a=>a.activo) || anios[0] || {};
    if (window.matriculasFilterIncomplete) {
      onlyIncomplete = true;
      window.matriculasFilterIncomplete = false;
    }
    const isIncomplete = m => m.estado === 'activa' && (m.monto_total || 0) > (m.monto_pagado || 0);
    const filteredMatriculas = onlyIncomplete ? matriculas.filter(isIncomplete) : matriculas;
    const totalLabel = onlyIncomplete ? `${filteredMatriculas.length} matrícula(s) incompletas` : `${matriculas.length} matrícula(s) registrada(s)`;
    const clearFilterButton = onlyIncomplete ? `<button class="btn btn-outline btn-sm" onclick="renderMatriculas()">Ver todas</button>` : '';
    const noDataMessage = onlyIncomplete ? 'No hay matrículas incompletas' : 'No hay matrículas registradas';
    
    content.innerHTML = `
      <div class="card">
        <div class="card-header">
          <div>
            <span class="card-title">Matrículas — ${escHtml(anioActual.nombre||'')}</span>
            <div style="font-size:0.8rem;color:var(--muted);margin-top:2px">${totalLabel}</div>
          </div>
          <div style="display:flex;gap:8px">
            <button class="btn btn-outline btn-sm no-print" onclick="imprimirPagosMatriculas()">🖨️ Historial Pagos</button>
            ${clearFilterButton}
            <button class="btn btn-gold" onclick="openModalNuevaMatricula(${JSON.stringify(alumnos).replace(/"/g,'&quot;')},${JSON.stringify(aulas).replace(/"/g,'&quot;')},${JSON.stringify(anios).replace(/"/g,'&quot;')})">➕ Nueva Matrícula</button>
          </div>
        </div>
        <div class="card-body">
          ${filteredMatriculas.length === 0 ? `<div class="empty-state"><div class="icon">📋</div><h3>${noDataMessage}</h3></div>` :
          `<div class="table-wrap"><table>
            <thead><tr><th>Alumno</th><th>Aula / Grado</th><th>Tipo</th><th>Monto Total</th><th>Pagado</th><th>Pendiente</th><th>Estado</th><th class="no-print">Acciones</th></tr></thead>
            <tbody>
              ${filteredMatriculas.map(m => {
                const pendiente = (m.monto_total||0) - (m.monto_pagado||0);
                return `<tr>
                  <td>
                    <div style="font-weight:500">${escHtml(m.alumno||'—')}</div>
                    <div style="font-size:0.75rem;color:var(--muted)">${escHtml(m.cedula||'')}</div>
                  </td>
                  <td><span class="badge badge-blue">${escHtml(m.aula||'—')}</span></td>
                  <td><span class="badge ${m.tipo==='total'?'badge-green':'badge-gold'}">${escHtml(m.tipo)}</span></td>
                  <td style="font-weight:500">${formatCurrency(m.monto_total)}</td>
                  <td style="color:var(--success);font-weight:500">${formatCurrency(m.monto_pagado)}</td>
                  <td style="color:${pendiente>0?'var(--danger)':'var(--success)'}; font-weight:500">${formatCurrency(pendiente)}</td>
                  <td><span class="badge ${m.estado==='activa'?'badge-green':m.estado==='retirada'?'badge-red':'badge-gray'}">${escHtml(m.estado)}</span></td>
                  <td class="no-print">
                    <div style="display:flex;gap:6px">
                      <button class="btn btn-sm btn-success" onclick="registrarPago(${m.id})" title="Registrar pago">💰</button>
                      <button class="btn btn-sm btn-outline" onclick="verPagos(${m.id}, '${escHtml(m.alumno||'')}')" title="Ver pagos">📄</button>
                    </div>
                  </td>
                </tr>`;
              }).join('')}
            </tbody>
          </table></div>`}
        </div>
      </div>
      
      <!-- Modal Nueva Matrícula -->
      <div class="modal-overlay" id="modalMatricula">
        <div class="modal">
          <div class="modal-header">
            <h3>Nueva Matrícula</h3>
            <button class="btn-close" onclick="closeModal('modalMatricula')">✕</button>
          </div>
          <div class="modal-body" id="formMatriculaBody"></div>
          <div class="modal-footer">
            <button class="btn btn-outline" onclick="closeModal('modalMatricula')">Cancelar</button>
            <button class="btn btn-gold" onclick="guardarMatricula()">💾 Registrar Matrícula</button>
          </div>
        </div>
      </div>
      
      <!-- Modal Pago -->
      <div class="modal-overlay" id="modalPago">
        <div class="modal" style="max-width:420px">
          <div class="modal-header">
            <h3>Registrar Pago</h3>
            <button class="btn-close" onclick="closeModal('modalPago')">✕</button>
          </div>
          <div class="modal-body">
            <div class="form-group"><label>Monto</label><input type="number" id="pagoMonto" step="0.01" min="0" placeholder="0.00"></div>
            <div class="form-group" style="margin-top:12px"><label>Descripción</label><input type="text" id="pagoDesc" placeholder="Ej: Abono matrícula 1er trimestre"></div>
          </div>
          <div class="modal-footer">
            <button class="btn btn-outline" onclick="closeModal('modalPago')">Cancelar</button>
            <button class="btn btn-gold" id="btnConfPago">💰 Confirmar Pago</button>
          </div>
        </div>
      </div>
      
      <!-- Modal Ver Pagos -->
      <div class="modal-overlay" id="modalVerPagos">
        <div class="modal">
          <div class="modal-header">
            <h3 id="tituloPagos">Historial de Pagos</h3>
            <button class="btn-close" onclick="closeModal('modalVerPagos')">✕</button>
          </div>
          <div class="modal-body" id="listaPagos"></div>
        </div>
      </div>
    `;
  } catch(e) {
    content.innerHTML = `<div class="empty-state"><div class="icon">⚠️</div><h3>${e.message}</h3></div>`;
  }
}

function openModalNuevaMatricula(alumnos, aulas, anios) {
  document.getElementById('formMatriculaBody').innerHTML = `
    <div class="form-grid">
      <div class="form-group" style="grid-column:1/-1">
        <label>Alumno *</label>
        <select id="mAlumno">
          <option value="">Seleccionar alumno...</option>
          ${alumnos.map(a=>`<option value="${a.id}">${escHtml(a.apellidos)}, ${escHtml(a.nombres)}</option>`).join('')}
        </select>
      </div>
      <div class="form-group">
        <label>Aula *</label>
        <select id="mAula">
          <option value="">Seleccionar aula...</option>
          ${aulas.map(a=>`<option value="${a.id}">${escHtml(a.nombre)} — ${escHtml(a.grado||'')}</option>`).join('')}
        </select>
      </div>
      <div class="form-group">
        <label>Año Escolar</label>
        <select id="mAnio">
          ${anios.map(a=>`<option value="${a.id}" ${a.activo?'selected':''}>${escHtml(a.nombre)}</option>`).join('')}
        </select>
      </div>
      <div class="form-group">
        <label>Tipo de Matrícula</label>
        <select id="mTipo">
          <option value="total">Total</option>
          <option value="parcial">Parcial</option>
        </select>
      </div>
      <div class="form-group">
        <label>Monto Total</label>
        <input type="number" id="mMontoTotal" step="0.01" min="0" placeholder="0.00">
      </div>
      <div class="form-group">
        <label>Monto Pagado al Registrar</label>
        <input type="number" id="mMontoPagado" step="0.01" min="0" placeholder="0.00">
      </div>
      <div class="form-group" style="grid-column:1/-1">
        <label>Observaciones</label>
        <textarea id="mObs" rows="2" placeholder="Notas adicionales..."></textarea>
      </div>
    </div>
  `;
  openModal('modalMatricula');
}

async function guardarMatricula() {
  const alumnoId = document.getElementById('mAlumno').value;
  const aulaId = document.getElementById('mAula').value;
  if(!alumnoId) { toast('Selecciona un alumno', 'error'); return; }
  try {
    await API.post('/api/matriculas/', {
      alumno_id: parseInt(alumnoId),
      aula_id: aulaId ? parseInt(aulaId) : null,
      anio_escolar_id: parseInt(document.getElementById('mAnio').value),
      tipo: document.getElementById('mTipo').value,
      monto_total: parseFloat(document.getElementById('mMontoTotal').value)||0,
      monto_pagado: parseFloat(document.getElementById('mMontoPagado').value)||0,
      observaciones: document.getElementById('mObs').value,
    });
    toast('Matrícula registrada correctamente');
    closeModal('modalMatricula');
    renderMatriculas();
  } catch(e) { toast(e.message, 'error'); }
}

let matriculaIdActual = null;
function registrarPago(mid) {
  matriculaIdActual = mid;
  document.getElementById('pagoMonto').value = '';
  document.getElementById('pagoDesc').value = '';
  document.getElementById('btnConfPago').onclick = confirmarPago;
  openModal('modalPago');
}

async function confirmarPago() {
  const monto = parseFloat(document.getElementById('pagoMonto').value);
  if(!monto || monto <= 0) { toast('Ingresa un monto válido', 'error'); return; }
  try {
    await API.post(`/api/matriculas/${matriculaIdActual}/pago`, {
      monto, descripcion: document.getElementById('pagoDesc').value
    });
    toast('Pago registrado correctamente');
    closeModal('modalPago');
    renderMatriculas();
  } catch(e) { toast(e.message, 'error'); }
}

async function verPagos(mid, nombre) {
  document.getElementById('tituloPagos').textContent = `Pagos — ${nombre}`;
  document.getElementById('listaPagos').innerHTML = '<div class="loading"><div class="spin"></div></div>';
  openModal('modalVerPagos');
  try {
    const pagos = await API.get(`/api/matriculas/${mid}/pagos`);
    if(!pagos.length) {
      document.getElementById('listaPagos').innerHTML = '<div class="empty-state"><div class="icon">💰</div><h3>Sin pagos registrados</h3></div>';
      return;
    }
    document.getElementById('listaPagos').innerHTML = `
      <div class="table-wrap"><table>
        <thead><tr><th>Fecha</th><th>Monto</th><th>Descripción</th><th>Registrado por</th></tr></thead>
        <tbody>
          ${pagos.map(p=>`<tr>
            <td>${formatDate(p.fecha_pago)}</td>
            <td style="font-weight:600;color:var(--success)">${formatCurrency(p.monto)}</td>
            <td>${escHtml(p.descripcion||'—')}</td>
            <td style="font-size:0.82rem;color:var(--muted)">${escHtml(p.registrado_por_nombre||'—')}</td>
          </tr>`).join('')}
        </tbody>
      </table></div>
    `;
  } catch(e) { document.getElementById('listaPagos').innerHTML = `<p style="color:red">${e.message}</p>`; }
}
