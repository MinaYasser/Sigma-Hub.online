// ============================================
// SIGMA HUB - Admin Panel Logic
// ============================================

let currentAdmin = null;

// ---- Admin Init ----
document.addEventListener('DOMContentLoaded', () => {
  initTheme();
  initLang();
  initAdminSidebar();

  const page = document.body.getAttribute('data-page');

  // Re-render dynamic data on language switch
  window.addEventListener('sigma-lang-change', () => {
    if (page === 'admin-courses') loadAdminCourses();
    if (page === 'admin-categories') loadAdminCategories();
    if (page === 'admin-subs') loadSubscriptions();
    if (page === 'admin-messages') loadMessages();
    if (page === 'admin-dashboard') initDashboard();
  });

  if (page === 'admin-login') {
    initLoginPage();
    return;
  }


  // All other admin pages require auth
  checkAdmin(page === 'admin-admins').then(({ user, admin }) => {
    currentAdmin = { uid: user.uid, ...admin };

    if (page === 'admin-dashboard') initDashboard();
    if (page === 'admin-courses') initAdminCourses();
    if (page === 'admin-categories') initAdminCategories();
    if (page === 'admin-admins') initAdminAdmins();
    if (page === 'admin-subs') initAdminSubs();
    if (page === 'admin-messages') initAdminMessages();
    if (page === 'admin-settings') initAdminSettings();
  }).catch(err => {
    console.log('Auth check failed:', err);
  });
});

// ---- LOGIN PAGE ----
function initLoginPage() {
  const form = document.getElementById('loginForm');
  if (!form) return;

  // Check if already logged in
  auth.onAuthStateChanged(async (user) => {
    if (user) {
      const adminDoc = await db.collection('admins').doc(user.uid).get();
      if (adminDoc.exists) {
        window.location.href = 'dashboard.html';
      }
    }
  });

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const btn = form.querySelector('button[type="submit"]');
    const email = form.email.value.trim();
    const password = form.password.value;

    btn.disabled = true;
    btn.innerHTML = `<div class="spinner" style="width:20px;height:20px;border-width:2px;margin:0 auto"></div>`;

    try {
      await loginAdmin(email, password);
      showToast('Login successful!', 'success');
      setTimeout(() => {
        window.location.href = 'dashboard.html';
      }, 500);
    } catch (err) {
      console.error('Login error:', err);
      let msg = 'Login failed. Please try again.';
      if (err.code === 'auth/user-not-found' || err.code === 'auth/wrong-password' || err.code === 'auth/invalid-credential') {
        msg = 'Invalid email or password.';
      }
      showToast(msg, 'error');
      btn.disabled = false;
      btn.innerHTML = `<i class="fas fa-sign-in-alt"></i> ${t('admin_login_btn')}`;
    }
  });
}


// ---- DASHBOARD ----
async function initDashboard() {
  try {
    // Load stats
    const [coursesSnap, subsSnap, msgsSnap, adminsSnap] = await Promise.all([
      db.collection('courses').get(),
      db.collection('subscriptions').get(),
      db.collection('messages').get(),
      db.collection('admins').get()
    ]);

    document.getElementById('totalCourses').textContent = coursesSnap.size;
    document.getElementById('totalSubs').textContent = subsSnap.size;
    document.getElementById('totalMsgs').textContent = msgsSnap.size;
    document.getElementById('totalAdmins').textContent = adminsSnap.size;

    // Load recent activity
    loadRecentActivity();
  } catch (err) {
    console.error('Dashboard error:', err);
  }
}

