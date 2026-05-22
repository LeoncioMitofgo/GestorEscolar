// API Helper
const API = {
  token: () => localStorage.getItem('token'),
  
  async req(method, url, body=null) {
    const opts = {
      method,
      headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${this.token()}` }
    };
    if(body) opts.body = JSON.stringify(body);
    const res = await fetch(url, opts);
    if(res.status === 401) { logout(); return; }
    const data = await res.json();
    if(!res.ok) throw new Error(data.detail || 'Error del servidor');
    return data;
  },
  
  get: (url) => API.req('GET', url),
  post: (url, body) => API.req('POST', url, body),
  put: (url, body) => API.req('PUT', url, body),
  delete: (url) => API.req('DELETE', url),
  
  async upload(url, formData) {
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Authorization': `Bearer ${API.token()}` },
      body: formData
    });
    const data = await res.json();
    if(!res.ok) throw new Error(data.detail || 'Error');
    return data;
  }
};

function toast(msg, type='success') {
  const icons = { success:'✅', error:'❌', info:'ℹ️' };
  const el = document.createElement('div');
  el.className = `toast toast-${type}`;
  el.innerHTML = `<span>${icons[type]}</span><span>${msg}</span>`;
  document.getElementById('toastContainer').appendChild(el);
  setTimeout(() => el.remove(), 3500);
}

function formatDate(d) {
  if(!d) return '—';
  const date = new Date(d + (d.includes('T') ? '' : 'T00:00:00'));
  return date.toLocaleDateString('es-ES', { day:'2-digit', month:'2-digit', year:'numeric' });
}

function formatCurrency(n) {
  if(n==null) return '—';
  return new Intl.NumberFormat('es-ES', { minimumFractionDigits:2 }).format(n);
}

function escHtml(str) {
  return String(str||'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
}

function openModal(id) { document.getElementById(id).classList.add('open'); }
function closeModal(id) { document.getElementById(id).classList.remove('open'); }

function switchTab(btn, contentId, groupClass) {
  btn.closest('.tabs').querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
  btn.classList.add('active');
  document.querySelectorAll(`.${groupClass}`).forEach(c => c.classList.remove('active'));
  document.getElementById(contentId).classList.add('active');
}
