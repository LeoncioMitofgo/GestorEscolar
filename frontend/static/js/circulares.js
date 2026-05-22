async function renderCirculares() {
  const content = document.getElementById('content');
  content.innerHTML = `<div class="loading"><div class="spin"></div> Cargando...</div>`;
  try {
    const circulares = await API.get('/api/circulares/');
    content.innerHTML = `
      <div style="display:grid;grid-template-columns:1fr 340px;gap:20px">
        <div class="card">
          <div class="card-header">
            <span class="card-title">Circulares y Comunicados</span>
            <button class="btn btn-gold" onclick="openModalNuevaCircular()">➕ Nueva Circular</button>
          </div>
          <div class="card-body" id="listaCirculares">
            ${circulares.length === 0
        ? '<div class="empty-state"><div class="icon">📢</div><h3>No hay circulares</h3><p>Crea la primera circular o anuncio</p></div>'
        : circulares.map(c => `
                <div style="padding:14px;border:1px solid var(--border);border-radius:10px;margin-bottom:12px;cursor:pointer;transition:box-shadow 0.2s" onclick="verCircular(${c.id})" onmouseover="this.style.boxShadow='0 2px 12px rgba(0,0,0,0.08)'" onmouseout="this.style.boxShadow='none'">
                  <div style="display:flex;align-items:flex-start;justify-content:space-between;gap:10px">
                    <div>
                      <div style="display:flex;align-items:center;gap:8px;margin-bottom:4px">
                        <span class="badge ${c.tipo === 'circular' ? 'badge-blue' : c.tipo === 'anuncio' ? 'badge-gold' : 'badge-green'}">${escHtml(c.tipo)}</span>
                        <span style="font-size:0.78rem;color:var(--muted)">${formatDate(c.fecha)}</span>
                      </div>
                      <div style="font-weight:600;margin-bottom:2px">${escHtml(c.titulo)}</div>
                      <div style="font-size:0.82rem;color:var(--muted)">Para: ${escHtml(c.destinatarios || 'Todos')} · Por: ${escHtml(c.autor || '—')}</div>
                    </div>
                    <div style="display:flex;gap:6px;flex-shrink:0">
                      <button class="btn btn-sm btn-outline no-print" onclick="event.stopPropagation();imprimirCircular(${c.id})" title="Imprimir">🖨️</button>
                      <button class="btn btn-sm btn-danger" onclick="event.stopPropagation();eliminarCircular(${c.id})" title="Eliminar">🗑️</button>
                    </div>
                  </div>
                </div>`).join('')}
          </div>
        </div>

        <!-- Templates Panel -->
        <div class="card">
          <div class="card-header">
            <span class="card-title">Templates Rápidos</span>
          </div>
          <div class="card-body">
            <p style="color:var(--muted);font-size:0.82rem;margin-bottom:14px">Haz clic en un template para crearlo rápidamente</p>
            ${[
        { icon: '📅', title: 'Reunión de Padres', tipo: 'circular', dest: 'Padres y Representantes', texto: 'Se convoca a reunión de padres y representantes el día ___ a las ___ horas en el salón de actos del colegio. Su asistencia es de carácter obligatorio.' },
        { icon: '🏖️', title: 'Aviso de Vacaciones', tipo: 'anuncio', dest: 'Toda la Comunidad', texto: 'Se informa a toda la comunidad educativa que las vacaciones escolares serán del ___ al ___. Las actividades se reanudarán el ___ de ___ de ___.' },
        { icon: '📝', title: 'Entrega de Boletines', tipo: 'comunicado', dest: 'Padres y Representantes', texto: 'Se notifica que la entrega de boletines de calificaciones del ___ trimestre se realizará el día ___ de ___ de ___ de ___ a ___ horas.' },
        { icon: '⚠️', title: 'Suspensión de Clases', tipo: 'anuncio', dest: 'Toda la Comunidad', texto: 'Se informa que las actividades académicas quedan suspendidas el día ___ por motivos de ___. Las clases se reanudarán con normalidad el día ___.' },
        { icon: '🎭', title: 'Actividad Especial', tipo: 'anuncio', dest: 'Toda la Comunidad', texto: 'Nos complace invitar a toda la comunidad educativa a participar en ___. El evento se realizará el día ___ a las ___ horas.' },
      ].map(t => `
              <div style="padding:12px;border:1px solid var(--border);border-radius:8px;margin-bottom:8px;cursor:pointer;transition:all 0.2s"
                onclick="usarTemplate('${escHtml(t.title)}','${t.tipo}','${escHtml(t.dest)}',\`${t.texto}\`)"
                onmouseover="this.style.borderColor='var(--gold)';this.style.background='var(--gold-pale)'"
                onmouseout="this.style.borderColor='var(--border)';this.style.background='#fff'">
                <div style="display:flex;align-items:center;gap:8px">
                  <span style="font-size:1.2rem">${t.icon}</span>
                  <div>
                    <div style="font-weight:500;font-size:0.88rem">${escHtml(t.title)}</div>
                    <div style="font-size:0.75rem;color:var(--muted)">${t.tipo}</div>
                  </div>
                </div>
              </div>`).join('')}
          </div>
        </div>
      </div>

      <!-- Modal Nueva Circular -->
      <div class="modal-overlay" id="modalCircular">
        <div class="modal modal-lg">
          <div class="modal-header">
            <h3 id="tituloModalCircular">Nueva Circular</h3>
            <button class="btn-close" onclick="closeModal('modalCircular')">✕</button>
          </div>
          <div class="modal-body">
            <div class="form-grid">
              <div class="form-group" style="grid-column:1/-1"><label>Título *</label><input type="text" id="cTitulo" placeholder="Título del comunicado"></div>
              <div class="form-group"><label>Tipo</label>
                <select id="cTipo">
                  <option value="circular">Circular</option>
                  <option value="anuncio">Anuncio</option>
                  <option value="comunicado">Comunicado</option>
                </select>
              </div>
              <div class="form-group"><label>Destinatarios</label>
                <select id="cDestinatarios">
                  <option>Todos</option>
                  <option>Padres y Representantes</option>
                  <option>Toda la Comunidad</option>
                  <option>Alumnos</option>
                  <option>Personal Docente</option>
                </select>
              </div>
              <div class="form-group"><label>Fecha</label><input type="date" id="cFecha"></div>
              <div class="form-group" style="grid-column:1/-1">
                <label>Contenido *</label>
                <textarea id="cContenido" rows="8" placeholder="Escribe el contenido del comunicado aquí..." style="resize:vertical;line-height:1.6"></textarea>
              </div>
            </div>
          </div>
          <div class="modal-footer">
            <button class="btn btn-outline" onclick="closeModal('modalCircular')">Cancelar</button>
            <button class="btn btn-outline" onclick="previewCircular()">👁️ Vista Previa</button>
            <button class="btn btn-gold" onclick="guardarCircular()">💾 Guardar</button>
          </div>
        </div>
      </div>

      <!-- Modal Ver Circular -->
      <div class="modal-overlay" id="modalVerCircular">
        <div class="modal modal-lg">
          <div class="modal-header">
            <h3>Vista de Circular</h3>
            <div style="display:flex;gap:8px">
              <button class="btn btn-sm btn-outline no-print" id="btnImprimirVer">🖨️ Imprimir</button>
              <button class="btn-close" onclick="closeModal('modalVerCircular')">✕</button>
            </div>
          </div>
          <div class="modal-body" id="verCircularContent"></div>
        </div>
      </div>
    `;

    // Set today date
    document.getElementById('cFecha').valueAsDate = new Date();
  } catch (e) {
    content.innerHTML = `<div class="empty-state"><div class="icon">⚠️</div><h3>${e.message}</h3></div>`;
  }
}

