const student=requireRole('student');
if(student){
 const page=location.pathname.split('/').pop();
 const showNotice=(id,msg,type='success')=>{const n=document.getElementById(id);n.textContent=msg;n.className=`notice ${type}`;};
 async function loadComplaints(){const data=await api('/complaints');return data.complaints||[];}
 const openAttachment=async(id)=>{
  const tab=window.open('about:blank','_blank');
  try{const result=await api(`/complaints/${encodeURIComponent(id)}/attachment-url`);if(tab)tab.location.href=result.url;else window.location.href=result.url;}
  catch(err){if(tab)tab.close();alert(err.message);}
 };
 if(page==='student-dashboard.html'){
  setupShell('student',page);document.getElementById('welcomeTitle').textContent=`Welcome, ${student.name.split(' ')[0]}!`;
  (async()=>{try{const mine=await loadComplaints();const stats=[['Total complaints',mine.length,'☷'],['Under review',mine.filter(c=>['Submitted','Under Review'].includes(c.status)).length,'◷'],['In progress',mine.filter(c=>c.status==='In Progress').length,'↗'],['Resolved',mine.filter(c=>c.status==='Resolved').length,'✓']];
  document.getElementById('studentStats').innerHTML=stats.map(([l,v,i])=>`<div class="stat-card"><div class="stat-top"><span>${l}</span><span class="stat-icon">${i}</span></div><div class="stat-value">${v}</div><div class="stat-note">Your submitted complaints</div></div>`).join('');
  const rows=mine.slice(0,5);document.getElementById('recentRows').innerHTML=rows.map(c=>`<tr><td class="id-text">${esc(c.id)}</td><td>${esc(c.category)}</td><td>${esc(c.subject)}</td><td>${dateFmt(c.createdAt)}</td><td>${statusPill(c.status)}</td></tr>`).join('');
  if(!rows.length){document.getElementById('emptyRecent').classList.remove('hidden');document.querySelector('.table-wrap').classList.add('hidden');}
  }catch(err){document.getElementById('recentRows').innerHTML=`<tr><td colspan="5">${esc(err.message)}</td></tr>`;}})();
 }
 if(page==='submit-complaint.html'){
  setupShell('student',page);document.getElementById('complaintForm').addEventListener('submit',async e=>{
   e.preventDefault();const file=document.getElementById('attachment').files[0];if(file&&file.size>1024*1024){showNotice('complaintNotice','Please choose an image smaller than 1 MB.','error');return;}
   const body=new FormData();body.append('category',document.getElementById('category').value);body.append('priority',document.getElementById('priority').value);body.append('subject',document.getElementById('subject').value.trim());body.append('description',document.getElementById('description').value.trim());if(file)body.append('attachment',file);
   try{const result=await api('/complaints',{method:'POST',body});showNotice('complaintNotice',`${result.message} Your ID is ${result.complaint.id}.`);e.target.reset();setTimeout(()=>location.href='my-complaints.html',1200);}
   catch(err){showNotice('complaintNotice',err.message,'error');}
  });
 }
 if(page==='my-complaints.html'){
  setupShell('student',page);const render=async()=>{try{const q=document.getElementById('searchComplaints').value.toLowerCase(),s=document.getElementById('statusFilter').value;const all=await loadComplaints();const list=all.filter(c=>(!s||c.status===s)&&[c.id,c.subject,c.category].join(' ').toLowerCase().includes(q));
   document.getElementById('complaintRows').innerHTML=list.map(c=>`<tr><td class="id-text">${esc(c.id)}</td><td>${esc(c.category)}</td><td>${esc(c.subject)}${c.attachment?.key?`<br><button type="button" class="btn btn-outline attachment-view" data-id="${esc(c.complaintId||c.id)}">View attachment</button>`:''}</td><td>${dateFmt(c.createdAt)}</td><td><span class="priority priority-${c.priority.toLowerCase()}">${esc(c.priority)}</span></td><td>${statusPill(c.status)}</td></tr>`).join('');
   document.getElementById('emptyComplaints').classList.toggle('hidden',list.length>0);document.querySelector('.table-wrap').classList.toggle('hidden',!list.length);
   document.querySelectorAll('.attachment-view').forEach(btn=>btn.addEventListener('click',()=>openAttachment(btn.dataset.id)));
  }catch(err){document.getElementById('complaintRows').innerHTML=`<tr><td colspan="6">${esc(err.message)}</td></tr>`;}};
  document.getElementById('searchComplaints').addEventListener('input',render);document.getElementById('statusFilter').addEventListener('change',render);render();
 }
 if(page==='feedback.html'){
  setupShell('student',page);document.getElementById('feedbackForm').addEventListener('submit',async e=>{e.preventDefault();try{const result=await api('/feedback',{method:'POST',body:JSON.stringify({type:document.getElementById('feedbackType').value,message:document.getElementById('feedbackMessage').value.trim()})});showNotice('feedbackNotice',result.message);e.target.reset();}catch(err){showNotice('feedbackNotice',err.message,'error');}});
 }
}