async function loadRecentActivity() {
  const container = document.getElementById('activityList');
  if (!container) return;

  try {
    const [subs, msgs] = await Promise.all([
      db.collection('subscriptions').orderBy('createdAt', 'desc').limit(5).get(),
      db.collection('messages').orderBy('createdAt', 'desc').limit(5).get()
    ]);

    const activities = [];

    subs.forEach(doc => {
      const d = doc.data();
      activities.push({
        type: 'subscription',
        text: `${d.studentName} - ${d.courseName}`,
        time: d.createdAt,
        icon: 'fas fa-user-plus',
        iconClass: 'green'
      });
    });

    msgs.forEach(doc => {
      const d = doc.data();
      activities.push({
        type: 'message',
        text: `${d.name} - ${d.subject}`,
        time: d.createdAt,
        icon: 'fas fa-envelope',
        iconClass: 'blue'
      });
    });

    // Sort by time
    activities.sort((a, b) => {
      const ta = a.time?.toDate?.() || new Date(0);
      const tb = b.time?.toDate?.() || new Date(0);
      return tb - ta;
    });

    if (activities.length === 0) {
      container.innerHTML = `<div class="empty-state"><i class="fas fa-inbox"></i><p>${t('dash_no_activity')}</p></div>`;
      return;
    }

    container.innerHTML = activities.slice(0, 8).map(a => `
      <div class="activity-item">
        <div class="activity-icon ${a.iconClass}"><i class="${a.icon}"></i></div>
        <span class="activity-text">${a.text}</span>
        <span class="activity-time">${formatTime(a.time)}</span>
      </div>
    `).join('');
  } catch (err) {
    console.error('Activity error:', err);
  }
}

// ---- ADMIN COURSES ----
let editingCourseId = null;

async function initAdminCourses() {
  await populateCategoryDropdowns();
  await loadAdminCourses();
}

async function loadAdminCourses() {
  const tbody = document.getElementById('coursesTableBody');
  if (!tbody) return;

  tbody.innerHTML = `<tr><td colspan="6" style="text-align:center;padding:40px"><div class="spinner" style="margin:0 auto"></div></td></tr>`;

  try {
    const [snap, catSnap] = await Promise.all([
      db.collection('courses').orderBy('createdAt', 'desc').get(),
      db.collection('categories').get()
    ]);

    const catMap = {};
    catSnap.forEach(doc => {
      const d = doc.data();
      catMap[doc.id] = localStorage.getItem('sigma-lang') === 'ar' ? d.name_ar : d.name_en;
    });

    if (snap.empty) {
      tbody.innerHTML = `<tr><td colspan="6" class="empty-state"><i class="fas fa-graduation-cap"></i><p>${t('no_courses')}</p></td></tr>`;
      return;
    }

    tbody.innerHTML = '';
    snap.forEach(doc => {
      const c = doc.data();
      const lang = localStorage.getItem('sigma-lang') || 'en';
      const statusClass = c.status === 'active' ? 'badge-success' : 'badge-warning';
      const statusText = c.status === 'active' ? t('course_active') : t('course_inactive');
      let priceText = '';
      if (lang === 'ar') {
        priceText = c.price_ar || (c.price ? c.price + ' ' + t('egp') : t('free'));
      } else {
        priceText = c.price_en || (c.price ? c.price + ' ' + t('egp') : t('free'));
      }

      const titleDisplay = lang === 'ar' ? (c.title_ar || c.title || '') : (c.title_en || c.title || '');

      const tr = document.createElement('tr');
      tr.innerHTML = `
        <td data-label="${t('course_title_label')}"><strong>${titleDisplay}</strong></td>
        <td data-label="${t('course_category')}">${catMap[c.category] || c.category || '-'}</td>
        <td data-label="${t('course_hours')}">${c.hours || 0} ${t('hours')}</td>
        <td data-label="${t('course_price')}">${priceText}</td>
        <td data-label="${t('course_status')}"><span class="badge ${statusClass}">${statusText}</span></td>
        <td data-label="${t('actions')}" class="actions">
          <button class="action-btn" onclick="editCourse('${doc.id}')" title="${t('edit')}"><i class="fas fa-edit"></i></button>
          <button class="action-btn danger" onclick="deleteCourse('${doc.id}')" title="${t('delete')}"><i class="fas fa-trash"></i></button>
        </td>
      `;
      tbody.appendChild(tr);
    });
  } catch (err) {
    console.error('Load courses error:', err);
  }
}

