# MoneyMatrix AI - System Documentation & Deployment

Comprehensive architecture guides, API specifications, and operational manuals for MoneyMatrix AI.

## Documentation Index

1. **[Hostinger Deployment Guide](file:///HOSTINGER_DEPLOYMENT.md)** (`HOSTINGER_DEPLOYMENT.md`): Detailed step-by-step instructions for deploying the Vite React SPA frontend and PHP REST API backend to Hostinger Shared Hosting (FTP, `.htaccess`, MySQL provisioning, SSL, and routing).
2. **Architecture Overview**:
   - **Frontend**: React 18, Vite, Tailwind CSS, Lucide Icons, SheetJS (XLSX).
   - **Backend**: Native PHP 8.x PDO REST API with micro-router (`api/index.php`), CORS support, and JSON request/response pipelines.
   - **Database**: MySQL / MariaDB featuring 19 normalized relational tables with full user isolation, foreign keys, and audit indices.
   - **Hosting**: Hostinger Cloud / Shared Web Hosting (`https://runito.in/money-matrix/`).
