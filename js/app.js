// ============================================
// SIGMA HUB - Public Site Logic
// ============================================

document.addEventListener('DOMContentLoaded', () => {
  initCommon();
  loadSiteSettings();

  // Page-specific init
  const page = document.body.getAttribute('data-page');
  if (page === 'home') initHomePage();
  if (page === 'courses') initCoursesPage();
  if (page === 'contact') initContactPage();

  // Re-render dynamic content on language switch
  window.addEventListener('sigma-lang-change', () => {
    if (page === 'home') loadFeaturedCourses();
    if (page === 'courses') loadAllCourses();
  });

  // Register Service Worker for PWA
  if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('/sw.js')
        .then(reg => console.log('Service Worker registered', reg))
        .catch(err => console.log('Service Worker registration failed', err));
    });
  }
});

// ---- HOME PAGE ----
function initHomePage() {
  initParticles();
  loadFeaturedCourses();
  initCounters();
}

async function loadFeaturedCourses() {
  const container = document.getElementById('featuredCourses');
  if (!container) return;

  // Use onSnapshot for immediate cache results
  db.collection('courses').onSnapshot({ includeMetadataChanges: true }, async (snap) => {
    try {
      // Get categories once or use cache
      let catMap = {};
      try {
        const catSnap = await db.collection('categories').get();
        catSnap.forEach(doc => catMap[doc.id] = doc.data());
      } catch (catErr) {
        console.warn('Could not load categories:', catErr);
        // Continue with empty catMap instead of crashing
      }

      const courses = [];
      snap.forEach(doc => {
        const d = doc.data();
        if (d.status === 'active') courses.push({ id: doc.id, ...d });
      });

      // Sort by createdAt descending
      courses.sort((a, b) => {
        const ta = a.createdAt?.toDate?.() || new Date(0);
        const tb = b.createdAt?.toDate?.() || new Date(0);
        return tb - ta;
      });

      if (courses.length === 0) {
        container.innerHTML = `<div class="empty-state" style="grid-column: 1/-1;">
          <i class="fas fa-graduation-cap"></i>
          <p data-i18n="no_courses">${t('no_courses')}</p>
        </div>`;
        return;
      }

      container.innerHTML = '';
      courses.slice(0, 6).forEach(course => {
        container.appendChild(createCourseCard(course, catMap));
      });
    } catch (err) {
      console.error('Error processing featured courses:', err);
    }
  }, (err) => {
    console.error('Error loading featured courses:', err);
    // Don't show error immediately if we might have cached data coming
    // or if it's a transient connection issue
    if (!container.innerHTML.includes('card')) {
      let msg = t('no_courses');
      if (err.code === 'unavailable' || err.code === 'deadline-exceeded') {
        msg = 'Connecting to database... Please wait.';
      }
      container.innerHTML = `<div class="empty-state" style="grid-column: 1/-1;">
        <i class="fas fa-sync fa-spin"></i>
        <p>${msg}</p>
      </div>`;
    }
  });
}

function initCounters() {
  const observer = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        const counters = entry.target.querySelectorAll('.stat-number');
        counters.forEach(counter => {
          const target = parseInt(counter.getAttribute('data-target')) || 0;
          animateCounter(counter, target);
        });
        observer.unobserve(entry.target);
      }
    });
  }, { threshold: 0.3 });

  const statsSection = document.querySelector('.stats');
  if (statsSection) observer.observe(statsSection);
}

// ---- COURSES PAGE ----
let allCourses = [];
let activeFilter = 'all';

async function initCoursesPage() {
  await loadAllCourses();
  // initFilters is now handled inside loadAllCourses -> renderCategoryFilters
  initSearch();
}

