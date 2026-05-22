async function renderUsuarios() {
  const user = JSON.parse(localStorage.getItem('user')||'{}');
  if(user.rol !== 'administrador') {
    document.getElementById('content').innerHTML = '<div class="empty-state"><div class="icon">🔒</div><h3>Acceso restringido</h3><p>Solo los administradores pueden ver esta sección.</p></div>';
    return;
  }
  const content = document.getElementById('content');
  content.innerHTML = `<div class="loading"><div class="spin"></div></div>`;
  try {
    const usuarios = await API.get('/api/usuarios/');
    content.innerHTML = `
      <div class="card">
        <div class="card-header">
          <span class="card-title">Usuarios del Sistema</span>
          <button class="btn btn-gold" onclick="openModalNuevoUsuario()">➕ Nuevo Usuario</button>
        </div>
        <div class="card-body">
          <div class="table-wrap"><table>
            <thead><tr><th>Nombre</th><th>Usuario</th><th>Rol</th><th>Estado</th><th>Acciones</th></tr></thead>
            <tbody>
              ${usuarios.map(u=>`<tr>
                <td>
                  <div style="display:flex;align-items:center;gap:10px">
                    <div style="width:34px;height:34px;border-radius:50%;background:linear-gradient(135deg,var(--navy),var(--navy-light));display:flex;align-items:center;justify-content:center;color:#fff;font-size:0.85rem;font-weight:600;flex-shrink:0">
                      ${escHtml(u.nombre[0]||'?')}
                    </div>
                    <strong>${escHtml(u.nombre)}</strong>
                  </div>
                </td>
                <td style="font-family:monospace;font-size:0.9rem">${escHtml(u.username)}</td>
                <td><span class="badge ${u.rol==='administrador'?'badge-gold':'badge-blue'}">${u.rol==='administrador'?'Administrador':'Secretaria'}</span></td>
                <td><span class="badge ${u.activo?'badge-green':'badge-red'}">${u.activo?'Activo':'Inactivo'}</span></td>
                <td>
                  <button class="btn btn-sm btn-outline" onclick="cambiarPassword(${u.id},'${escHtml(u.nombre)}')">🔑 Cambiar contraseña</button>
                </td>
              </tr>`).join('')}
            </tbody>
          </table></div>
          <div style="margin-top:20px;padding:14px;background:#f8fafc;border-radius:8px;border:1px solid var(--border)">
            <div style="font-size:0.8rem;font-weight:600;color:var(--muted);text-transform:uppercase;letter-spacing:1px;margin-bottom:8px">ℹ️ Credenciales iniciales</div>
            <div style="font-size:0.83rem;color:var(--text)">
              <strong>Admin:</strong> <code>admin</code> / <code>admin123</code> &nbsp;·&nbsp;
              <strong>Secretaria:</strong> <code>secretaria</code> / <code>secretaria123</code><br>
              <span style="color:var(--danger);margin-top:4px;display:block">⚠️ Cambia las contraseñas predeterminadas antes de usar el sistema en producción.</span>
            </div>
          </div>
        </div>
      </div>

      <!-- Modal Nuevo Usuario -->
      <div class="modal-overlay" id="modalUsuario">
        <div class="modal" style="max-width:440px">
          <div class="modal-header"><h3>Nuevo Usuario</h3><button class="btn-close" onclick="closeModal('modalUsuario')">✕</button></div>
          <div class="modal-body">
            <div class="form-grid">
              <div class="form-group" style="grid-column:1/-1"><label>Nombre completo *</label><input type="text" id="uNombre" placeholder="Nombre del usuario"></div>
              <div class="form-group"><label>Nombre de usuario *</label><input type="text" id="uUsername" placeholder="sin espacios"></div>
              <div class="form-group"><label>Contraseña *</label><input type="password" id="uPassword" placeholder="Mínimo 6 caracteres"></div>
              <div class="form-group" style="grid-column:1/-1"><label>Rol</label>
                <select id="uRol">
                  <option value="secretaria">Secretaria</option>
                  <option value="administrador">Administrador</option>
                </select>
              </div>
            </div>
          </div>
          <div class="modal-footer">
            <button class="btn btn-outline" onclick="closeModal('modalUsuario')">Cancelar</button>
            <button class="btn btn-gold" onclick="guardarUsuario()">💾 Crear Usuario</button>
          </div>
        </div>
      </div>

      <!-- Modal Cambiar Password -->
      <div class="modal-overlay" id="modalPassword">
        <div class="modal" style="max-width:380px">
          <div class="modal-header"><h3 id="tituloPassword">Cambiar Contraseña</h3><button class="btn-close" onclick="closeModal('modalPassword')">✕</button></div>
          <div class="modal-body">
            <div class="form-group"><label>Nueva Contraseña *</label><input type="password" id="newPassword" placeholder="Nueva contraseña"></div>
            <div class="form-group" style="margin-top:12px"><label>Confirmar Contraseña *</label><input type="password" id="confirmPassword" placeholder="Repite la contraseña"></div>
          </div>
          <div class="modal-footer">
            <button class="btn btn-outline" onclick="closeModal('modalPassword')">Cancelar</button>
            <button class="btn btn-gold" id="btnConfPassword">🔑 Cambiar</button>
          </div>
        </div>
      </div>
    `;
  } catch(e) {
    content.innerHTML = `<div class="empty-state"><div class="icon">⚠️</div><h3>${e.message}</h3></div>`;
  }
}

function openModalNuevoUsuario() {
  ['uNombre','uUsername','uPassword'].forEach(id=>document.getElementById(id).value='');
  openModal('modalUsuario');
}

async function guardarUsuario() {
  const nombre = document.getElementById('uNombre').value.trim();
  const username = document.getElementById('uUsername').value.trim();
  const password = document.getElementById('uPassword').value;
  if(!nombre||!username||!password) { toast('Todos los campos son obligatorios','error'); return; }
  if(password.length<6) { toast('La contraseña debe tener al menos 6 caracteres','error'); return; }
  try {
    await API.post('/api/usuarios/', { nombre, username, password, rol: document.getElementById('uRol').value });
    toast('Usuario creado correctamente');
    closeModal('modalUsuario');
    renderUsuarios();
  } catch(e) { toast(e.message,'error'); }
}

let usuarioIdPassword = null;
function cambiarPassword(uid, nombre) {
  usuarioIdPassword = uid;
  document.getElementById('tituloPassword').textContent = `Cambiar Contraseña — ${nombre}`;
  document.getElementById('newPassword').value = '';
  document.getElementById('confirmPassword').value = '';
  document.getElementById('btnConfPassword').onclick = async () => {
    const np = document.getElementById('newPassword').value;
    const cp = document.getElementById('confirmPassword').value;
    if(!np||np.length<6) { toast('Contraseña de al menos 6 caracteres','error'); return; }
    if(np!==cp) { toast('Las contraseñas no coinciden','error'); return; }
    try {
      await API.put(`/api/usuarios/${usuarioIdPassword}/password`, { password: np });
      toast('Contraseña actualizada correctamente');
      closeModal('modalPassword');
    } catch(e) { toast(e.message,'error'); }
  };
  openModal('modalPassword');
}
