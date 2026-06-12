// ============================================
// SIGMA HUB - Utility Functions
// ============================================

// ---- Theme Management ----
function initTheme() {
  const saved = localStorage.getItem('sigma-theme') || 'dark';
  setTheme(saved);
}

function setTheme(theme) {
  document.documentElement.setAttribute('data-theme', theme);
  localStorage.setItem('sigma-theme', theme);
  const icon = document.getElementById('themeIcon');
  if (icon) {
    icon.className = theme === 'dark' ? 'fas fa-sun' : 'fas fa-moon';
  }
}

function toggleTheme() {
  const current = document.documentElement.getAttribute('data-theme');
  setTheme(current === 'dark' ? 'light' : 'dark');
}

// ---- Language Management ----
function initLang() {
  const saved = localStorage.getItem('sigma-lang') || 'en';
  setLang(saved);
}

function setLang(lang) {
  localStorage.setItem('sigma-lang', lang);
  document.documentElement.setAttribute('dir', lang === 'ar' ? 'rtl' : 'ltr');
  document.documentElement.setAttribute('lang', lang);

  // Update font
  if (lang === 'ar') {
    document.documentElement.style.setProperty('--font-family', "var(--font-ar)");
  } else {
    document.documentElement.style.setProperty('--font-family', "var(--font-en)");
  }

  const btn = document.getElementById('langBtn');
  if (btn) {
    btn.textContent = lang === 'ar' ? 'EN' : 'عربي';
  }

  applyTranslations(lang);
}

function toggleLang() {
  const current = localStorage.getItem('sigma-lang') || 'en';
  const newLang = current === 'ar' ? 'en' : 'ar';
  setLang(newLang);
  
  // Trigger custom event for dynamic content re-rendering
  window.dispatchEvent(new CustomEvent('sigma-lang-change', { detail: { lang: newLang } }));
}

function applyTranslations(lang) {
  const t = translations[lang];
  if (!t) return;

  document.querySelectorAll('[data-i18n]').forEach(el => {
    const key = el.getAttribute('data-i18n');
    if (t[key]) {
      el.textContent = t[key];
    }
  });

  document.querySelectorAll('[data-i18n-placeholder]').forEach(el => {
    const key = el.getAttribute('data-i18n-placeholder');
    if (t[key]) {
      el.setAttribute('placeholder', t[key]);
    }
  });

  document.querySelectorAll('[data-i18n-title]').forEach(el => {
    const key = el.getAttribute('data-i18n-title');
    if (t[key]) {
      el.setAttribute('title', t[key]);
    }
  });
}

function t(key) {
  const lang = localStorage.getItem('sigma-lang') || 'en';
  return translations[lang]?.[key] || translations['en']?.[key] || key;
}

// ---- Toast Notifications ----
function showToast(message, type = 'info') {
  let container = document.getElementById('toastContainer');
  if (!container) {
    container = document.createElement('div');
    container.id = 'toastContainer';
    container.className = 'toast-container';
    document.body.appendChild(container);
  }

  const icons = {
    success: 'fas fa-check-circle',
    error: 'fas fa-exclamation-circle',
    warning: 'fas fa-exclamation-triangle',
    info: 'fas fa-info-circle'
  };

  const toast = document.createElement('div');
  toast.className = `toast ${type}`;
  toast.innerHTML = `<i class="${icons[type] || icons.info}"></i><span>${message}</span>`;
  container.appendChild(toast);

  setTimeout(() => {
    toast.style.opacity = '0';
    toast.style.transform = 'translateX(100%)';
    setTimeout(() => toast.remove(), 300);
  }, 4000);
}

// ---- Modal Management ----
function openModal(id) {
  const modal = document.getElementById(id);
  if (modal) {
    modal.classList.add('active');
    document.body.style.overflow = 'hidden';
  }
}

function closeModal(id) {
  const modal = document.getElementById(id);
  if (modal) {
    modal.classList.remove('active');
    document.body.style.overflow = '';
  }
}

