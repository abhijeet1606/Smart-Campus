document.getElementById('loginForm')?.addEventListener('submit',async e=>{
 e.preventDefault();const box=document.getElementById('loginError');box.classList.add('hidden');
 try{const data=await api('/auth/login',{method:'POST',body:JSON.stringify({email:document.getElementById('email').value.trim(),password:document.getElementById('password').value})});DB.session={...data.user,token:data.token};location.href='student-dashboard.html';}
 catch(err){box.textContent=err.message;box.classList.remove('hidden');}
});
document.getElementById('registerForm')?.addEventListener('submit',async e=>{
 e.preventDefault();const box=document.getElementById('registerError');box.classList.add('hidden');
 try{const data=await api('/auth/register',{method:'POST',body:JSON.stringify({name:document.getElementById('name').value.trim(),studentId:document.getElementById('studentId').value.trim(),email:document.getElementById('email').value.trim(),password:document.getElementById('password').value})});DB.session={...data.user,token:data.token};location.href='student-dashboard.html';}
 catch(err){box.textContent=err.message;box.classList.remove('hidden');}
});
document.getElementById('adminLoginForm')?.addEventListener('submit',async e=>{
 e.preventDefault();const box=document.getElementById('adminError');box.classList.add('hidden');
 try{const data=await api('/auth/admin/login',{method:'POST',body:JSON.stringify({email:document.getElementById('adminEmail').value.trim(),password:document.getElementById('adminPassword').value})});DB.session={...data.user,token:data.token};location.href='admin-dashboard.html';}
 catch(err){box.textContent=err.message;box.classList.remove('hidden');}
});
