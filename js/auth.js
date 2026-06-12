// ============================================
// SIGMA HUB - Authentication System
// ============================================

// ---- Check if user is admin ----
async function checkAdmin(requireSuper = false) {
  return new Promise((resolve, reject) => {
    auth.onAuthStateChanged(async (user) => {
      if (!user) {
        window.location.href = 'login.html';
        reject('Not authenticated');
        return;
      }

      try {
        const adminDoc = await db.collection('admins').doc(user.uid).get();
        if (!adminDoc.exists) {
          auth.signOut();
          window.location.href = 'login.html';
          reject('Not an admin');
          return;
        }

        const adminData = adminDoc.data();

        if (requireSuper && adminData.role !== 'super_admin') {
          showToast(t('admins_only_super'), 'error');
          window.location.href = 'dashboard.html';
          reject('Not super admin');
          return;
        }

        // Update sidebar user info
        const userName = document.querySelector('.user-name');
        const userRole = document.querySelector('.user-role');
        const userAvatar = document.querySelector('.sidebar-user .avatar');

        if (userName) userName.textContent = adminData.displayName || adminData.email;
        if (userRole) userRole.textContent = adminData.role === 'super_admin' ? t('admins_super') : t('admins_regular');
        if (userAvatar) userAvatar.textContent = (adminData.displayName || adminData.email)[0].toUpperCase();

        // Hide admins link for non-super admins
        if (adminData.role !== 'super_admin') {
          const adminsLink = document.querySelector('.admin-only');
          if (adminsLink) adminsLink.style.display = 'none';
        }

        resolve({ user, admin: adminData });
      } catch (err) {
        console.error('Auth check error:', err);
        reject(err);
      }
    });
  });
}

// ---- Login ----
async function loginAdmin(email, password) {
  try {
    const result = await auth.signInWithEmailAndPassword(email, password);

    // Verify admin document exists
    const adminDoc = await db.collection('admins').doc(result.user.uid).get();
    if (!adminDoc.exists) {
      await auth.signOut();
      throw new Error('Not authorized as admin');
    }

    return result.user;
  } catch (err) {
    throw err;
  }
}

// ---- Logout ----
async function logoutAdmin() {
  try {
    await auth.signOut();
    window.location.href = 'login.html';
  } catch (err) {
    console.error('Logout error:', err);
  }
}

// ---- Create Admin (Super Admin only) ----
async function createAdmin(email, password, displayName, role = 'admin') {
  try {
    // We need a cloud function for creating users without signing out current user
    // For simplicity, we'll use a secondary app instance
    const secondaryApp = firebase.initializeApp(firebaseConfig, 'Secondary');
    const secondaryAuth = secondaryApp.auth();

    const result = await secondaryAuth.createUserWithEmailAndPassword(email, password);

    // Create admin document
    await db.collection('admins').doc(result.user.uid).set({
      email: email,
      displayName: displayName,
      role: role,
      createdAt: firebase.firestore.FieldValue.serverTimestamp(),
      createdBy: auth.currentUser.uid
    });

    await secondaryAuth.signOut();
    await secondaryApp.delete();

    return result.user;
  } catch (err) {
    // Clean up secondary app on error
    try {
      const app = firebase.app('Secondary');
      await app.delete();
    } catch(e) {}
    throw err;
  }
}

// ---- Delete Admin ----
async function deleteAdmin(uid) {
  try {
    await db.collection('admins').doc(uid).delete();
    // Note: The Firebase Auth user still exists but can't access admin panel
    // For full deletion, you'd need a Cloud Function
    return true;
  } catch (err) {
    throw err;
  }
}