// Close modal on overlay click
document.addEventListener('click', (e) => {
  if (e.target.classList.contains('modal-overlay')) {
    e.target.classList.remove('active');
    document.body.style.overflow = '';
  }
});

// ---- Navbar Scroll Effect ----
function initNavbarScroll() {
  const navbar = document.querySelector('.navbar');
  if (!navbar) return;

  window.addEventListener('scroll', () => {
    if (window.scrollY > 50) {
      navbar.classList.add('scrolled');
    } else {
      navbar.classList.remove('scrolled');
    }
  });
}

// ---- Mobile Menu ----
function initMobileMenu() {
  const toggle = document.getElementById('mobileToggle');
  const navLinks = document.getElementById('navLinks');

  if (toggle && navLinks) {
    toggle.addEventListener('click', function(e) {
      e.preventDefault();
      e.stopPropagation();
      this.classList.toggle('active');
      navLinks.classList.toggle('active');
    });

    // Close menu on link click
    navLinks.querySelectorAll('a').forEach(link => {
      link.addEventListener('click', () => {
        toggle.classList.remove('active');
        navLinks.classList.remove('active');
      });
    });

    // Close menu on outside click
    document.addEventListener('click', (e) => {
      if (!toggle.contains(e.target) && !navLinks.contains(e.target)) {
        toggle.classList.remove('active');
        navLinks.classList.remove('active');
      }
    });
  }
}

// ---- Scroll Reveal ----
function initScrollReveal() {
  const observer = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add('visible');
      }
    });
  }, { threshold: 0.1, rootMargin: '0px 0px -50px 0px' });

  document.querySelectorAll('.reveal').forEach(el => observer.observe(el));
}

// ---- Particles ----
function initParticles() {
  const container = document.querySelector('.hero-particles');
  if (!container) return;

  for (let i = 0; i < 30; i++) {
    const particle = document.createElement('div');
    particle.className = 'particle';
    particle.style.left = Math.random() * 100 + '%';
    particle.style.animationDuration = (5 + Math.random() * 10) + 's';
    particle.style.animationDelay = Math.random() * 5 + 's';
    particle.style.width = (2 + Math.random() * 4) + 'px';
    particle.style.height = particle.style.width;
    container.appendChild(particle);
  }
}

// ---- Date Formatting ----
function formatDate(timestamp) {
  if (!timestamp) return '-';
  const date = timestamp.toDate ? timestamp.toDate() : new Date(timestamp);
  const lang = localStorage.getItem('sigma-lang') || 'en';
  return date.toLocaleDateString(lang === 'ar' ? 'ar-EG' : 'en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric'
  });
}

function formatFullDateTime(timestamp) {
  if (!timestamp) return '-';
  const date = timestamp.toDate ? timestamp.toDate() : new Date(timestamp);
  const lang = localStorage.getItem('sigma-lang') || 'en';
  
  const datePart = date.toLocaleDateString(lang === 'ar' ? 'ar-EG' : 'en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric'
  });
  
  const timePart = date.toLocaleTimeString(lang === 'ar' ? 'ar-EG' : 'en-US', {
    hour: 'numeric',
    minute: '2-digit',
    hour12: true
  });
  
  return `${datePart} | ${timePart}`;
}

function formatTime(timestamp) {
  if (!timestamp) return '';
  const date = timestamp.toDate ? timestamp.toDate() : new Date(timestamp);
  const now = new Date();
  const diff = Math.floor((now - date) / 1000);

  if (diff < 60) return t('just_now') || 'Just now';
  if (diff < 3600) return Math.floor(diff / 60) + 'm ago';
  if (diff < 86400) return Math.floor(diff / 3600) + 'h ago';
  return formatDate(timestamp);
}

// ---- Counter Animation ----
function animateCounter(el, target) {
  let current = 0;
  const increment = target / 60;
  const timer = setInterval(() => {
    current += increment;
    if (current >= target) {
      current = target;
      clearInterval(timer);
    }
    el.textContent = Math.floor(current) + '+';
  }, 20);
}