let circularIdActual = null;

function openModalNuevaCircular() {
  circularIdActual = null;
  document.getElementById('tituloModalCircular').textContent = 'Nueva Circular';
  ['cTitulo', 'cContenido'].forEach(id => { document.getElementById(id).value = ''; });
  document.getElementById('cFecha').valueAsDate = new Date();
  openModal('modalCircular');
}

function usarTemplate(titulo, tipo, dest, texto) {
  document.getElementById('cTitulo').value = titulo;
  document.getElementById('cTipo').value = tipo;
  document.getElementById('cDestinatarios').value = dest;
  document.getElementById('cContenido').value = texto;
  document.getElementById('cFecha').valueAsDate = new Date();
  openModal('modalCircular');
}

async function guardarCircular() {
  const titulo = document.getElementById('cTitulo').value.trim();
  const contenido = document.getElementById('cContenido').value.trim();
  if (!titulo) { toast('El título es obligatorio', 'error'); return; }
  try {
    await API.post('/api/circulares/', {
      titulo,
      tipo: document.getElementById('cTipo').value,
      destinatarios: document.getElementById('cDestinatarios').value,
      contenido,
      fecha: document.getElementById('cFecha').value,
    });
    toast('Circular guardada correctamente');
    closeModal('modalCircular');
    renderCirculares();
  } catch (e) { toast(e.message, 'error'); }
}

async function verCircular(id) {
  circularIdActual = id;
  openModal('modalVerCircular');
  document.getElementById('verCircularContent').innerHTML = '<div class="loading"><div class="spin"></div></div>';
  document.getElementById('btnImprimirVer').onclick = () => imprimirCircular(id);
  try {
    const c = await API.get(`/api/circulares/${id}`);
    document.getElementById('verCircularContent').innerHTML = renderCircularHTML(c);
  } catch (e) { document.getElementById('verCircularContent').innerHTML = `<p style="color:red">${e.message}</p>`; }
}

