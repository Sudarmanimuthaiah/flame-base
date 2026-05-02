require('dotenv').config();
const express = require('express');
const http = require('http');
const cors = require('cors');
const path = require('path');
const mongoose = require('mongoose');
const { Server } = require('socket.io');

const app = express();
const server = http.createServer(app);
const io = new Server(server, { cors: { origin: '*' } });

app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, '..', 'client')));

mongoose
  .connect(process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/minifirebase')
  .then(() => console.log('✅ MongoDB connected'))
  .catch(err => console.error('❌ MongoDB error:', err.message));

app.use('/api/auth',  require('./routes/auth'));
app.use('/api/files', require('./routes/files'));
app.use('/api/docs',  require('./routes/docs'));
app.use('/api/admin', require('./routes/admin'));

app.get('/api/health', (req, res) => res.json({ status: 'ok', time: new Date() }));

const onlineUsers = new Map();
io.on('connection', (socket) => {
  socket.on('user-join', (username) => {
    onlineUsers.set(socket.id, username);
    io.emit('online-count', onlineUsers.size);
    io.emit('chat-message', { type: 'system', text: `${username} joined the room`, time: new Date().toISOString() });
  });
  socket.on('chat-message', (data) => {
    io.emit('chat-message', { type: 'user', user: onlineUsers.get(socket.id) || 'Anonymous', text: data.text, time: new Date().toISOString() });
  });
  socket.on('disconnect', () => {
    const username = onlineUsers.get(socket.id);
    onlineUsers.delete(socket.id);
    io.emit('online-count', onlineUsers.size);
    if (username) io.emit('chat-message', { type: 'system', text: `${username} left`, time: new Date().toISOString() });
  });
});

const PORT = process.env.PORT || 5003;
server.listen(PORT, () => {
  console.log(`🚀 FlameBase running  → http://localhost:${PORT}`);
  console.log(`☁️  Storage           → Cloudinary (direct stream, no local disk)`);
  console.log(`🗄  Database          → MongoDB`);
});
// }

// function fileIcon(mime) {
//   if (!mime) return '📄';
//   if (mime.startsWith('image/')) return '🖼️';
//   if (mime.startsWith('video/')) return '🎬';
//   if (mime.startsWith('audio/')) return '🎵';
//   if (mime.includes('pdf')) return '📕';
//   if (mime.includes('zip') || mime.includes('tar')) return '📦';
//   if (mime.includes('word') || mime.includes('document')) return '📝';
//   if (mime.includes('sheet') || mime.includes('excel')) return '📊';
//   return '📄';
// }

// function escapeHtml(str) {
//   return String(str).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
// }

// function storageBar(used, limit) {
//   const pct = Math.min(100, Math.round((used / limit) * 100));
//   const color = pct > 85 ? 'var(--red)' : pct > 60 ? 'var(--yellow)' : 'var(--green)';
//   return `
//     <div style="display:flex;align-items:center;gap:8px">
//       <div style="flex:1;height:6px;background:var(--surface3);border-radius:3px;overflow:hidden">
//         <div style="width:${pct}%;height:100%;background:${color};border-radius:3px;transition:width 0.3s"></div>
//       </div>
//       <span style="font-size:11px;color:var(--text-muted);min-width:60px">${formatSize(used)} / ${formatSize(limit)}</span>
//     </div>`;
// }

// // ─── Auth ──────────────────────────────────────────────────────────
// function showAuth() {
//   $('#auth-screen').style.display = 'flex';
//   $('#app-screen').classList.remove('visible');
// }

// function showApp() {
//   $('#auth-screen').style.display = 'none';
//   $('#app-screen').classList.add('visible');
//   setupUser();
//   initSocket();
//   loadOverview();
// }

// function setupUser() {
//   if (!currentUser) return;
//   updateUserUI(currentUser);
//   if (currentUser.role !== 'admin') $('#nav-admin').style.display = 'none';
// }

// function updateUserUI(user) {
//   $('#user-name').textContent = user.name;
//   $('#user-role').textContent = user.role;
//   if (user.avatar) {
//     $('#user-avatar').innerHTML = `<img src="${user.avatar}" style="width:100%;height:100%;border-radius:50%;object-fit:cover">`;
//   } else {
//     $('#user-avatar').textContent = user.name[0].toUpperCase();
//   }
// }

// async function doRegister(e) {
//   e.preventDefault();
//   const name = $('#reg-name').value.trim();
//   const email = $('#reg-email').value.trim();
//   const password = $('#reg-password').value;
//   const btn = $('#reg-btn');
//   btn.innerHTML = '<span class="spinner"></span> Creating...';
//   btn.disabled = true;
//   try {
//     const data = await api('/auth/register', { method: 'POST', body: JSON.stringify({ name, email, password }) });
//     token = data.token; currentUser = data.user;
//     localStorage.setItem('mf_token', token);
//     localStorage.setItem('mf_user', JSON.stringify(currentUser));
//     toast(`Welcome, ${currentUser.name}! 🎉`, 'success');
//     showApp();
//   } catch (err) {
//     $('#reg-error').textContent = err.message;
//     $('#reg-error').style.display = 'block';
//   } finally {
//     btn.innerHTML = 'Create Account →'; btn.disabled = false;
//   }
// }

// async function doLogin(e) {
//   e.preventDefault();
//   const email = $('#login-email').value.trim();
//   const password = $('#login-password').value;
//   const btn = $('#login-btn');
//   btn.innerHTML = '<span class="spinner"></span> Signing in...';
//   btn.disabled = true;
//   try {
//     const data = await api('/auth/login', { method: 'POST', body: JSON.stringify({ email, password }) });
//     token = data.token; currentUser = data.user;
//     localStorage.setItem('mf_token', token);
//     localStorage.setItem('mf_user', JSON.stringify(currentUser));
//     toast(`Welcome back, ${currentUser.name}!`, 'success');
//     showApp();
//   } catch (err) {
//     $('#login-error').textContent = err.message;
//     $('#login-error').style.display = 'block';
//   } finally {
//     btn.innerHTML = 'Sign In →'; btn.disabled = false;
//   }
// }

// function doLogout() {
//   token = null; currentUser = null;
//   localStorage.removeItem('mf_token');
//   localStorage.removeItem('mf_user');
//   if (socket) socket.disconnect();
//   showAuth();
// }

// // ─── Navigation ────────────────────────────────────────────────────
// function navigate(panel) {
//   $$('.panel').forEach(p => p.classList.remove('active'));
//   $$('.nav-item').forEach(n => n.classList.remove('active'));
//   $(`#panel-${panel}`).classList.add('active');
//   $(`#nav-${panel}`).classList.add('active');
//   $('#topbar-title').textContent = {
//     overview: 'Overview', profile: 'My Profile',
//     database: 'Firestore Database', storage: 'Cloud Storage',
//     realtime: 'Realtime Chat', admin: 'Admin Panel', shared: 'Shared Files'
//   }[panel] || panel;

//   if (panel === 'database') loadCollections();
//   if (panel === 'storage') loadFiles();
//   if (panel === 'admin') loadAdmin();
//   if (panel === 'overview') loadOverview();
//   if (panel === 'profile') loadProfile();
//   if (panel === 'shared') loadSharedFiles();
// }

// // ─── Overview ─────────────────────────────────────────────────────
// async function loadOverview() {
//   try {
//     const [files, collections, me] = await Promise.all([
//       api('/files'), api('/docs'), api('/auth/me')
//     ]);
//     currentUser = { ...currentUser, ...me.user };
//     localStorage.setItem('mf_user', JSON.stringify(currentUser));
//     updateUserUI(currentUser);

//     $('#ov-files').textContent = files.length;
//     $('#ov-collections').textContent = collections.length;
//     $('#ov-storage-bar').innerHTML = storageBar(me.user.storageUsed || 0, me.user.storageLimit || 1073741824);

//     const totalSize = files.reduce((s, f) => s + (f.size || 0), 0);
//     $('#ov-storage-used').textContent = formatSize(totalSize);

//     if (currentUser.role === 'admin') {
//       const stats = await api('/admin/stats');
//       $('#ov-users').textContent = stats.userCount;
//       $('#ov-docs').textContent = stats.docCount;
//       $('#ov-total-storage').textContent = formatSize(stats.totalStorage);
//       $('#ov-active-today').textContent = stats.activeToday;
//     }

//     // Activity
//     const activity = await api('/auth/activity');
//     const actEl = $('#ov-activity');
//     if (activity.length === 0) {
//       actEl.innerHTML = '<div class="empty-state" style="padding:24px"><div class="empty-icon">📋</div><div class="empty-title">No activity yet</div></div>';
//     } else {
//       actEl.innerHTML = activity.slice(0, 8).map(a => `
//         <div style="display:flex;align-items:center;gap:12px;padding:10px 0;border-bottom:1px solid var(--border)">
//           <span style="font-size:18px">${activityIcon(a.action)}</span>
//           <div style="flex:1">
//             <div style="font-size:12px;color:var(--text)">${a.detail || a.action}</div>
//             <div style="font-size:11px;color:var(--text-dim)">${timeAgo(a.createdAt)}</div>
//           </div>
//         </div>`).join('');
//     }
//   } catch(e) { console.error(e); }
// }

// function activityIcon(action) {
//   const map = { LOGIN:'🔐', REGISTER:'🎉', FILE_UPLOAD:'📤', FILE_DELETE:'🗑', PROFILE_UPDATE:'✏️', PASSWORD_CHANGE:'🔑' };
//   return map[action] || '📋';
// }

// // ─── Profile Panel ─────────────────────────────────────────────────
// async function loadProfile() {
//   try {
//     const { user } = await api('/auth/me');
//     $('#prof-name').value = user.name;
//     $('#prof-email').value = user.email;
//     $('#prof-bio').value = user.bio || '';
//     $('#prof-avatar-preview').src = user.avatar || '';
//     $('#prof-avatar-preview').style.display = user.avatar ? 'block' : 'none';
//     $('#prof-storage-bar').innerHTML = storageBar(user.storageUsed || 0, user.storageLimit || 1073741824);
//     $('#prof-joined').textContent = new Date(user.createdAt).toLocaleDateString();
//     $('#prof-last-login').textContent = timeAgo(user.lastLogin);
//     $('#prof-role-badge').textContent = user.role;
//     $('#prof-role-badge').className = `badge ${user.role === 'admin' ? 'badge-orange' : 'badge-blue'}`;
//   } catch(e) { toast(e.message, 'error'); }
// }

// async function saveProfile(e) {
//   e.preventDefault();
//   try {
//     const name = $('#prof-name').value.trim();
//     const bio = $('#prof-bio').value.trim();
//     const avatar = $('#prof-avatar-url').value.trim();
//     const { user } = await api('/auth/profile', { method: 'PUT', body: JSON.stringify({ name, bio, avatar: avatar || undefined }) });
//     currentUser = { ...currentUser, ...user };
//     localStorage.setItem('mf_user', JSON.stringify(currentUser));
//     updateUserUI(currentUser);
//     toast('Profile updated!', 'success');
//   } catch(e) { toast(e.message, 'error'); }
// }

// async function changePassword(e) {
//   e.preventDefault();
//   const currentPassword = $('#pwd-current').value;
//   const newPassword = $('#pwd-new').value;
//   const confirmPassword = $('#pwd-confirm').value;
//   if (newPassword !== confirmPassword) return toast('Passwords do not match', 'error');
//   try {
//     await api('/auth/password', { method: 'PUT', body: JSON.stringify({ currentPassword, newPassword }) });
//     toast('Password changed successfully!', 'success');
//     $('#pwd-current').value = ''; $('#pwd-new').value = ''; $('#pwd-confirm').value = '';
//   } catch(e) { toast(e.message, 'error'); }
// }

// // ─── Database Panel ────────────────────────────────────────────────
// async function loadCollections() {
//   try {
//     const cols = await api('/docs');
//     const list = $('#collections-list');
//     if (cols.length === 0) {
//       list.innerHTML = '<div class="text-dim" style="padding:12px;font-size:12px">No collections yet</div>';
//     } else {
//       list.innerHTML = cols.map(c => `
//         <button class="collection-item ${currentCollection===c?'active':''}" onclick="selectCollection('${c}')">
//           <span style="margin-right:6px">🗂</span>${escapeHtml(c)}
//         </button>`).join('');
//     }
//   } catch(err) { toast(err.message, 'error'); }
// }

// async function selectCollection(name) {
//   currentCollection = name;
//   loadCollections();
//   const docs = await api(`/docs/${name}`);
//   const tbody = $('#docs-tbody');
//   $('#docs-panel-title').textContent = `📁 ${name}`;
//   if (docs.length === 0) {
//     tbody.innerHTML = '<tr><td colspan="4"><div class="empty-state"><div class="empty-icon">📂</div><div class="empty-title">No documents</div></div></td></tr>';
//     return;
//   }
//   tbody.innerHTML = docs.map(d => `
//     <tr>
//       <td class="mono-text text-accent" style="max-width:120px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${d._id}</td>
//       <td><div class="json-view" style="max-height:60px;padding:6px 10px;font-size:11px">${escapeHtml(JSON.stringify(d.data, null, 2))}</div></td>
//       <td class="text-muted">${timeAgo(d.createdAt)}</td>
//       <td><button class="btn btn-danger btn-sm" onclick="deleteDoc('${d._id}')">Delete</button></td>
//     </tr>`).join('');
// }

// async function addDocument(e) {
//   e.preventDefault();
//   const collection = $('#doc-collection').value.trim();
//   const rawData = $('#doc-data').value.trim();
//   if (!collection || !rawData) return toast('Fill all fields', 'error');
//   let data;
//   try { data = JSON.parse(rawData); } catch { return toast('Invalid JSON', 'error'); }
//   try {
//     await api('/docs', { method: 'POST', body: JSON.stringify({ collection, data }) });
//     toast('Document added!', 'success');
//     $('#doc-collection').value = ''; $('#doc-data').value = '';
//     if (currentCollection === collection) selectCollection(collection);
//     loadCollections();
//   } catch(err) { toast(err.message, 'error'); }
// }

// async function deleteDoc(id) {
//   if (!confirm('Delete this document?')) return;
//   try {
//     await api(`/docs/${id}`, { method: 'DELETE' });
//     toast('Deleted', 'success');
//     if (currentCollection) selectCollection(currentCollection);
//   } catch(err) { toast(err.message, 'error'); }
// }

// // ─── Storage Panel ─────────────────────────────────────────────────
// async function loadFiles() {
//   try {
//     const files = await api('/files');
//     const tbody = $('#files-tbody');
//     if (files.length === 0) {
//       tbody.innerHTML = '<tr><td colspan="6"><div class="empty-state"><div class="empty-icon">☁️</div><div class="empty-title">No files yet</div><div class="empty-desc">Drag & drop or click to upload</div></div></td></tr>';
//       return;
//     }
//     tbody.innerHTML = files.map(f => `
//       <tr>
//         <td>
//           <div style="display:flex;align-items:center;gap:10px">
//             ${f.mimeType && f.mimeType.startsWith('image/')
//               ? `<img src="${f.url}" style="width:36px;height:36px;object-fit:cover;border-radius:4px;border:1px solid var(--border)" />`
//               : `<span style="font-size:22px">${fileIcon(f.mimeType)}</span>`}
//             <span style="max-width:150px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${escapeHtml(f.originalName)}</span>
//           </div>
//         </td>
//         <td class="text-muted">${formatSize(f.size)}</td>
//         <td class="text-muted" style="font-size:11px">${f.mimeType || '—'}</td>
//         <td>
//           <span class="badge ${f.isPublic ? 'badge-green' : 'badge-blue'}" style="cursor:pointer" onclick="toggleVisibility('${f._id}', this)">
//             ${f.isPublic ? '🌐 Public' : '🔒 Private'}
//           </span>
//         </td>
//         <td class="text-muted">${timeAgo(f.createdAt)}</td>
//         <td style="display:flex;gap:6px">
//           <a href="${f.url}" target="_blank" class="btn btn-ghost btn-sm">☁ View</a>
//           <button class="btn btn-danger btn-sm" onclick="deleteFile('${f._id}')">Delete</button>
//         </td>
//       </tr>`).join('');
//   } catch(err) { toast(err.message, 'error'); }
// }

// async function loadSharedFiles() {
//   try {
//     const files = await api('/files/public');
//     const tbody = $('#shared-tbody');
//     if (files.length === 0) {
//       tbody.innerHTML = '<tr><td colspan="5"><div class="empty-state"><div class="empty-icon">🌐</div><div class="empty-title">No public files yet</div></div></td></tr>';
//       return;
//     }
//     tbody.innerHTML = files.map(f => `
//       <tr>
//         <td>
//           <div style="display:flex;align-items:center;gap:10px">
//             ${f.mimeType && f.mimeType.startsWith('image/')
//               ? `<img src="${f.url}" style="width:36px;height:36px;object-fit:cover;border-radius:4px;border:1px solid var(--border)">`
//               : `<span style="font-size:20px">${fileIcon(f.mimeType)}</span>`}
//             <span style="max-width:140px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${escapeHtml(f.originalName)}</span>
//           </div>
//         </td>
//         <td class="text-muted">${escapeHtml(f.ownerName || '—')}</td>
//         <td class="text-muted">${formatSize(f.size)}</td>
//         <td class="text-muted">${timeAgo(f.createdAt)}</td>
//         <td><a href="${f.url}" target="_blank" class="btn btn-ghost btn-sm">☁ View</a></td>
//       </tr>`).join('');
//   } catch(err) { toast(err.message, 'error'); }
// }

// async function toggleVisibility(id, el) {
//   try {
//     const res = await api(`/files/${id}/visibility`, { method: 'PUT' });
//     el.textContent = res.isPublic ? '🌐 Public' : '🔒 Private';
//     el.className = `badge ${res.isPublic ? 'badge-green' : 'badge-blue'}`;
//     el.style.cursor = 'pointer';
//     toast(res.isPublic ? 'File is now public' : 'File is now private', 'success');
//   } catch(err) { toast(err.message, 'error'); }
// }

// async function uploadFile(file) {
//   const fd = new FormData();
//   fd.append('file', file);
//   fd.append('isPublic', $('#upload-public').checked ? 'true' : 'false');
//   const headers = {};
//   if (token) headers['Authorization'] = `Bearer ${token}`;
//   const res = await fetch(`${API}/files/upload`, { method: 'POST', headers, body: fd });
//   const data = await res.json();
//   if (!res.ok) throw new Error(data.msg);
//   return data;
// }

// async function handleFileSelect(input) {
//   const file = input.files[0];
//   if (!file) return;
//   toast(`Uploading ${file.name}...`, 'info');
//   try {
//     await uploadFile(file);
//     toast(`✓ Uploaded: ${file.name}`, 'success');
//     loadFiles();
//   } catch(err) { toast(err.message, 'error'); }
// }

// async function deleteFile(id) {
//   if (!confirm('Delete this file from Cloudinary?')) return;
//   try {
//     await api(`/files/${id}`, { method: 'DELETE' });
//     toast('File deleted', 'success');
//     loadFiles();
//   } catch(err) { toast(err.message, 'error'); }
// }

// function setupDropZone() {
//   const zone = $('#drop-zone');
//   if (!zone) return;
//   zone.addEventListener('dragover', e => { e.preventDefault(); zone.classList.add('drag-over'); });
//   zone.addEventListener('dragleave', () => zone.classList.remove('drag-over'));
//   zone.addEventListener('drop', async e => {
//     e.preventDefault(); zone.classList.remove('drag-over');
//     const file = e.dataTransfer.files[0];
//     if (!file) return;
//     toast(`Uploading ${file.name}...`, 'info');
//     try { await uploadFile(file); toast(`✓ Uploaded: ${file.name}`, 'success'); loadFiles(); }
//     catch(err) { toast(err.message, 'error'); }
//   });
//   zone.addEventListener('click', () => $('#file-input').click());
// }

// // ─── Realtime Chat ─────────────────────────────────────────────────
// function initSocket() {
//   socket = io(window.location.origin);
//   socket.on('online-count', count => { $('#online-count').textContent = count; });
//   socket.on('chat-message', msg => appendChatMessage(msg));
// }

// function joinChat() {
//   chatUsername = currentUser ? currentUser.name : '';
//   if (!chatUsername) return toast('Not logged in', 'error');
//   socket.emit('user-join', chatUsername);
//   $('#chat-join-screen').classList.add('hidden');
//   const chatMain = $('#chat-main');
//   chatMain.classList.remove('hidden');
//   chatMain.style.display = 'flex';
// }

// function appendChatMessage(msg) {
//   const wrap = $('#chat-messages');
//   const isMe = msg.user === chatUsername;
//   let html = '';
//   if (msg.type === 'system') {
//     html = `<div class="chat-msg system"><div class="chat-bubble">— ${escapeHtml(msg.text)} —</div></div>`;
//   } else {
//     html = `
//       <div class="chat-msg">
//         ${!isMe ? `<div class="chat-avatar">${(msg.user||'A')[0].toUpperCase()}</div>` : ''}
//         <div class="chat-bubble-wrap" style="${isMe ? 'align-items:flex-end;margin-left:auto' : ''}">
//           ${!isMe ? `<div class="chat-user">${escapeHtml(msg.user)}</div>` : ''}
//           <div class="chat-bubble ${isMe ? 'mine' : ''}">${escapeHtml(msg.text)}</div>
//           <div class="chat-time">${new Date(msg.time).toLocaleTimeString()}</div>
//         </div>
//         ${isMe ? `<div class="chat-avatar" style="background:var(--blue)">${(msg.user||'A')[0].toUpperCase()}</div>` : ''}
//       </div>`;
//   }
//   wrap.insertAdjacentHTML('beforeend', html);
//   wrap.scrollTop = wrap.scrollHeight;
// }

// function sendChatMessage() {
//   const input = $('#chat-input');
//   const text = input.value.trim();
//   if (!text) return;
//   socket.emit('chat-message', { text });
//   input.value = '';
// }

// // ─── Admin Panel ───────────────────────────────────────────────────
// async function loadAdmin() {
//   try {
//     const [users, stats, activity] = await Promise.all([
//       api('/admin/users'), api('/admin/stats'), api('/admin/activity')
//     ]);

//     $('#admin-user-count').textContent = stats.userCount;
//     $('#admin-file-count').textContent = stats.fileCount;
//     $('#admin-doc-count').textContent = stats.docCount;
//     $('#admin-storage').textContent = formatSize(stats.totalStorage);
//     $('#admin-active').textContent = stats.activeToday;

//     // Users table
//     $('#admin-users-tbody').innerHTML = users.map(u => `
//       <tr>
//         <td>
//           <div style="display:flex;align-items:center;gap:8px">
//             <div class="user-avatar" style="width:28px;height:28px;font-size:12px;flex-shrink:0">${u.name[0].toUpperCase()}</div>
//             <div>
//               <div style="font-size:12px;color:var(--text)">${escapeHtml(u.name)}</div>
//               <div style="font-size:11px;color:var(--text-dim)">${escapeHtml(u.email)}</div>
//             </div>
//           </div>
//         </td>
//         <td><span class="badge ${u.role==='admin'?'badge-orange':'badge-blue'}">${u.role}</span></td>
//         <td>
//           <span class="badge ${u.isActive?'badge-green':'badge-red'}">${u.isActive?'Active':'Banned'}</span>
//         </td>
//         <td style="min-width:160px">${storageBar(u.storageUsed||0, u.storageLimit||1073741824)}</td>
//         <td class="text-muted" style="font-size:11px">${u.fileCount} files · ${u.docCount} docs</td>
//         <td class="text-muted">${timeAgo(u.lastLogin)}</td>
//         <td>
//           <div style="display:flex;gap:4px;flex-wrap:wrap">
//             <button class="btn btn-ghost btn-sm" onclick="toggleRole('${u._id}','${u.role}')">${u.role==='admin'?'→ User':'→ Admin'}</button>
//             <button class="btn btn-ghost btn-sm" onclick="toggleStatus('${u._id}',${u.isActive})">${u.isActive?'Ban':'Unban'}</button>
//             ${u._id !== currentUser.id ? `<button class="btn btn-danger btn-sm" onclick="deleteUser('${u._id}')">Del</button>` : '<span class="text-dim" style="font-size:11px;padding:4px">You</span>'}
//           </div>
//         </td>
//       </tr>`).join('');

//     // Activity log
//     $('#admin-activity-log').innerHTML = activity.slice(0, 15).map(a => `
//       <div style="display:flex;align-items:center;gap:10px;padding:8px 0;border-bottom:1px solid var(--border)">
//         <span style="font-size:16px">${activityIcon(a.action)}</span>
//         <div style="flex:1">
//           <span style="font-size:12px;color:var(--accent)">${escapeHtml(a.userName)}</span>
//           <span style="font-size:12px;color:var(--text-muted)"> — ${escapeHtml(a.detail || a.action)}</span>
//         </div>
//         <span style="font-size:11px;color:var(--text-dim)">${timeAgo(a.createdAt)}</span>
//       </div>`).join('');
//   } catch(err) { toast(err.message, 'error'); }
// }

// async function toggleRole(id, currentRole) {
//   const newRole = currentRole === 'admin' ? 'user' : 'admin';
//   try {
//     await api(`/admin/user/${id}/role`, { method: 'PUT', body: JSON.stringify({ role: newRole }) });
//     toast(`Role updated to ${newRole}`, 'success'); loadAdmin();
//   } catch(err) { toast(err.message, 'error'); }
// }

// async function toggleStatus(id, isActive) {
//   try {
//     await api(`/admin/user/${id}/status`, { method: 'PUT', body: JSON.stringify({ isActive: !isActive }) });
//     toast(isActive ? 'User banned' : 'User activated', 'success'); loadAdmin();
//   } catch(err) { toast(err.message, 'error'); }
// }

// async function deleteUser(id) {
//   if (!confirm('Delete user and ALL their data? This cannot be undone.')) return;
//   try {
//     await api(`/admin/user/${id}`, { method: 'DELETE' });
//     toast('User deleted', 'success'); loadAdmin();
//   } catch(err) { toast(err.message, 'error'); }
// }

// // ─── Boot ──────────────────────────────────────────────────────────
// document.addEventListener('DOMContentLoaded', () => {
//   $$('.auth-tab').forEach(tab => {
//     tab.addEventListener('click', () => {
//       $$('.auth-tab').forEach(t => t.classList.remove('active'));
//       $$('.auth-form').forEach(f => f.classList.remove('active'));
//       tab.classList.add('active');
//       $(`#form-${tab.dataset.tab}`).classList.add('active');
//       $$('.auth-error').forEach(e => e.style.display = 'none');
//     });
//   });

//   $('#form-register').addEventListener('submit', doRegister);
//   $('#form-login').addEventListener('submit', doLogin);
//   $('#form-profile')?.addEventListener('submit', saveProfile);
//   $('#form-password')?.addEventListener('submit', changePassword);
//   $('#doc-form')?.addEventListener('submit', addDocument);

//   $('#chat-input')?.addEventListener('keydown', e => {
//     if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); sendChatMessage(); }
//   });

//   setupDropZone();

//   if (token && currentUser) { showApp(); } else { showAuth(); }
// });

// require('dotenv').config();
// const express = require('express');
// const http = require('http');
// const cors = require('cors');
// const path = require('path');
// const mongoose = require('mongoose');
// const { Server } = require('socket.io');

// const app = express();
// const server = http.createServer(app);
// const io = new Server(server, { cors: { origin: '*' } });

// app.use(cors());
// app.use(express.json());

// // ✅ No uploads folder — files go directly to Cloudinary
// app.use(express.static(path.join(__dirname, '..', 'client')));

// // MongoDB Connection
// mongoose
//   .connect(process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/minifirebase')
//   .then(() => console.log('✅ MongoDB connected'))
//   .catch(err => console.error('❌ MongoDB error:', err.message));

// // API Routes
// app.use('/api/auth',  require('./routes/auth'));
// app.use('/api/files', require('./routes/files'));
// app.use('/api/docs',  require('./routes/docs'));
// app.use('/api/admin', require('./routes/admin'));

// app.get('/api/health', (req, res) => res.json({
//   status: 'ok',
//   db: mongoose.connection.readyState === 1 ? 'mongodb connected' : 'mongodb disconnected',
//   storage: 'cloudinary (direct stream)',
//   time: new Date()
// }));

// // Socket.IO — Realtime Chat
// const onlineUsers = new Map();
// io.on('connection', (socket) => {
//   socket.on('user-join', (username) => {
//     onlineUsers.set(socket.id, username);
//     io.emit('online-count', onlineUsers.size);
//     io.emit('chat-message', {
//       type: 'system',
//       text: `${username} joined the room`,
//       time: new Date().toISOString()
//     });
//   });
//   socket.on('chat-message', (data) => {
//     io.emit('chat-message', {
//       type: 'user',
//       user: onlineUsers.get(socket.id) || 'Anonymous',
//       text: data.text,
//       time: new Date().toISOString()
//     });
//   });
//   socket.on('disconnect', () => {
//     const username = onlineUsers.get(socket.id);
//     onlineUsers.delete(socket.id);
//     io.emit('online-count', onlineUsers.size);
//     if (username) {
//       io.emit('chat-message', {
//         type: 'system',
//         text: `${username} left`,
//         time: new Date().toISOString()
//       });
//     }
//   });
// });

// const PORT = process.env.PORT || 5002;
// server.listen(PORT, () => {
//   console.log(`🚀 FlameBase running  → http://localhost:${PORT}`);
//   console.log(`☁️  Storage           → Cloudinary (direct stream, no local disk)`);
//   console.log(`🗄  Database          → MongoDB`);
// });