function openCourseModal(isEdit = false) {
  document.getElementById('courseModalTitle').textContent = isEdit ? t('course_edit') : t('course_add');
  document.getElementById('courseSubmitBtn').textContent = isEdit ? t('course_update') : t('course_save');
  openModal('courseModal');
}

function resetCourseForm() {
  editingCourseId = null;
  document.getElementById('courseForm').reset();
  openCourseModal(false);
}

async function editCourse(id) {
  try {
    const doc = await db.collection('courses').doc(id).get();
    if (!doc.exists) return;

    const c = doc.data();
    editingCourseId = id;

    const form = document.getElementById('courseForm');
    form.title_en.value = c.title_en || c.title || '';
    form.title_ar.value = c.title_ar || c.title || '';
    form.description_en.value = c.description_en || c.description || '';
    form.description_ar.value = c.description_ar || c.description || '';
    form.category.value = c.category || 'cybersecurity';
    form.hours.value = c.hours || '';
    form.price_en.value = c.price_en || (c.price && c.price !== 0 ? c.price : '');
    form.price_ar.value = c.price_ar || (c.price && c.price !== 0 ? c.price : '');
    form.imageUrl.value = c.imageUrl || '';
    form.curriculum_en.value = c.curriculum_en || c.curriculum || '';
    form.curriculum_ar.value = c.curriculum_ar || c.curriculum || '';
    form.status.value = c.status || 'active';

    openCourseModal(true);
  } catch (err) {
    console.error('Edit course error:', err);
  }
}

async function saveCourse(e) {
  e.preventDefault();
  const form = e.target;
  const btn = form.querySelector('button[type="submit"]');
  btn.disabled = true;

  const data = {
    title_en: form.title_en.value.trim(),
    title_ar: form.title_ar.value.trim(),
    description_en: form.description_en.value.trim(),
    description_ar: form.description_ar.value.trim(),
    category: form.category.value,
    hours: parseInt(form.hours.value) || 0,
    price_en: form.price_en.value.trim(),
    price_ar: form.price_ar.value.trim(),
    imageUrl: form.imageUrl.value.trim(),
    curriculum_en: form.curriculum_en.value.trim(),
    curriculum_ar: form.curriculum_ar.value.trim(),
    status: form.status.value,
    updatedAt: firebase.firestore.FieldValue.serverTimestamp()
  };

  try {
    if (editingCourseId) {
      await db.collection('courses').doc(editingCourseId).update(data);
      showToast(t('course_updated'), 'success');
    } else {
      data.createdAt = firebase.firestore.FieldValue.serverTimestamp();
      data.createdBy = currentAdmin.uid;
      await db.collection('courses').add(data);
      showToast(t('course_saved'), 'success');
    }

    closeModal('courseModal');
    editingCourseId = null;
    form.reset();
    await loadAdminCourses();
  } catch (err) {
    console.error('Save course error:', err);
    showToast('Error saving course', 'error');
  }

  btn.disabled = false;
}

async function deleteCourse(id) {
  if (!confirm(t('course_delete_confirm'))) return;

  try {
    await db.collection('courses').doc(id).delete();
    showToast(t('course_deleted'), 'success');
    await loadAdminCourses();
  } catch (err) {
    console.error('Delete course error:', err);
    showToast('Error deleting course', 'error');
  }
}

// ---- ADMIN MANAGEMENT ----
async function initAdminAdmins() {
  await loadAdmins();
}