async function loadAllCourses() {
  const container = document.getElementById('coursesGrid');
  if (!container) return;

  container.innerHTML = `
    <div class="page-loader" style="grid-column:1/-1">
      <div class="loader-brand">SIGMA <span>HUB</span></div>
      <div class="loader-dots"><span></span><span></span><span></span></div>
    </div>`;

  // Use onSnapshot for all courses to support "bring what you can" from cache
  db.collection('courses').onSnapshot({ includeMetadataChanges: true }, async (snap) => {
    try {
      // Get categories (usually fast or cached)
      let catMap = {};
      try {
        const catsSnap = await db.collection('categories').get();
        catsSnap.forEach(doc => catMap[doc.id] = doc.data());
      } catch (catErr) {
        console.warn('Could not load categories for courses page:', catErr);
      }

      allCourses = [];
      snap.forEach(doc => {
        const d = doc.data();
        if (d.status === 'active') allCourses.push({ id: doc.id, ...d });
      });

      // Sort by createdAt descending
      allCourses.sort((a, b) => {
        const ta = a.createdAt?.toDate?.() || new Date(0);
        const tb = b.createdAt?.toDate?.() || new Date(0);
        return tb - ta;
      });

      renderCategoryFilters(catMap);
      renderCourses(allCourses, catMap);
    } catch (err) {
      console.error('Error processing courses snapshot:', err);
    }
  }, (err) => {
    console.error('Error loading courses:', err);
    // Only show error if the grid is empty
    if (!container.innerHTML.includes('card')) {
      let msg = t('no_courses');
      let icon = 'fa-sync fa-spin';
      
      if (err.code === 'unavailable' || err.code === 'deadline-exceeded') {
        msg = 'Database unreachable. Retrying connection...';
      } else if (err.code === 'permission-denied') {
        msg = 'Access denied. Check your Firestore Security Rules.';
        icon = 'fa-lock';
      }

      container.innerHTML = `<div class="empty-state" style="grid-column:1/-1"><i class="fas ${icon}"></i><p>${msg}</p></div>`;
    }
  });
}

function renderCategoryFilters(catMap) {
  const container = document.getElementById('categoryFilters');
  if (!container) return;

  const lang = localStorage.getItem('sigma-lang') || 'en';
  
  // Start with "All"
  let html = `<button class="filter-chip ${activeFilter === 'all' ? 'active' : ''}" data-filter="all" data-i18n="filter_all">${t('filter_all') || 'All'}</button>`;
  
  Object.keys(catMap).forEach(id => {
    const cat = catMap[id];
    const label = lang === 'ar' ? cat.name_ar : cat.name_en;
    html += `<button class="filter-chip ${activeFilter === id ? 'active' : ''}" data-filter="${id}">${label}</button>`;
  });

  container.innerHTML = html;

  // Re-init click events
  container.querySelectorAll('.filter-chip').forEach(chip => {
    chip.addEventListener('click', () => {
      container.querySelectorAll('.filter-chip').forEach(c => c.classList.remove('active'));
      chip.classList.add('active');
      activeFilter = chip.getAttribute('data-filter');
      applyFilters();
    });
  });
}

function renderCourses(courses, catMap) {
  const container = document.getElementById('coursesGrid');
  if (!container) return;

  if (courses.length === 0) {
    container.innerHTML = `<div class="empty-state" style="grid-column:1/-1"><i class="fas fa-search"></i><p>${t('no_courses')}</p></div>`;
    return;
  }

  container.innerHTML = '';
  courses.forEach(course => {
    container.appendChild(createCourseCard(course, catMap));
  });
}

function createCourseCard(course, catMap = {}) {
  const lang = localStorage.getItem('sigma-lang') || 'en';
  const card = document.createElement('div');
  card.className = 'card reveal visible';
  card.style.cursor = 'pointer';
  card.onclick = function(e) {
    if (e.target.closest('button')) return;
    window.location.href = 'course-detail.html?id=' + course.id;
  };

  const catData = catMap[course.category] || { name_en: 'Other', name_ar: 'أخرى' };
  const catLabel = lang === 'ar' ? catData.name_ar : catData.name_en;

  let priceDisplay = '';
  if (lang === 'ar') {
    priceDisplay = course.price_ar || (course.price ? course.price + ' ' + t('egp') : t('free'));
  } else {
    priceDisplay = course.price_en || (course.price ? course.price + ' ' + t('egp') : t('free'));
  }

  const defaultImg = 'https://images.unsplash.com/photo-1516321318423-f06f85e504b3?w=600&h=400&fit=crop';

  const titleDisplay = lang === 'ar' ? (course.title_ar || course.title || '') : (course.title_en || course.title || '');
  const descDisplay = lang === 'ar' ? (course.description_ar || course.description || '') : (course.description_en || course.description || '');

  card.innerHTML = `
    <img class="card-img" src="${getDirectImageUrl(course.imageUrl) || defaultImg}" alt="${titleDisplay}" onerror="this.src='${defaultImg}'">
    <div class="card-body">
      <span class="card-badge"><i class="fas fa-tag"></i> ${catLabel}</span>
      <h3 class="card-title">${titleDisplay}</h3>
      <p class="card-text">${descDisplay}</p>
      <div class="card-meta">
        <span><i class="fas fa-clock"></i> ${course.hours || 0} ${t('hours')}</span>
        <span><i class="fas fa-money-bill-wave"></i> ${priceDisplay}</span>
      </div>
      <div style="display:flex;gap:var(--space-sm);margin-top:var(--space-md)">
        <a href="course-detail.html?id=${course.id}" class="btn btn-outline-primary btn-sm" style="flex:1;text-align:center" onclick="event.stopPropagation()">
          <i class="fas fa-eye"></i> ${t('view_details') || (lang === 'ar' ? 'التفاصيل' : 'Details')}
        </a>
        <button class="btn btn-primary btn-sm" style="flex:1" onclick="event.stopPropagation();openSubscribeModal('${course.id}', '${titleDisplay.replace(/'/g, "\\'")}')">
          <i class="fas fa-paper-plane"></i> ${t('subscribe')}
        </button>
      </div>
    </div>
  `;
  return card;
}

