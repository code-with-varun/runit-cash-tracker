# MoneyMatrix AI - Application Source Code

This directory houses the complete source code for MoneyMatrix AI, including the React frontend application and PHP REST API backend.

## Directory Structure

```
code/
├── src/                # React 18 frontend source code
│   ├── assets/         # Branding, logos, vector icons
│   ├── components/     # UI views, modal dialogs, and navigation cockpits
│   ├── utils/          # API client, Excel exporters, local storage fallback
│   ├── App.jsx         # Root component with state management & routing
│   ├── main.jsx        # React entrypoint
│   └── index.css       # Tailwind CSS styles and glassmorphism themes
├── api/                # PHP 8.x PDO REST API backend
│   ├── auth/           # Login, registration, and Google OAuth handlers
│   ├── config/         # Database connection (XAMPP vs Hostinger) & CORS
│   ├── helpers/        # JSON response formatters
│   ├── accounts.php    # Bank and cash accounts management
│   ├── ap-ar.php       # Payables, receivables, and loans
│   ├── budgets.php     # Budget allocations and tracking
│   ├── career.php      # Career milestones and freelance P&L
│   ├── categories.php  # 64 Taxonomy classifications
│   ├── contributions.php # Social gift & Moi registry with reciprocity matrix
│   ├── masters.php     # Budget, Cost Center, Profit Center, Project masters
│   ├── portfolio.php   # Equity, mutual funds, gold investments
│   ├── transactions.php# Line-by-line banking & cash transaction ledger
│   └── index.php       # Central request router
├── public/             # Static web assets, branding logos, favicon
├── index.html          # Vite HTML template
├── vite.config.js      # Vite build configuration
└── package.json        # Frontend dependencies & build scripts
```

## Running Locally

1. **Install Dependencies**:
   ```bash
   npm install
   ```
2. **Start Vite Development Server**:
   ```bash
   npm run dev
   ```
3. **Build for Production**:
   ```bash
   npm run build
   ```
