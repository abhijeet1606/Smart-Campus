const admin=requireRole('admin');
if(admin){
 setupShell('admin','admin-dashboard.html');document.getElementById('todayDate').textContent=new Date().toLocaleDateString('en-IN',{weekday:'short',day:'numeric',month:'short',year:'numeric'});
 const openAttachment=async(id)=>{
  const tab=window.open('about:blank','_blank');
  try{const result=await api(`/complaints/${encodeURIComponent(id)}/attachment-url`);if(tab)tab.location.href=result.url;else window.location.href=result.url;}
  catch(err){if(tab)tab.close();alert(err.message);}
 };
 const render=async()=>{
  try{
   const [complaintData,feedbackData]=await Promise.all([api('/complaints'),api('/feedback')]);const all=complaintData.complaints||[];
   const stats=[['Total complaints',all.length,'☷'],['Awaiting review',all.filter(c=>['Submitted','Under Review'].includes(c.status)).length,'◷'],['In progress',all.filter(c=>c.status==='In Progress').length,'↗'],['Resolved',all.filter(c=>c.status==='Resolved').length,'✓']];
   document.getElementById('adminStats').innerHTML=stats.map(([l,v,i])=>`<div class="stat-card"><div class="stat-top"><span>${l}</span><span class="stat-icon">${i}</span></div><div class="stat-value">${v}</div><div class="stat-note">Across all student submissions</div></div>`).join('');
   const q=document.getElementById('adminSearch').value.toLowerCase(),s=document.getElementById('adminStatus').value,cat=document.getElementById('adminCategory').value;
   const list=all.filter(c=>(!s||c.status===s)&&(!cat||c.category===cat)&&[c.id,c.studentName,c.studentEmail,c.subject,c.category].join(' ').toLowerCase().includes(q));
   document.getElementById('adminRows').innerHTML=list.map(c=>`<tr><td><span class="id-text">${esc(c.id)}</span><br><small>${esc(c.studentName)}</small></td><td><strong>${esc(c.subject)}</strong><br><small>${esc(c.description).slice(0,65)}${c.description.length>65?'…':''}</small>${c.attachment?.key?`<br><button type="button" class="btn btn-outline attachment-view" data-id="${esc(c.complaintId||c.id)}">View attachment</button>`:''}</td><td>${esc(c.category)}</td><td><span class="priority priority-${c.priority.toLowerCase()}">${esc(c.priority)}</span></td><td>${dateFmt(c.createdAt)}</td><td>${statusPill(c.status)}</td><td><select class="status-select" data-id="${esc(c.id)}" aria-label="Update status">${['Submitted','Under Review','In Progress','Resolved','Rejected'].map(x=>`<option ${x===c.status?'selected':''}>${x}</option>`).join('')}</select></td></tr>`).join('');
   document.getElementById('adminEmpty').classList.toggle('hidden',list.length>0);document.querySelector('.table-wrap').classList.toggle('hidden',!list.length);
   document.querySelectorAll('.status-select').forEach(sel=>sel.addEventListener('change',async()=>{try{await api(`/complaints/${encodeURIComponent(sel.dataset.id)}/status`,{method:'PATCH',body:JSON.stringify({status:sel.value})});await render();}catch(err){alert(err.message);}}));
   document.querySelectorAll('.attachment-view').forEach(btn=>btn.addEventListener('click',()=>openAttachment(btn.dataset.id)));
   const fb=feedbackData.feedback||[];document.getElementById('feedbackList').innerHTML=fb.length?fb.slice(0,6).map(f=>`<div class="feedback-card"><strong>${esc(f.type)}</strong><p>${esc(f.message)}</p><small>${esc(f.userName||'Student')} · ${dateFmt(f.createdAt)}</small></div>`).join(''):'<div class="muted">No feedback submitted yet.</div>';
  }catch(err){document.getElementById('adminRows').innerHTML=`<tr><td colspan="7">${esc(err.message)}</td></tr>`;}
 };
 ['adminSearch','adminStatus','adminCategory'].forEach(id=>document.getElementById(id).addEventListener(id==='adminSearch'?'input':'change',render));render();
}