function initFilters() {
  document.querySelectorAll('.filter-chip').forEach(chip => {
    chip.addEventListener('click', () => {
      document.querySelectorAll('.filter-chip').forEach(c => c.classList.remove('active'));
      chip.classList.add('active');
      activeFilter = chip.getAttribute('data-filter');
      applyFilters();
    });
  });
}

function initSearch() {
  const searchInput = document.getElementById('courseSearch');
  if (searchInput) {
    searchInput.addEventListener('input', () => applyFilters());
  }
}

function applyFilters() {
  const searchTerm = (document.getElementById('courseSearch')?.value || '').toLowerCase();
  let filtered = allCourses;

  if (activeFilter !== 'all') {
    filtered = filtered.filter(c => c.category === activeFilter);
  }

  if (searchTerm) {
    filtered = filtered.filter(c =>
      (c.title_en || c.title || '').toLowerCase().includes(searchTerm) ||
      (c.title_ar || c.title || '').toLowerCase().includes(searchTerm) ||
      (c.description_en || c.description || '').toLowerCase().includes(searchTerm) ||
      (c.description_ar || c.description || '').toLowerCase().includes(searchTerm)
    );
  }

  renderCourses(filtered);
}

// ---- SUBSCRIPTION MODAL ----
function openSubscribeModal(courseId, courseTitle) {
  document.getElementById('subCourseId').value = courseId;
  document.getElementById('subCourseName').value = courseTitle;
  document.getElementById('subModalTitle').textContent = t('sub_title') + ': ' + courseTitle;
  document.getElementById('subscribeForm').reset();
  document.getElementById('subCourseId').value = courseId;
  document.getElementById('subCourseName').value = courseTitle;
  openModal('subscribeModal');
}

async function submitSubscription(e) {
  e.preventDefault();
  const form = e.target;
  const btn = form.querySelector('button[type="submit"]');
  btn.disabled = true;
  btn.innerHTML = `<div class="spinner" style="width:20px;height:20px;border-width:2px;margin:0 auto"></div>`;

  try {
    await db.collection('subscriptions').add({
      courseId: form.courseId.value,
      courseName: form.courseName.value,
      studentName: form.studentName.value,
      studentEmail: form.studentEmail.value,
      studentPhone: form.studentPhone.value,
      message: form.message.value || '',
      status: 'new',
      createdAt: firebase.firestore.FieldValue.serverTimestamp()
    });

    closeModal('subscribeModal');
    showToast(t('sub_success'), 'success');
    form.reset();
  } catch (err) {
    console.error('Subscription error:', err);
    showToast('Error submitting application', 'error');
  }

  btn.disabled = false;
  btn.innerHTML = `<i class="fas fa-paper-plane"></i> ${t('sub_submit')}`;
}

// ---- CONTACT PAGE ----
function initContactPage() {
  // Contact form is handled by submitContactForm
}

async function submitContactForm(e) {
  e.preventDefault();
  const form = e.target;
  const btn = form.querySelector('button[type="submit"]');
  btn.disabled = true;
  btn.innerHTML = `<div class="spinner" style="width:20px;height:20px;border-width:2px;margin:0 auto"></div>`;

  try {
    await db.collection('messages').add({
      name: form.contactName.value,
      email: form.contactEmail.value,
      phone: form.contactPhone.value || '',
      subject: form.contactSubject.value,
      message: form.contactMessage.value,
      status: 'unread',
      createdAt: firebase.firestore.FieldValue.serverTimestamp()
    });

    showToast(t('contact_success'), 'success');
    form.reset();
  } catch (err) {
    console.error('Contact form error:', err);
    showToast('Error sending message', 'error');
  }

  btn.disabled = false;
  btn.innerHTML = `<i class="fas fa-paper-plane"></i> ${t('contact_submit')}`;
}