function formatWhatsAppNumber(number) {
  if (!number) return '';
  let clean = number.replace(/\D/g, ''); // Keep only digits
  // Handle Egyptian local format (01...)
  if (clean.startsWith('01') && clean.length === 11) {
    clean = '2' + clean;
  }
  return clean;
}

// ---- WhatsApp Button ----
function initWhatsAppButton(number) {
  if (!number) return;
  
  // Remove existing button if any
  const existing = document.querySelector('.whatsapp-btn');
  if (existing) existing.remove();

  const cleanNumber = formatWhatsAppNumber(number);
  const btn = document.createElement('a');
  btn.href = `https://wa.me/${cleanNumber}`;
  btn.className = 'whatsapp-btn';
  btn.target = '_blank';
  btn.setAttribute('aria-label', 'Contact on WhatsApp');
  btn.innerHTML = '<i class="fab fa-whatsapp"></i>';
  
  document.body.appendChild(btn);
}

// ---- Load Site Settings ----
function loadSiteSettings() {
  // Use onSnapshot for real-time updates and cache support
  db.collection('settings').doc('site').onSnapshot((doc) => {
    if (doc.exists) {
      const data = doc.data();
      window.siteSettings = data;

      // Update footer email
      document.querySelectorAll('.site-email').forEach(el => {
        el.textContent = data.contactEmail || '';
        if (el.tagName === 'A') el.href = 'mailto:' + (data.contactEmail || '');
      });

      // Update footer phone
      document.querySelectorAll('.site-phone').forEach(el => {
        el.textContent = data.phone || '';
        if (el.tagName === 'A') el.href = 'tel:' + (data.phone || '');
      });

      // Update social links
      if (data.socialLinks) {
        Object.keys(data.socialLinks).forEach(platform => {
          const link = document.querySelector(`.social-${platform}`);
          if (link && data.socialLinks[platform]) {
            link.href = data.socialLinks[platform];
            link.style.display = '';
          } else if (link) {
            link.style.display = 'none';
          }
        });
      }

      // Update WhatsApp links
      if (data.whatsapp) {
        initWhatsAppButton(data.whatsapp);
        document.querySelectorAll('.site-whatsapp').forEach(el => {
          el.textContent = data.whatsapp;
          if (el.tagName === 'A') {
            el.href = `https://wa.me/${formatWhatsAppNumber(data.whatsapp)}`;
          }
        });
      }
    } else {
      console.warn('Site settings document missing.');
    }
  }, (err) => {
    console.error('Error loading site settings:', err);
  });
}

// ---- Admin Sidebar Toggle (Mobile) ----
function initAdminSidebar() {
  const toggleBtn = document.querySelector('.sidebar-toggle-btn');
  const closeBtn = document.querySelector('.sidebar-close-btn');
  const sidebar = document.querySelector('.admin-sidebar');
  const overlay = document.querySelector('.sidebar-overlay');

  const openSidebar = () => {
    sidebar.classList.add('active');
    if (overlay) overlay.classList.add('active');
  };

  const closeSidebar = () => {
    sidebar.classList.remove('active');
    if (overlay) overlay.classList.remove('active');
  };

  if (toggleBtn && sidebar) {
    toggleBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      openSidebar();
    });
  }

  if (closeBtn) {
    closeBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      closeSidebar();
    });
  }

  if (overlay) {
    overlay.addEventListener('click', closeSidebar);
  }
}

// ---- Common Init ----
function initCommon() {
  initTheme();
  initLang();
  initNavbarScroll();
  initMobileMenu();
  initScrollReveal();
}

// ---- Google Drive Image Helper ----
function getDirectImageUrl(url) {
  if (!url) return '';
  
  // Google Drive patterns
  const drivePatterns = [
    /\/file\/d\/([^\/?]+)/,
    /\/d\/([^\/?]+)/,
    /id=([^\/?&]+)/
  ];

  for (const pattern of drivePatterns) {
    const match = url.match(pattern);
    if (match && match[1]) {
      const fileId = match[1];
      // Return the direct link format
      return `https://lh3.googleusercontent.com/d/${fileId}`;
    }
  }

  return url; // Return original if not a Drive link
}