function renderCircularHTML(c) {
  return `
    <div id="printCircularContent" style="max-width:640px;margin:0 auto">
      <div style="text-align:center;border-bottom:2px solid var(--gold);padding-bottom:16px;margin-bottom:24px">
        <div style="font-size:2rem;margin-bottom:6px">✦</div>
        <div style="font-family:'Playfair Display',serif;font-size:1.3rem;font-weight:700">Colegio Santo Ángel</div>
        <div style="font-size:0.72rem;color:var(--muted);letter-spacing:3px;text-transform:uppercase;margin-top:2px">${escHtml(c.tipo || 'Circular')}</div>
      </div>
      <div style="display:flex;justify-content:space-between;margin-bottom:20px;font-size:0.85rem;color:var(--muted)">
        <span><strong style="color:var(--text)">Para:</strong> ${escHtml(c.destinatarios || 'Todos')}</span>
        <span><strong style="color:var(--text)">Fecha:</strong> ${formatDate(c.fecha)}</span>
      </div>
      <h2 style="font-family:'Playfair Display',serif;font-size:1.2rem;margin-bottom:20px;border-left:3px solid var(--gold);padding-left:12px">${escHtml(c.titulo)}</h2>
      <div style="line-height:1.9;font-size:0.93rem;white-space:pre-wrap;color:var(--text)">${escHtml(c.contenido || '')}</div>
      <div style="margin-top:48px;display:grid;grid-template-columns:1fr 1fr;gap:30px">
        <div style="text-align:center">
          <div style="border-top:1px solid var(--border);padding-top:8px;font-size:0.8rem;color:var(--muted)">Firma y Sello<br>Dirección</div>
        </div>
        <div style="text-align:center">
          <div style="border-top:1px solid var(--border);padding-top:8px;font-size:0.8rem;color:var(--muted)">Firma<br>Padre / Representante</div>
        </div>
      </div>
    </div>
  `;
}

async function imprimirCircular(id) {
  try {
    const c = await API.get(`/api/circulares/${id}`);
    const w = window.open('', '_blank');
    w.document.write(`<!DOCTYPE html><html><head><title>${escHtml(c.titulo)}</title>
      <link href="https://fonts.googleapis.com/css2?family=Playfair+Display:wght@600;700&family=DM+Sans:wght@400;500&display=swap" rel="stylesheet">
      <style>
        body{font-family:'DM Sans',sans-serif;padding:40px;color:#1a2740;max-width:700px;margin:0 auto}
        @media print{body{padding:20px}}
      </style></head><body>
      <div style="text-align:center;border-bottom:2px solid #c9a84c;padding-bottom:16px;margin-bottom:24px">
        <img src="/static/img/logo.png" style="height:60px;object-fit:contain;margin-bottom:6px">
        <div style="font-family:'Playfair Display',serif;font-size:1.5rem;font-weight:700">Colegio Santo Ángel</div>
        <div style="font-size:0.72rem;color:#999;letter-spacing:3px;text-transform:uppercase;margin-top:4px">${escHtml(c.tipo || 'Circular')}</div>
      </div>
      <div style="display:flex;justify-content:space-between;margin-bottom:20px;font-size:0.85rem;color:#6b7c99">
        <span><strong style="color:#1a2740">Para:</strong> ${escHtml(c.destinatarios || 'Todos')}</span>
        <span><strong style="color:#1a2740">Fecha:</strong> ${formatDate(c.fecha)}</span>
      </div>
      <h2 style="font-family:'Playfair Display',serif;font-size:1.2rem;margin-bottom:20px;border-left:3px solid #c9a84c;padding-left:12px">${escHtml(c.titulo)}</h2>
      <div style="line-height:1.9;font-size:0.95rem;white-space:pre-wrap">${escHtml(c.contenido || '')}</div>
      <div style="margin-top:50px;display:grid;grid-template-columns:1fr 1fr;gap:40px">
        <div style="text-align:center"><div style="border-top:1px solid #ccc;padding-top:8px;font-size:0.8rem;color:#999">Firma y Sello — Dirección</div></div>
        <div style="text-align:center"><div style="border-top:1px solid #ccc;padding-top:8px;font-size:0.8rem;color:#999">Firma — Padre / Representante</div></div>
      </div>
      </body></html>`);
    w.document.close(); setTimeout(() => w.print(), 700);
  } catch (e) { toast(e.message, 'error'); }
}

function previewCircular() {
  const c = {
    titulo: document.getElementById('cTitulo').value,
    tipo: document.getElementById('cTipo').value,
    destinatarios: document.getElementById('cDestinatarios').value,
    fecha: document.getElementById('cFecha').value,
    contenido: document.getElementById('cContenido').value,
  };
  document.getElementById('verCircularContent').innerHTML = renderCircularHTML(c);
  document.getElementById('btnImprimirVer').onclick = () => imprimirCircular(circularIdActual);
  openModal('modalVerCircular');
}

async function eliminarCircular(id) {
  if (!confirm('¿Eliminar esta circular?')) return;
  try {
    await API.delete(`/api/circulares/${id}`);
    toast('Circular eliminada');
    renderCirculares();
  } catch (e) { toast(e.message, 'error'); }
}
