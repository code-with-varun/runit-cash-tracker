# MoneyMatrix AI - Testing & Quality Assurance

This directory contains test suites, database seeder scripts, and automated UI validation using Playwright.

## Subdirectories

- **`screenshots/`**: Visual audit screenshots of every application module and cockpit view, generated automatically by Playwright with realistic financial datasets.
- **`playwright/`**: Automated browser test suites and screenshot capture runners.
- **`scripts/`**: PHP and Node.js testing utilities, database integrity checkers, and seeders.

## Generating Screenshots

Run the Playwright test and visual capture suite:
```powershell
npm run test:screenshots
```
This script launches headless Chrome, seeds realistic multi-account financial records (transactions, investments, budgets, loans, contributions), navigates through every module, and saves full-resolution screenshots into `testing/screenshots/`.