async function loadAdmins() {
  const tbody = document.getElementById('adminsTableBody');
  if (!tbody) return;

  try {
    const snapshot = await db.collection('admins').orderBy('createdAt', 'desc').get();

    tbody.innerHTML = '';
    snapshot.forEach(doc => {
      const a = doc.data();
      const roleClass = a.role === 'super_admin' ? 'badge-danger' : 'badge-primary';
      const roleText = a.role === 'super_admin' ? t('admins_super') : t('admins_regular');
      const isCurrentUser = doc.id === currentAdmin.uid;

      const tr = document.createElement('tr');
      tr.innerHTML = `
        <td data-label="${t('admins_name')}"><strong>${a.displayName || '-'}</strong></td>
        <td data-label="${t('admin_email')}">${a.email}</td>
        <td data-label="${t('admins_role')}"><span class="badge ${roleClass}">${roleText}</span></td>
        <td data-label="${t('subs_date')}">${formatDate(a.createdAt)}</td>
        <td data-label="${t('actions')}" class="actions">
          ${!isCurrentUser && a.role !== 'super_admin' ? `<button class="action-btn danger" onclick="removeAdmin('${doc.id}')" title="${t('delete')}"><i class="fas fa-trash"></i></button>` : '<span style="color:var(--text-muted);font-size:0.8rem">-</span>'}
        </td>
      `;
      tbody.appendChild(tr);
    });
  } catch (err) {
    console.error('Load admins error:', err);
  }
}

async function addAdmin(e) {
  e.preventDefault();
  const form = e.target;
  const btn = form.querySelector('button[type="submit"]');
  btn.disabled = true;

  try {
    await createAdmin(
      form.email.value.trim(),
      form.password.value,
      form.displayName.value.trim(),
      'admin'
    );
    showToast(t('admins_created'), 'success');
    closeModal('adminModal');
    form.reset();
    await loadAdmins();
  } catch (err) {
    console.error('Add admin error:', err);
    showToast(err.message, 'error');
  }

  btn.disabled = false;
}

async function removeAdmin(uid) {
  if (uid === currentAdmin.uid) {
    showToast(t('admins_cannot_delete_self'), 'error');
    return;
  }
  if (!confirm(t('admins_delete_confirm'))) return;

  try {
    await deleteAdmin(uid);
    showToast(t('admins_deleted'), 'success');
    await loadAdmins();
  } catch (err) {
    console.error('Remove admin error:', err);
    showToast('Error removing admin', 'error');
  }
}

// ---- SUBSCRIPTIONS ----
async function initAdminSubs() {
  await loadSubscriptions();
}

async function loadSubscriptions() {
  const tbody = document.getElementById('subsTableBody');
  if (!tbody) return;

  try {
    const snapshot = await db.collection('subscriptions').orderBy('createdAt', 'desc').get();

    if (snapshot.empty) {
      tbody.innerHTML = `<tr><td colspan="6" class="empty-state">${t('subs_no_data')}</td></tr>`;
      return;
    }

    tbody.innerHTML = '';
    snapshot.forEach(doc => {
      const s = doc.data();
      const statusClasses = { new: 'badge-warning', contacted: 'badge-primary', enrolled: 'badge-success' };
      const statusTexts = { new: t('subs_new'), contacted: t('subs_contacted'), enrolled: t('subs_enrolled') };

      const tr = document.createElement('tr');
      tr.innerHTML = `
        <td data-label="${t('subs_student')}"><strong>${s.studentName}</strong><br><small style="color:var(--text-muted)">${s.studentEmail}</small></td>
        <td data-label="${t('contact_phone')}">${s.studentPhone || '-'}</td>
        <td data-label="${t('subs_course')}">${s.courseName}</td>
        <td data-label="${t('subs_date')}">${formatFullDateTime(s.createdAt)}</td>
        <td data-label="${t('sub_message')}" style="max-width:200px"><div style="font-size:0.8rem;color:var(--text-secondary);white-space:normal;line-clamp:2;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden">${s.message || '-'}</div></td>
        <td data-label="${t('subs_status')}">
          <select class="form-select" style="padding:6px 10px;font-size:0.8rem;width:auto" onchange="updateSubStatus('${doc.id}', this.value)">
            <option value="new" ${s.status === 'new' ? 'selected' : ''}>${statusTexts.new}</option>
            <option value="contacted" ${s.status === 'contacted' ? 'selected' : ''}>${statusTexts.contacted}</option>
            <option value="enrolled" ${s.status === 'enrolled' ? 'selected' : ''}>${statusTexts.enrolled}</option>
          </select>
        </td>
        <td data-label="${t('actions')}" class="actions">
          <button class="action-btn danger" onclick="deleteSubscription('${doc.id}')" title="${t('delete')}"><i class="fas fa-trash"></i></button>
        </td>
      `;
      tbody.appendChild(tr);
    });
  } catch (err) {
    console.error('Load subs error:', err);
  }
}

