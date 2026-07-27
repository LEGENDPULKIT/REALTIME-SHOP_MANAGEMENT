# Sigma: Realtime Shop Management System

Sigma is a comprehensive, real-time inventory and point-of-sale management system built for modern retail businesses. It consists of two seamlessly integrated applications: a powerful **Admin App** for shop owners and employees, and a sleek **Customer Portal** for clients to browse products.

## 🚀 Features

### Admin App (`/admin-app`)
- **Role-Based Access Control (RBAC):** Distinct views and permissions for Owners, Managers, and Staff.
- **Multi-Branch Support:** Manage inventory, staff, and sales across multiple shop locations.
- **Real-Time POS:** Fast point-of-sale system that instantly updates stock levels and activity logs.
- **Rich Product Management:** Support for multi-image uploads (via ImgBB), barcode generation, and detailed descriptions. 
- **Analytics & Reports:** Detailed insights into sales, top products, and employee performance (Owner only).
- **Activity Logging:** Real-time auditing of every action taken in the system.

### Customer Portal (`/customer-app`)
- **Live Catalog:** Customers can view up-to-date inventory levels across all branches.
- **Interactive Galleries:** Click any product to view high-quality image galleries and detailed specifications.
- **Branch Filtering:** Filter products by specific shop locations to see local availability.
- **Responsive Design:** Optimized for mobile viewing as a Progressive Web App (PWA).

## 🛠️ Technology Stack
- **Frontend:** React, Vite, CSS (Vanilla)
- **Backend & Database:** Firebase (Firestore, Authentication)
- **Hosting:** Firebase Hosting
- **Image Storage:** ImgBB API
- **Deployment:** Progressive Web Apps (PWA) configured via `vite-plugin-pwa`

## 📦 Getting Started

### Prerequisites
- Node.js (v18+)
- A Firebase Project (with Firestore and Authentication enabled)
- An ImgBB API Key (for image uploads)

### Installation

1. Clone the repository:
```bash
git clone https://github.com/LEGENDPULKIT/REALTIME-SHOP_MANAGEMENT.git
```

2. Set up the **Admin App**:
```bash
cd REALTIME-SHOP_MANAGEMENT/admin-app
npm install
npm run dev
```

3. Set up the **Customer App**:
```bash
cd ../customer-app
npm install
npm run dev
```

## 📱 Progressive Web App
Both applications are built as PWAs. You can install them directly to your device (iOS/Android/Windows) from the browser to receive an app-like experience with offline caching capabilities.
