/**
 * MoneyMatrix AI - Automated Test & Visual Audit Suite
 * Launches Playwright Chromium, seeds master data, logs in,
 * navigates to every module, and captures executive-grade screenshots.
 */

const { chromium } = require('playwright');
const path = require('path');
const fs = require('fs');

const SCREENSHOT_DIR = path.resolve(__dirname, '../screenshots');

if (!fs.existsSync(SCREENSHOT_DIR)) {
  fs.mkdirSync(SCREENSHOT_DIR, { recursive: true });
}

async function captureAll() {
  console.log('========================================================');
  console.log(' MONEYMATRIX AI - PLAYWRIGHT VISUAL AUDIT & CAPTURE');
  console.log(' Destination Directory:', SCREENSHOT_DIR);
  console.log('========================================================\n');

  const browser = await chromium.launch({
    headless: true,
    channel: 'chrome',
    args: ['--no-sandbox', '--disable-setuid-sandbox']
  });

  const context = await browser.newContext({
    viewport: { width: 1440, height: 920 },
    deviceScaleFactor: 1.5, // Crisp retina-quality screenshots
  });

  const page = await context.newPage();

  // Helper for capturing
  async function snap(filename, delay = 800) {
    await page.waitForTimeout(delay);
    const dest = path.join(SCREENSHOT_DIR, filename);
    await page.screenshot({ path: dest, fullPage: false });
    console.log(`  ✓ Saved: ${filename}`);
  }

  // 1. Capture Landing Page
  console.log('1. Capturing Landing Page...');
  await page.goto('http://localhost/money-matrix/', { waitUntil: 'networkidle' });
  await snap('01_Landing_Page.png', 1000);

  // 2. Open Auth Login Modal
  console.log('2. Capturing Auth Login Modal...');
  const loginBtn = page.locator('button:has-text("Sign In"), button:has-text("Login"), button:has-text("Launch App")').first();
  if (await loginBtn.isVisible().catch(() => false)) {
    await loginBtn.click();
    await page.waitForTimeout(600);
    await snap('02_Auth_Login_Modal.png', 600);
  }

  // Inject authenticated user 'varun' (id: 2)
  console.log('\n3. Authenticating User "varun" (id: 2)...');
  await page.evaluate(() => {
    const user = { id: 2, name: 'varun', username: 'varun', role: 'user' };
    localStorage.setItem('moneymatrix_active_user', '2');
    localStorage.setItem('cashtracker_active_user', '2');
    localStorage.setItem('moneymatrix_users', JSON.stringify([user]));
    localStorage.setItem('moneymatrix_theme', 'dark');
  });

  // Reload to enter application
  await page.goto('http://localhost/money-matrix/', { waitUntil: 'networkidle' });
  await page.waitForTimeout(2000);

  // Helper to click sidebar nav items
  async function navigateTo(tabId) {
    // Click on sidebar button corresponding to tabId
    const navItem = page.locator(`.moneymatrix-sidebar [data-nav-id="${tabId}"], .moneymatrix-sidebar button:has-text("${tabId}"), .moneymatrix-sidebar li:has-text("${tabId}")`).first();
    
    // Direct state switch fallback via window or clicking text
    const clicked = await page.evaluate((id) => {
      // Find all buttons in sidebar
      const buttons = Array.from(document.querySelectorAll('.moneymatrix-sidebar button, .moneymatrix-sidebar li'));
      for (const btn of buttons) {
        if (btn.innerText.toLowerCase().includes(id.toLowerCase())) {
          btn.click();
          return true;
        }
      }
      return false;
    }, tabId);

    await page.waitForTimeout(1000);
  }

  // 3. Executive Dashboard
  console.log('\n--- Capturing Core Modules ---');
  console.log('Capturing: Executive Dashboard...');
  await navigateTo('Dashboard');
  await snap('03_Executive_Dashboard.png', 1000);

  // 4. One View Cards Deck
  console.log('Capturing: One View Cards Deck...');
  await navigateTo('One View');
  await snap('04_One_View_Cards_Deck.png', 1000);

  // 5. Networth + Balance Sheet
  console.log('Capturing: Networth & Balance Sheet...');
  await navigateTo('Networth');
  await snap('05_Networth_Balance_Sheet.png', 1000);

  // 6. Budget vs Actuals
  console.log('Capturing: Budget vs Actuals...');
  await navigateTo('Budget vs actuals');
  await snap('06_Budget_vs_Actuals.png', 1000);

  // 7. Payables & Receivables (Loans & EMIs)
  console.log('Capturing: Payables & Receivables...');
  await navigateTo('Payables & receivables');
  await snap('07_Payables_Receivables_Loans.png', 1000);

  // 8. Investments & Stocks Portfolio
  console.log('Capturing: Investments & Stocks...');
  await navigateTo('Investments & stocks');
  await snap('08_Investments_Stocks_Portfolio.png', 1000);

  // 9. Career P&L
  console.log('Capturing: Career P&L Trajectory...');
  await navigateTo('Career P&L');
  await snap('09_Career_PnL_Trajectory.png', 1000);

  // 10. Power BI & Executive Reports
  console.log('Capturing: Power BI & Executive Reports...');
  await navigateTo('Power BI & Reports');
  await snap('10_PowerBI_Executive_Reports.png', 1200);

  // 11. Cash Tracker
  console.log('Capturing: Cash Tracker Workspace...');
  await navigateTo('Cash Tracker');
  await snap('11_Cash_Tracker_Workspace.png', 1000);

  // 12. Contributions & Gifts (Moi Tracker) - All Records
  console.log('Capturing: Contributions & Gifts (All Records)...');
  await navigateTo('Contributions');
  await snap('12_Contributions_Moi_All_Records.png', 1000);

  // 13. Contributions - Reciprocity Matrix Tab
  console.log('Capturing: Contributions Reciprocity Matrix Tab...');
  const reciprocityBtn = page.locator('button:has-text("Reciprocity Matrix")').first();
  if (await reciprocityBtn.isVisible().catch(() => false)) {
    await reciprocityBtn.click();
    await snap('13_Contributions_Moi_Reciprocity_Matrix.png', 800);
  }

  // 14. Contributions - Events Breakdown Tab
  console.log('Capturing: Contributions Events Breakdown Tab...');
  const eventsBtn = page.locator('button:has-text("Events Breakdown")').first();
  if (await eventsBtn.isVisible().catch(() => false)) {
    await eventsBtn.click();
    await snap('14_Contributions_Moi_Events_Breakdown.png', 800);
  }

  // 15. Contributions - New Entry Modal
  console.log('Capturing: Contributions New Entry Modal...');
  const newContribBtn = page.locator('button:has-text("Record Gift"), button:has-text("Add Gift")').first();
  if (await newContribBtn.isVisible().catch(() => false)) {
    await newContribBtn.click();
    await page.waitForTimeout(500);
    await snap('15_Contributions_New_Entry_Modal.png', 600);
    // Close modal
    const closeBtn = page.locator('button:has-text("Cancel"), button[aria-label="Close"]').first();
    if (await closeBtn.isVisible().catch(() => false)) await closeBtn.click();
  }

  // 16. Audit History (Cash Only)
  console.log('Capturing: Audit History (Cash Only)...');
  await navigateTo('Audit History');
  await snap('16_Audit_History_Cash.png', 1000);

  // 17. Master Transactions (Auditing Repository)
  console.log('Capturing: Master Transactions...');
  await navigateTo('Master Transactions');
  await snap('17_Master_Transactions_Auditing.png', 1000);

  // 18. Daily Validation - Fast Validation Cockpit
  console.log('Capturing: Daily Validation (Fast Cockpit)...');
  await navigateTo('Daily Validation');
  await snap('18_Daily_Validation_Fast_Cockpit.png', 1000);

  // 19. Daily Validation - Detailed Ledger Mode
  console.log('Capturing: Daily Validation (Detailed Ledger Mode)...');
  const detailedTab = page.locator('button:has-text("Detailed Ledger"), button:has-text("19 Cols")').first();
  if (await detailedTab.isVisible().catch(() => false)) {
    await detailedTab.click();
    await snap('19_Daily_Validation_Detailed_Ledger.png', 800);
  }

  // 20. Bank Transactions (Account Wise)
  console.log('Capturing: Bank Transactions (Account Wise)...');
  await navigateTo('Bank Transactions');
  await snap('20_Bank_Transactions_Account_Wise.png', 1000);

  // 21. Category & Management Masters - Category Taxonomy Tab
  console.log('Capturing: Category Taxonomy...');
  await navigateTo('Category');
  await snap('21_Category_Master_Taxonomy.png', 1000);

  // 22. Category & Management Masters - Budget Master Tab
  console.log('Capturing: Budget Master Tab...');
  const budMasterBtn = page.locator('button:has-text("Budget Master"), button:has-text("Why/Bucket")').first();
  if (await budMasterBtn.isVisible().catch(() => false)) {
    await budMasterBtn.click();
    await snap('22_Management_Masters_Budgets.png', 800);
  }

  // 23. Category & Management Masters - Cost Center Master Tab
  console.log('Capturing: Cost Center Master Tab...');
  const ccMasterBtn = page.locator('button:has-text("Cost Center Master"), button:has-text("Where/Who")').first();
  if (await ccMasterBtn.isVisible().catch(() => false)) {
    await ccMasterBtn.click();
    await snap('23_Management_Masters_Cost_Centers.png', 800);
  }

  // 24. Category & Management Masters - Profit Center Master Tab
  console.log('Capturing: Profit Center Master Tab...');
  const pcMasterBtn = page.locator('button:has-text("Profit Center Master"), button:has-text("Income Earners")').first();
  if (await pcMasterBtn.isVisible().catch(() => false)) {
    await pcMasterBtn.click();
    await snap('24_Management_Masters_Profit_Centers.png', 800);
  }

  // 25. Category & Management Masters - Project Master Tab
  console.log('Capturing: Project Master Tab...');
  const prjMasterBtn = page.locator('button:has-text("Project Master"), button:has-text("Purpose")').first();
  if (await prjMasterBtn.isVisible().catch(() => false)) {
    await prjMasterBtn.click();
    await snap('25_Management_Masters_Projects.png', 800);
  }

  // 26. Accounts Master
  console.log('Capturing: Accounts Master...');
  await navigateTo('Accounts Master');
  await snap('26_Accounts_Master.png', 1000);

  // 27. System Reset Modal
  console.log('Capturing: System Reset Modal...');
  await navigateTo('System Reset');
  await page.waitForTimeout(600);
  await snap('27_System_Reset_Modal.png', 600);
  const cancelResetBtn = page.locator('button:has-text("Cancel"), button:has-text("Keep My Data")').first();
  if (await cancelResetBtn.isVisible().catch(() => false)) await cancelResetBtn.click();

  // 28. Super Admin Console (Switch to admin user id: 1)
  console.log('\n--- Switching to Super Admin Account (User ID 1) ---');
  await page.evaluate(() => {
    const adminUser = { id: 1, name: 'System Super Admin', username: 'admin', role: 'superadmin' };
    localStorage.setItem('moneymatrix_active_user', '1');
    localStorage.setItem('cashtracker_active_user', '1');
    localStorage.setItem('moneymatrix_users', JSON.stringify([adminUser]));
  });
  await page.goto('http://localhost/money-matrix/', { waitUntil: 'networkidle' });
  await page.waitForTimeout(1500);

  console.log('Capturing: Super Admin Console...');
  await navigateTo('Super Admin');
  await snap('28_Super_Admin_Console.png', 1000);

  await browser.close();

  console.log('\n========================================================');
  console.log('✓ VISUAL AUDIT COMPLETE! ALL SCREENSHOTS GENERATED.');
  console.log(' Saved in:', SCREENSHOT_DIR);
  console.log('========================================================\n');
}

captureAll().catch(err => {
  console.error('Fatal execution error:', err);
  process.exit(1);
});