async function updateSubStatus(id, status) {
  try {
    await db.collection('subscriptions').doc(id).update({ status });
  } catch (err) {
    console.error('Update status error:', err);
    showToast('Error updating status', 'error');
  }
}

async function deleteSubscription(id) {
  if (!confirm('Delete this subscription?')) return;
  try {
    await db.collection('subscriptions').doc(id).delete();
    showToast('Deleted!', 'success');
    await loadSubscriptions();
  } catch (err) {
    showToast('Error', 'error');
  }
}

// ---- MESSAGES ----
async function initAdminMessages() {
  await loadMessages();
}

async function loadMessages() {
  const tbody = document.getElementById('msgsTableBody');
  if (!tbody) return;

  try {
    const snapshot = await db.collection('messages').orderBy('createdAt', 'desc').get();

    if (snapshot.empty) {
      tbody.innerHTML = `<tr><td colspan="6" class="empty-state">${t('msgs_no_data')}</td></tr>`;
      return;
    }

    tbody.innerHTML = '';
    snapshot.forEach(doc => {
      const m = doc.data();
      const statusClass = m.status === 'unread' ? 'badge-warning' : 'badge-success';
      const statusText = m.status === 'unread' ? t('msgs_unread') : t('msgs_read');

      const tr = document.createElement('tr');
      tr.innerHTML = `
        <td data-label="${t('msgs_from')}"><strong>${m.name}</strong><br><small style="color:var(--text-muted)">${m.email}</small></td>
        <td data-label="${t('contact_phone')}">${m.phone || '-'}</td>
        <td data-label="${t('msgs_subject')}">${m.subject}</td>
        <td data-label="${t('msgs_date')}">${formatDate(m.createdAt)}</td>
        <td data-label="${t('msgs_status')}"><span class="badge ${statusClass}">${statusText}</span></td>
        <td data-label="${t('actions')}" class="actions">
          <button class="action-btn" onclick="viewMessage('${doc.id}')" title="View"><i class="fas fa-eye"></i></button>
          <button class="action-btn danger" onclick="deleteMessage('${doc.id}')" title="${t('delete')}"><i class="fas fa-trash"></i></button>
        </td>
      `;
      tbody.appendChild(tr);
    });
  } catch (err) {
    console.error('Load messages error:', err);
  }
}

async function viewMessage(id) {
  try {
    const doc = await db.collection('messages').doc(id).get();
    if (!doc.exists) return;

    const m = doc.data();

    // Mark as read
    if (m.status === 'unread') {
      await db.collection('messages').doc(id).update({ status: 'read' });
    }

    const content = document.getElementById('messageContent');
    content.innerHTML = `
      <div style="margin-bottom:var(--space-lg)">
        <strong>${t('msgs_from')}:</strong> ${m.name} (${m.email})
        ${m.phone ? '<br><strong>Phone:</strong> ' + m.phone : ''}
      </div>
      <div style="margin-bottom:var(--space-lg)">
        <strong>${t('msgs_subject')}:</strong> ${m.subject}
      </div>
      <div style="padding:var(--space-lg);background:var(--bg-tertiary);border-radius:var(--radius-md);line-height:1.8">
        ${m.message}
      </div>
      <div style="margin-top:var(--space-md);color:var(--text-muted);font-size:0.85rem">
        ${formatDate(m.createdAt)}
      </div>
    `;

    openModal('messageModal');
    await loadMessages(); // Refresh to show read status
  } catch (err) {
    console.error('View message error:', err);
  }
}

