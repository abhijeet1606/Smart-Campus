const API_BASE = '';
const SESSION_KEY = 'smart_campus_session';
const getSession = () => { try { return JSON.parse(localStorage.getItem(SESSION_KEY) || 'null'); } catch { return null; } };
const setSession = value => value ? localStorage.setItem(SESSION_KEY, JSON.stringify(value)) : localStorage.removeItem(SESSION_KEY);
const DB = {
  get session(){return getSession();},
  set session(v){setSession(v);}
};
async function api(path, options={}) {
  const headers = {...(options.headers || {})};
  const session = DB.session;
  if (session?.token) headers.Authorization = `Bearer ${session.token}`;
  if (!(options.body instanceof FormData) && options.body !== undefined) headers['Content-Type'] = 'application/json';
  const response = await fetch(`${API_BASE}/api${path}`, {...options, headers});
  const data = await response.json().catch(()=>({message:'Unexpected server response.'}));
  if (!response.ok) {
    if (response.status === 401 && session) { DB.session=null; }
    throw new Error(data.message || 'Request failed.');
  }
  return data;
}
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const dateFmt=s=>new Date(s).toLocaleDateString('en-IN',{day:'2-digit',month:'short',year:'numeric'});
const initials=name=>(name||'SC').split(' ').map(x=>x[0]).slice(0,2).join('').toUpperCase();
function requireRole(role){const u=DB.session;if(!u||u.role!==role){location.href=role==='admin'?'admin-login.html':'index.html';return null;}return u;}
function signOut(){DB.session=null;location.href='index.html';}
function statusClass(s){return 'status-'+s.toLowerCase().replaceAll(' ','-');}
function statusPill(s){return `<span class="status ${statusClass(s)}">${esc(s)}</span>`;}
function setupShell(role,active){
 const user=DB.session;if(!user)return;
 const studentLinks=[['student-dashboard.html','▦','Dashboard'],['submit-complaint.html','＋','Raise a complaint'],['my-complaints.html','☷','My complaints'],['feedback.html','✎','Share feedback']];
 const adminLinks=[['admin-dashboard.html','▦','Overview']];
 const links=role==='admin'?adminLinks:studentLinks;
 const sidebar=document.getElementById('sidebar');
 if(sidebar){sidebar.innerHTML=`<div class="brand"><span class="brand-mark">SC</span><span>SMART CAMPUS</span></div><div class="nav-label">WORKSPACE</div>${links.map(([href,ic,label])=>`<a class="nav-link ${active===href?'active':''}" href="${href}"><span class="nav-icon">${ic}</span>${label}</a>`).join('')}<div class="sidebar-bottom"><div class="sidebar-user">${esc(user.name)}<small>${role==='admin'?'Administrator':'Student account'}</small></div><button class="logout-btn" onclick="signOut()">↪ &nbsp; Sign out</button></div>`;}
 const top=document.getElementById('topUser');if(top)top.innerHTML=`<span>${esc(user.name)}</span><span class="avatar">${initials(user.name)}</span>`;
 const menu=document.getElementById('menuBtn');if(menu)menu.addEventListener('click',()=>sidebar?.classList.toggle('open'));
}
