# 🛡️ Sigma Hub (سيجما هاب)

<p align="center">
  <strong>Professional Academy Website for Technology, Cybersecurity, AI, & Language Courses.</strong><br>
  <em>موقع أكاديمية احترافي لدورات التكنولوجيا، الأمن السيبراني، الذكاء الاصطناعي، واللغات.</em>
</p>

<hr />

## 🌐 English Description

**Sigma Hub** is a premium, modern, and highly interactive multi-language (English/Arabic) Progressive Web App (PWA) built to showcase and manage academy courses, specifically focusing on **Cybersecurity, AI & Data Science, and German Language courses**. 

It features a robust back-end powered by **Firebase** (Firestore and Auth) and is optimized for super-fast delivery and simple deployment on platforms like Netlify.

### ✨ Key Features
*   **Modern Premium UI:** Stunning dark/light themes, sleek glassmorphism cards, micro-animations, and full responsiveness across mobile, tablet, and desktop screens.
*   **Bilingual System (Arabic/English):** Full RTL/LTR support with instant language switching (stored in client translation system).
*   **Dynamic Courses & Catalog:** Courses are fetched in real-time from Firebase Firestore.
*   **Powerful Admin Dashboard:** A secure control panel allowing administrators to:
    *   Manage courses (Create, Read, Update, Delete).
    *   Monitor and manage student subscriptions to courses.
    *   Manage category listings.
    *   Read contact/support messages.
    *   Manage administrative accounts.
*   **Progressive Web App (PWA) Ready:** Equipped with Service Worker caching (`sw.js`) and Web Manifest (`manifest.json`) for installing the app on mobile or desktop and offline availability.
*   **Firebase Integration:** Pre-configured database integration and Firestore Security Rules.
*   **Netlify Ready:** Pre-configured `netlify.toml` for seamless single-page application and static routing.

---

## 🌐 الوصف باللغة العربية

**سيجما هاب (Sigma Hub)** هو موقع ويب وتطبيق ويب تقدمي (PWA) احترافي، حديث، وتفاعلي يدعم اللغتين العربية والإنجليزية. تم تصميمه لعرض وإدارة دورات الأكاديمية، لا سيما في مجالات **الأمن السيبراني، الذكاء الاصطناعي وعلوم البيانات، واللغة الألمانية**.

يتميز الموقع بخلفية برمجية قوية تعتمد على **Firebase** (Firestore و Auth) كما أنه مهيأ للتحميل السريع والنشر البسيط على منصات مثل Netlify.

### ✨ الميزات الرئيسية
*   **واجهة مستخدم حديثة وفاخرة:** مظهر داكن/مضيء جذاب، وتأثيرات زجاجية (Glassmorphism)، ورسوم متحركة دقيقة، وتوافق تام مع الهواتف الذكية والأجهزة اللوحية والحواسيب.
*   **نظام ثنائي اللغة (عربي/إنجليزي):** دعم كامل للاتجاهات من اليمين إلى اليسار (RTL) ومن اليسار إلى اليمين (LTR) مع تبديل فوري للغة.
*   **دليل دورات تفاعلي وسريع:** يتم جلب الدورات وتحديثها في الوقت الفعلي من قاعدة بيانات Firebase Firestore.
*   **لوحة تحكم للمسؤولين (Admin Dashboard):** لوحة تحكم آمنة تتيح للمسؤولين:
    *   إدارة الدورات التدريبية (إضافة، تعديل، حذف، وعرض).
    *   متابعة وإدارة طلبات اشتراك الطلاب في الدورات.
    *   إدارة فئات الكورسات وتصنيفاتها.
    *   استقبال وقراءة رسائل اتصل بنا والدعم الفني.
    *   إدارة حسابات المسؤولين الآخرين.