async function deleteMessage(id) {
  if (!confirm('Delete this message?')) return;
  try {
    await db.collection('messages').doc(id).delete();
    showToast('Deleted!', 'success');
    await loadMessages();
  } catch (err) {
    showToast('Error', 'error');
  }
}

async function seedCategories() {
  const initial = [
    { id: 'cybersecurity', name_en: 'Cybersecurity', name_ar: 'الأمن السيبراني' },
    { id: 'ai_data', name_en: 'AI & Data', name_ar: 'الذكاء الاصطناعي' },
    { id: 'german', name_en: 'German Language', name_ar: 'اللغة الألمانية' },
    { id: 'data_analysis', name_en: 'Data Analysis', name_ar: 'تحليل البيانات' },
    { id: 'other', name_en: 'Other', name_ar: 'أخرى' }
  ];

  if (!confirm('Seed initial categories?')) return;
  
  try {
    for (const cat of initial) {
      const { id, ...data } = cat;
      await db.collection('categories').doc(id).set(data);
    }
    showToast('Categories seeded!', 'success');
    await loadAdminCategories();
  } catch (err) {
    console.error('Seed error:', err);
    showToast('Seed failed', 'error');
  }
}

// ---- SETTINGS ----
async function initAdminSettings() {
  await loadSettings();
}

async function loadSettings() {
  try {
    const doc = await db.collection('settings').doc('site').get();
    if (!doc.exists) return;

    const data = doc.data();
    const form = document.getElementById('settingsForm');
    if (!form) return;

    form.siteName.value = data.siteName || '';
    form.siteDescription.value = data.siteDescription || '';
    form.contactEmail.value = data.contactEmail || '';
    form.phone.value = data.phone || '';
    if (form.whatsapp) form.whatsapp.value = data.whatsapp || '';

    if (data.socialLinks) {
      form.facebook.value = data.socialLinks.facebook || '';
      form.instagram.value = data.socialLinks.instagram || '';
      form.twitter.value = data.socialLinks.twitter || '';
      form.linkedin.value = data.socialLinks.linkedin || '';
      form.youtube.value = data.socialLinks.youtube || '';
      form.tiktok.value = data.socialLinks.tiktok || '';
    }
  } catch (err) {
    console.error('Load settings error:', err);
  }
}

async function saveSettings(e) {
  e.preventDefault();
  const form = e.target;
  const btn = form.querySelector('button[type="submit"]');
  btn.disabled = true;

  try {
    await db.collection('settings').doc('site').set({
      siteName: form.siteName.value.trim(),
      siteDescription: form.siteDescription.value.trim(),
      contactEmail: form.contactEmail.value.trim(),
      phone: form.phone.value.trim(),
      whatsapp: form.whatsapp ? form.whatsapp.value.trim() : '',
      socialLinks: {
        facebook: form.facebook.value.trim(),
        instagram: form.instagram.value.trim(),
        twitter: form.twitter.value.trim(),
        linkedin: form.linkedin.value.trim(),
        youtube: form.youtube.value.trim(),
        tiktok: form.tiktok.value.trim()
      }
    }, { merge: true });

    showToast(t('settings_saved'), 'success');
  } catch (err) {
    console.error('Save settings error:', err);
    showToast('Error saving settings', 'error');
  }

  btn.disabled = false;
}
// ---- CATEGORIES ----
let editingCategoryId = null;

async function initAdminCategories() {
  await loadAdminCategories();
}