*   **تطبيق ويب تقدمي (PWA):** مجهز بملف Service Worker للتخزين المؤقت وتصفح الموقع بدون إنترنت، بالإضافة إلى ملف Manifest لتثبيت الموقع كتطبيق على الهاتف أو الحاسوب.
*   **تكامل كامل مع Firebase:** يحتوي على إعدادات Firestore و قواعد الحماية الأمنية المجهزة مسبقاً (`firestore.rules`).
*   **جاهز للنشر على Netlify:** ملف `netlify.toml` مدمج لتهيئة التوجيه والنشر المباشر.

---

## 🛠️ Technology Stack | التقنيات المستخدمة
*   **Frontend:** HTML5, Semantic CSS3 (Custom variables, responsive grid, glassmorphism), Vanilla JavaScript (ES6+).
*   **Database & Auth:** Firebase Firestore (NoSQL database) & Firebase Authentication.
*   **PWA Features:** Service Worker (`sw.js`), Manifest (`manifest.json`), Apple Mobile Web Tags.
*   **Icons & Fonts:** FontAwesome 6.5.1, Google Fonts (Inter, Outfit, Cairo for Arabic).
*   **Deployment:** Netlify CLI / GitHub integration.

---

## 🚀 Setup & Installation | الإعداد والتشغيل المحلي

### 1. Firebase Configuration | إعدادات قاعدة البيانات
Before running the website, you must set up your Firebase project:
1. Create a Firebase project in the [Firebase Console](https://console.firebase.google.com/).
2. Enable **Firestore Database** in test or production mode.
3. Enable **Authentication** (Email/Password provider).
4. Register a Web App in Firebase and copy the configuration keys.
5. Create a file or update the configuration in [js/firebase-config.js](file:///c:/Users/minay/OneDrive/Desktop/sigma-hub.online/js/firebase-config.js):
   ```javascript
   const firebaseConfig = {
     apiKey: "YOUR_API_KEY",
     authDomain: "YOUR_AUTH_DOMAIN",
     projectId: "YOUR_PROJECT_ID",
     storageBucket: "YOUR_STORAGE_BUCKET",
     messagingSenderId: "YOUR_MESSAGING_SENDER_ID",
     appId: "YOUR_APP_ID"
   };
   ```

### 2. Firestore Security Rules | قواعد حماية Firestore
Publish the security rules located in the [firestore.rules](file:///c:/Users/minay/OneDrive/Desktop/sigma-hub.online/firestore.rules) file directly to your Firebase Console under the **Firestore Rules** tab.

### 3. Deploying locally | التشغيل المحلي
Simply open the repository folder in your favorite code editor (e.g. VS Code) and run a local server:
*   Using VS Code: Install the **Live Server** extension, then click **Go Live**.
*   Using Python: Run `python -m http.server 8000` in the directory, then visit `http://localhost:8000`.
*   Using Node.js: Run `npx serve .` and visit `http://localhost:3000`.

---

## 🛡️ Admin Account Setup | إعداد حساب المسؤول الأول
To initialize the administration dashboard:
1. Visit `https://your-domain.com/admin/setup.html` (locally: `http://localhost:port/admin/setup.html`).
2. Create your Super Admin account by entering your email, full name, and password.
3. Once created, you will be redirected to the Admin login page `https://your-domain.com/admin/login.html` (or it can be accessed via navigation if configured).
4. Log in to access the Dashboard where you can add categories, courses, and view student applications.

---

## ☁️ Deploying to Netlify | النشر على Netlify
Deploying this project to Netlify is extremely simple:
1. Push this project to GitHub (using the steps below).
2. Connect your GitHub account to [Netlify](https://www.netlify.com/).
3. Choose the repository `Sigma-Hub.online`.
4. Configure the build settings as follows:
   *   **Build command:** *Leave blank* (No build command needed).
   *   **Publish directory:** `.` (or root folder).
5. Click **Deploy site**. Netlify will automatically build and publish your PWA.

---

## 📄 License
This project is licensed under the MIT License.