async function loadAdminCategories() {
  const tbody = document.getElementById('categoriesTableBody');
  if (!tbody) return;

  tbody.innerHTML = `<tr><td colspan="3" style="text-align:center;padding:40px">
    <div class="page-loader">
      <div class="loader-brand">SIGMA <span>HUB</span></div>
      <div class="loader-dots"><span></span><span></span><span></span></div>
    </div>
  </td></tr>`;

  try {
    const snapshot = await db.collection('categories').get();
    tbody.innerHTML = '';

    if (snapshot.empty) {
      tbody.innerHTML = '<tr><td colspan="3" class="empty-state">No categories found</td></tr>';
      return;
    }

    snapshot.forEach(doc => {
      const c = doc.data();
      const tr = document.createElement('tr');
      tr.innerHTML = `
        <td data-label="${t('category_name')}"><strong>${c.name_en}</strong> / ${c.name_ar}</td>
        <td data-label="ID"><code>${doc.id}</code></td>
        <td data-label="${t('actions')}" class="actions">
          <button class="action-btn" onclick="editCategory('${doc.id}')" title="${t('edit')}"><i class="fas fa-edit"></i></button>
          <button class="action-btn danger" onclick="deleteCategory('${doc.id}')" title="${t('delete')}"><i class="fas fa-trash"></i></button>
        </td>
      `;
      tbody.appendChild(tr);
    });
  } catch (err) {
    console.error('Load categories error:', err);
    tbody.innerHTML = '<tr><td colspan="3" style="text-align:center;color:var(--danger)">Error loading categories</td></tr>';
  }
}

function openCategoryModal(isEdit = false) {
  document.getElementById('categoryModalTitle').textContent = isEdit ? t('edit') : t('category_add');
  openModal('categoryModal');
}

async function editCategory(id) {
  try {
    const doc = await db.collection('categories').doc(id).get();
    if (!doc.exists) return;

    const c = doc.data();
    editingCategoryId = id;

    const form = document.getElementById('categoryForm');
    form.name_en.value = c.name_en || '';
    form.name_ar.value = c.name_ar || '';
    form.catId.value = doc.id;
    form.catId.disabled = true;

    openCategoryModal(true);
  } catch (err) {
    console.error('Edit category error:', err);
  }
}

async function saveCategory(e) {
  e.preventDefault();
  const form = e.target;
  const btn = document.getElementById('categorySubmitBtn');
  btn.disabled = true;

  const data = {
    name_en: form.name_en.value.trim(),
    name_ar: form.name_ar.value.trim()
  };

  const customId = form.catId.value.trim();

  try {
    if (editingCategoryId) {
      await db.collection('categories').doc(editingCategoryId).update(data);
    } else {
      if (customId) {
        await db.collection('categories').doc(customId).set(data);
      } else {
        await db.collection('categories').add(data);
      }
    }
    showToast(t('category_saved'), 'success');
    closeModal('categoryModal');
    form.reset();
    form.catId.disabled = false;
    editingCategoryId = null;
    await loadAdminCategories();
  } catch (err) {
    console.error('Save category error:', err);
    showToast('Error saving category', 'error');
  }

  btn.disabled = false;
}

async function deleteCategory(id) {
  if (!confirm(t('category_delete_confirm'))) return;
  try {
    await db.collection('categories').doc(id).delete();
    showToast(t('category_deleted'), 'success');
    await loadAdminCategories();
  } catch (err) {
    console.error('Delete category error:', err);
    showToast('Error deleting', 'error');
  }
}

// ---- HELPER: Load categories for dropdowns ----
async function populateCategoryDropdowns() {
  const dropdowns = document.querySelectorAll('.category-select');
  if (dropdowns.length === 0) return;

  try {
    const snapshot = await db.collection('categories').get();
    const lang = localStorage.getItem('sigma-lang') || 'en';
    
    let options = `<option value="">Select Category</option>`;
    snapshot.forEach(doc => {
      const c = doc.data();
      const label = lang === 'ar' ? c.name_ar : c.name_en;
      options += `<option value="${doc.id}">${label}</option>`;
    });

    dropdowns.forEach(select => {
      const currentVal = select.value;
      select.innerHTML = options;
      if (currentVal) select.value = currentVal;
    });
  } catch (err) {
    console.error('Populate dropdowns error:', err);
  }
}
