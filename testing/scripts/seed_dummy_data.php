<?php
/**
 * MoneyMatrix AI - Comprehensive Master Data Seeder
 * Populates all tables with rich, realistic, executive-grade financial data.
 */

require_once __DIR__ . '/../../code/api/config/db.php';
$pdo = getDb();

echo "========================================================\n";
echo " SEEDING COMPREHENSIVE DUMMY DATA FOR MONEYMATRIX\n";
echo "========================================================\n\n";

// Target Users: 1 (admin) and 2 (varun)
$targetUsers = [1, 2];

// 1. Load Categories
$taxonomyFile = __DIR__ . '/../../planning/categories_master_verified.json';
$taxonomy = [];
if (file_exists($taxonomyFile)) {
    $taxonomy = json_decode(file_get_contents($taxonomyFile), true);
}
if (empty($taxonomy) && defined('DEFAULT_CATEGORIES')) {
    $taxonomy = DEFAULT_CATEGORIES;
}

foreach ($targetUsers as $userId) {
    echo ">>> Populating User ID: {$userId}...\n";

    // A. Categories
    $stmt = $pdo->prepare("SELECT COUNT(*) FROM categories WHERE user_id = :uid");
    $stmt->execute([':uid' => $userId]);
    $catCount = (int)$stmt->fetchColumn();
    if ($catCount < 60) {
        $insertCat = $pdo->prepare("
            INSERT INTO categories (user_id, name, subcategory, category, division, suffix, info_type, transaction_type, group_type, net_type, sub_type, description, type)
            VALUES (:user_id, :name, :subcategory, :category, :division, :suffix, :info_type, :transaction_type, :group_type, :net_type, :sub_type, :description, :type)
        ");
        foreach ($taxonomy as $cat) {
            $insertCat->execute([
                ':user_id' => $userId,
                ':name' => $cat['name'] ?? $cat['subcategory'],
                ':subcategory' => $cat['subcategory'] ?? $cat['name'],
                ':category' => $cat['category'] ?? 'GENERAL',
                ':division' => $cat['division'] ?? 'LIVING',
                ':suffix' => $cat['suffix'] ?? ($cat['type'] === 'Cr' ? 'CR' : 'DR'),
                ':info_type' => $cat['info_type'] ?? 'BOTH',
                ':transaction_type' => $cat['transaction_type'] ?? 'ACTUAL',
                ':group_type' => $cat['group_type'] ?? 'LIVING',
                ':net_type' => $cat['net_type'] ?? 'NEEDS',
                ':sub_type' => $cat['sub_type'] ?? 'NEEDS',
                ':description' => $cat['description'] ?? '',
                ':type' => $cat['type'] ?? 'Dr',
            ]);
        }
        echo "  ✓ Categories seeded: " . count($taxonomy) . "\n";
    } else {
        echo "  ✓ Categories already populated ({$catCount} items)\n";
    }

    // B. Accounts
    $accounts = [
        ['code' => 'Cash_1', 'name' => 'Cash_1 (Physical Cash Register)', 'type' => 'Cash Account', 'dump_type' => 'FINANCE', 'balance' => 18450.00],
        ['code' => 'FED_SB_99980101746902', 'name' => 'FED_SB_99980101746902 (Federal SB)', 'type' => 'Savings Account', 'dump_type' => 'BANK', 'balance' => 248500.00],
        ['code' => 'ICICI_DM_3142', 'name' => 'ICICI_DM_3142 (Wealth Savings)', 'type' => 'Savings Account', 'dump_type' => 'BANK', 'balance' => 185200.00],
        ['code' => 'HDFC_CC_0733', 'name' => 'HDFC_CC_0733 (Regalia Credit Card)', 'type' => 'Credit Card', 'dump_type' => 'CREDIT_CARD', 'balance' => -34200.00],
        ['code' => 'ICICI_CC_8003', 'name' => 'ICICI_CC_8003 (HP Fuel Card)', 'type' => 'Credit Card', 'dump_type' => 'CREDIT_CARD', 'balance' => -8500.00],
        ['code' => 'SBI_MAXGAIN_9918', 'name' => 'SBI_MAXGAIN_9918 (Home Loan)', 'type' => 'Loan Account', 'dump_type' => 'LOAN', 'balance' => -3845000.00],
    ];

    $stmtAcc = $pdo->prepare("
        INSERT INTO accounts (user_id, code, name, type, dump_type, balance, status)
        VALUES (:uid, :code, :name, :type, :dump_type, :bal, 'active')
        ON DUPLICATE KEY UPDATE balance=VALUES(balance), name=VALUES(name), type=VALUES(type)
    ");
    foreach ($accounts as $a) {
        $stmtAcc->execute([
            ':uid' => $userId,
            ':code' => $a['code'],
            ':name' => $a['name'],
            ':type' => $a['type'],
            ':dump_type' => $a['dump_type'],
            ':bal' => $a['balance'],
        ]);
    }
    echo "  ✓ Accounts seeded (Cash, Federal SB, ICICI, HDFC Card, ICICI Card, SBI MaxGain)\n";

    // C. Management Masters
    // Budgets Master
    $budgets = [
        ['name' => 'Home & Living Budget', 'code' => 'BUD_LIVING', 'description' => 'Groceries, utilities, housekeeping, daily maintenance'],
        ['name' => 'Mobility & Fuel Budget', 'code' => 'BUD_MOBILITY', 'description' => 'Vehicle fuel, car servicing, highway tolls, transport'],
        ['name' => 'Lifestyle & Leisure Budget', 'code' => 'BUD_LIFESTYLE', 'description' => 'Dining out, weekend recreation, OTT subscriptions, apparel'],
        ['name' => 'Healthcare Budget', 'code' => 'BUD_HEALTH', 'description' => 'Medical consults, pharmacy, diagnostics, health premiums'],
        ['name' => 'Investments & Wealth Budget', 'code' => 'BUD_INVEST', 'description' => 'Equity investments, mutual fund SIPs, gold, recurring deposits'],
        ['name' => 'Moi & Social Gifts Budget', 'code' => 'BUD_GIFTS', 'description' => 'Family wedding moi gifts, charitable donations, festivals'],
    ];
    $stmtBM = $pdo->prepare("INSERT INTO budgets_master (user_id, code, name, description, status) VALUES (:uid, :code, :name, :desc, 'active') ON DUPLICATE KEY UPDATE name=VALUES(name)");
    foreach ($budgets as $b) {
        $stmtBM->execute([':uid' => $userId, ':code' => $b['code'], ':name' => $b['name'], ':desc' => $b['description']]);
    }

    // Cost Centers
    $costCenters = [
        ['name' => 'Self (Personal)', 'code' => 'CC_VARUN', 'description' => 'Individual personal expenses and lifestyle consumption'],
        ['name' => 'Family Home', 'code' => 'CC_HOME', 'description' => 'Main household food, utilities, repair, housekeeping'],
        ['name' => 'Parent Residence', 'code' => 'CC_PARENTS', 'description' => 'Monthly allowances, healthcare, and upkeep for parents'],
        ['name' => 'Vehicle (Car & Bike)', 'code' => 'CC_CAR', 'description' => 'Fuel, insurance, toll tags, maintenance for primary car'],
        ['name' => 'Tech & Studio Lab', 'code' => 'CC_TECH', 'description' => 'Cloud servers, high-speed fiber, hardware upgrades, dev tools'],
    ];
    $stmtCC = $pdo->prepare("INSERT INTO cost_centers (user_id, code, name, description, status) VALUES (:uid, :code, :name, :desc, 'active') ON DUPLICATE KEY UPDATE name=VALUES(name)");
    foreach ($costCenters as $c) {
        $stmtCC->execute([':uid' => $userId, ':code' => $c['code'], ':name' => $c['name'], ':desc' => $c['description']]);
    }

    // Profit Centers
    $profitCenters = [
        ['name' => 'Salary (Tech Corp)', 'code' => 'PC_SALARY', 'description' => 'Fixed monthly salary compensation & perks'],
        ['name' => 'Freelance Consulting', 'code' => 'PC_CONSULTING', 'description' => 'High-value fractional CTO & cloud architecture contracts'],
        ['name' => 'SaaS Product IP', 'code' => 'PC_SAAS', 'description' => 'Software subscription revenue and digital IP products'],
        ['name' => 'Investment Dividends', 'code' => 'PC_DIVIDENDS', 'description' => 'Dividend payouts from stocks and FD quarterly interest'],
    ];
    $stmtPC = $pdo->prepare("INSERT INTO profit_centers (user_id, code, name, description, status) VALUES (:uid, :code, :name, :desc, 'active') ON DUPLICATE KEY UPDATE name=VALUES(name)");
    foreach ($profitCenters as $p) {
        $stmtPC->execute([':uid' => $userId, ':code' => $p['code'], ':name' => $p['name'], ':desc' => $p['description']]);
    }

    // Projects
    $projects = [
        ['name' => 'Money Matrix SaaS', 'code' => 'PRJ_MONEY_MATRIX', 'description' => 'Personal wealth platform development & hosting'],
        ['name' => 'Home Solar Rooftop', 'code' => 'PRJ_SOLAR', 'description' => '5kW grid-tied rooftop solar panel installation'],
        ['name' => 'Sister Wedding 2026', 'code' => 'PRJ_WEDDING', 'description' => 'Family wedding sponsorships, gifts, and logistics'],
        ['name' => 'Tax Optimization FY26', 'code' => 'PRJ_TAX_FY26', 'description' => 'Strategic 80C/80D tax-saving investments'],
    ];
    $stmtPRJ = $pdo->prepare("INSERT INTO projects (user_id, code, name, description, status) VALUES (:uid, :code, :name, :desc, 'active') ON DUPLICATE KEY UPDATE name=VALUES(name)");
    foreach ($projects as $pr) {
        $stmtPRJ->execute([':uid' => $userId, ':code' => $pr['code'], ':name' => $pr['name'], ':desc' => $pr['description']]);
    }
    echo "  ✓ Management Masters seeded (Budgets, Cost Centers, Profit Centers, Projects)\n";

    // D. Stock Portfolio Holdings
    $pdo->prepare("DELETE FROM stock_holdings WHERE user_id = :uid")->execute([':uid' => $userId]);
    $sampleHoldings = [
        ['HDFCBANK', 'HDFC Bank Ltd', 'Banking / Large Cap', 'Financial Services', '2023-01-15', 55, 1480.50, 1745.00, 1],
        ['TCS', 'Tata Consultancy Services', 'IT / Large Cap', 'Information Technology', '2023-04-10', 25, 3420.00, 4180.00, 1],
        ['RELIANCE', 'Reliance Industries Ltd', 'Energy / Conglomerate', 'Oil & Gas', '2023-08-22', 35, 2480.00, 2960.00, 1],
        ['INFY', 'Infosys Ltd', 'IT / Large Cap', 'Information Technology', '2023-11-05', 70, 1380.00, 1895.00, 1],
        ['ICICIBANK', 'ICICI Bank Ltd', 'Banking / Large Cap', 'Financial Services', '2024-02-18', 60, 995.00, 1260.00, 1],
        ['TATAMOTORS', 'Tata Motors Ltd', 'Automotive / EV', 'Automobile', '2024-03-12', 80, 720.00, 980.00, 0],
        ['SGB_2028', 'Sovereign Gold Bond 2.5% Tranche IX', 'Gold / Sovereign Asset', 'Precious Metals', '2023-06-10', 20, 5650.00, 7680.00, 1],
        ['PPFAS_FLEXI', 'Parag Parikh Flexi Cap Fund Direct', 'Mutual Fund / Equity', 'Asset Management', '2023-02-01', 1850, 58.40, 76.90, 1],
    ];
    $insStk = $pdo->prepare("
        INSERT INTO stock_holdings (user_id, ticker, name, asset_class, sector, purchase_date, qty, avg_price, cmp, is_top_ten)
        VALUES (:uid, :ticker, :name, :asset, :sector, :pdate, :qty, :avg, :cmp, :top)
    ");
    foreach ($sampleHoldings as $sh) {
        $insStk->execute([
            ':uid' => $userId,
            ':ticker' => $sh[0],
            ':name' => $sh[1],
            ':asset' => $sh[2],
            ':sector' => $sh[3],
            ':pdate' => $sh[4],
            ':qty' => $sh[5],
            ':avg' => $sh[6],
            ':cmp' => $sh[7],
            ':top' => $sh[8],
        ]);
    }
    echo "  ✓ Portfolio Holdings seeded: " . count($sampleHoldings) . " assets\n";

    // E. Career Milestones
    $pdo->prepare("DELETE FROM career_milestones WHERE user_id = :uid")->execute([':uid' => $userId]);
    $sampleMilestones = [
        ['Firstsource Solutions Ltd', 'Process Associate', '2010-06-01', '2012-08-31', 0, 180000.00, 240000.00, 415000.00, 290000.00, 'Early career foundations, customer operations & data validation'],
        ['Honeywell Technology Solutions', 'Senior Operations Analyst', '2012-09-15', '2015-03-31', 0, 360000.00, 520000.00, 1140000.00, 725000.00, 'Supply chain operations, financial reconciliations & reporting automation'],
        ['Serco Global Services', 'Team Lead - Financial Shared Services', '2015-05-01', '2017-10-31', 0, 580000.00, 720000.00, 1580000.00, 980000.00, 'Managed AP/AR reconciliation team, MIS reporting & SLA governance'],
        ['Datamatics Global Services', 'Assistant Manager - Financial Systems', '2017-11-15', '2020-12-31', 0, 800000.00, 1050000.00, 2850000.00, 1690000.00, 'ERP implementation, cash-flow automation & multi-entity ledger consolidation'],
        ['Page Industries (Jockey)', 'Lead - Business Finance Systems', '2021-01-15', null, 1, 1200000.00, 1850000.00, 5420000.00, 2840000.00, 'Enterprise financial operating system, executive dashboards & treasury management']
    ];
    $insCar = $pdo->prepare("
        INSERT INTO career_milestones (user_id, company, role, start_date, end_date, is_current, start_ctc, end_ctc, total_inflow, total_outflow, notes)
        VALUES (:uid, :company, :role, :start_date, :end_date, :is_current, :start_ctc, :end_ctc, :total_inflow, :total_outflow, :notes)
    ");
    foreach ($sampleMilestones as $sm) {
        $insCar->execute([
            ':uid' => $userId,
            ':company' => $sm[0],
            ':role' => $sm[1],
            ':start_date' => $sm[2],
            ':end_date' => $sm[3],
            ':is_current' => $sm[4],
            ':start_ctc' => $sm[5],
            ':end_ctc' => $sm[6],
            ':total_inflow' => $sm[7],
            ':total_outflow' => $sm[8],
            ':notes' => $sm[9],
        ]);
    }
    echo "  ✓ Career Milestones seeded: " . count($sampleMilestones) . " career tenures\n";

    // F. Loan Masters & Amortization
    $pdo->prepare("DELETE FROM loan_masters WHERE user_id = :uid")->execute([':uid' => $userId]);
    $insLoan = $pdo->prepare("
        INSERT INTO loan_masters (user_id, account_no, lender_name, loan_type, sanction_date, principal_amount, interest_rate_pct, tenure_months, processing_fee, gst_on_fee, monthly_emi, status)
        VALUES (:uid, :acc_no, :lender, :type, :date, :principal, :rate, :tenure, :proc, :gst, :emi, 'ACTIVE')
    ");
    $insLoan->execute([
        ':uid' => $userId,
        ':acc_no' => 'RBL_PL_3531',
        ':lender' => 'RBL Bank Personal Loan',
        ':type' => 'PERSONAL_LOAN',
        ':date' => '2023-07-15',
        ':principal' => 282000.00,
        ':rate' => 14.50,
        ':tenure' => 36,
        ':proc' => 7050.00,
        ':gst' => 1269.00,
        ':emi' => 10480.00,
    ]);
    $loanId = (int)$pdo->lastInsertId();

    // Loan schedule
    $insSched = $pdo->prepare("
        INSERT INTO loan_amortization_schedule (loan_id, installment_no, due_date, opening_balance, emi_amount, principal_component, interest_component, closing_balance, paid_date, paid_amount, status)
        VALUES (:loan_id, :no, :due, :open, :emi, :prin, :interest, :close, :paid_dt, :paid_amt, :stat)
    ");
    $bal = 282000.00;
    for ($i = 1; $i <= 12; $i++) {
        $intPart = round($bal * (0.145 / 12), 2);
        $prinPart = 10480.00 - $intPart;
        $closeBal = $bal - $prinPart;
        $mDate = date('Y-m-d', strtotime("2023-07-15 +{$i} months"));
        $isPaid = $i <= 10;
        $insSched->execute([
            ':loan_id' => $loanId,
            ':no' => $i,
            ':due' => $mDate,
            ':open' => $bal,
            ':emi' => 10480.00,
            ':prin' => $prinPart,
            ':interest' => $intPart,
            ':close' => $closeBal,
            ':paid_dt' => $isPaid ? $mDate : null,
            ':paid_amt' => $isPaid ? 10480.00 : 0.00,
            ':stat' => $isPaid ? 'PAID' : 'PENDING',
        ]);
        $bal = $closeBal;
    }
    echo "  ✓ Loan Masters & Amortization Schedule seeded (RBL_PL_3531 with 12 installments)\n";

    // G. Contributions & Gifts (Moi Tracker)
    $pdo->prepare("DELETE FROM contributions WHERE user_id = :uid")->execute([':uid' => $userId]);
    $contributions = [
        // GIVEN
        ['direction' => 'given', 'event_name' => 'Ramesh & Deepa Wedding', 'event_type' => 'Wedding', 'event_date' => '2026-09-12', 'person_name' => 'Ramesh Kumar', 'relationship' => 'Cousin Brother', 'amount' => 10001.00, 'payment_mode' => 'UPI', 'gift_description' => 'Wedding shagun envelope via GPay', 'notes' => 'Attended wedding at Chennai'],
        ['direction' => 'given', 'event_name' => 'Suresh 50th Golden Jubilee Birthday', 'event_type' => 'Birthday', 'event_date' => '2026-08-20', 'person_name' => 'Suresh Uncle', 'relationship' => 'Uncle', 'amount' => 5001.00, 'payment_mode' => 'Cash', 'gift_description' => 'Cash envelope + Traditional silk shawl', 'notes' => 'Coimbatore family get-together'],
        ['direction' => 'given', 'event_name' => 'Anitha & Vikram Housewarming', 'event_type' => 'Housewarming', 'event_date' => '2026-07-05', 'person_name' => 'Anitha M', 'relationship' => 'Colleague', 'amount' => 3000.00, 'payment_mode' => 'UPI', 'gift_description' => 'Silver Vilakku (Pooja Lamp)', 'notes' => 'Whitefield new apartment'],
        ['direction' => 'given', 'event_name' => 'Sister Seemantham (Baby Shower)', 'event_type' => 'Baby Shower', 'event_date' => '2026-06-18', 'person_name' => 'Kavitha & Arvind', 'relationship' => 'Sister & Brother-in-law', 'amount' => 25000.00, 'payment_mode' => 'Gold', 'gift_description' => '4-gram 22K Gold Coin from Tanishq', 'notes' => 'Madurai traditional function'],
        ['direction' => 'given', 'event_name' => 'Rajesh Daughter 1st Birthday', 'event_type' => 'Birthday', 'event_date' => '2026-10-02', 'person_name' => 'Rajesh Sharma', 'relationship' => 'College Friend', 'amount' => 2001.00, 'payment_mode' => 'UPI', 'gift_description' => 'Baby dress kit + Amazon Gift Card', 'notes' => 'Bangalore party'],

        // RECEIVED
        ['direction' => 'received', 'event_name' => 'Varun Housewarming 2026', 'event_type' => 'Housewarming', 'event_date' => '2026-10-24', 'person_name' => 'Ramesh Kumar', 'relationship' => 'Cousin Brother', 'amount' => 10001.00, 'payment_mode' => 'UPI', 'gift_description' => 'Reciprocated wedding moi with blessing', 'notes' => 'Reciprocated full 10,001'],
        ['direction' => 'received', 'event_name' => 'Varun Housewarming 2026', 'event_type' => 'Housewarming', 'event_date' => '2026-10-24', 'person_name' => 'Suresh Uncle', 'relationship' => 'Uncle', 'amount' => 5001.00, 'payment_mode' => 'Cash', 'gift_description' => 'Traditional moi cover', 'notes' => 'Given in cash cover'],
        ['direction' => 'received', 'event_name' => 'Varun Housewarming 2026', 'event_type' => 'Housewarming', 'event_date' => '2026-10-24', 'person_name' => 'Anitha M', 'relationship' => 'Colleague', 'amount' => 3000.00, 'payment_mode' => 'UPI', 'gift_description' => 'Housewarming contribution', 'notes' => 'Reciprocated 3,000'],
        ['direction' => 'received', 'event_name' => 'Varun Housewarming 2026', 'event_type' => 'Housewarming', 'event_date' => '2026-10-24', 'person_name' => 'Rajesh Sharma', 'relationship' => 'College Friend', 'amount' => 5001.00, 'payment_mode' => 'UPI', 'gift_description' => 'Friendship shagun blessing', 'notes' => 'Favorable reciprocity (+3,000)'],
        ['direction' => 'received', 'event_name' => 'Varun Housewarming 2026', 'event_type' => 'Housewarming', 'event_date' => '2026-10-24', 'person_name' => 'Praveen VP', 'relationship' => 'Senior Mentor', 'amount' => 10000.00, 'payment_mode' => 'Gift Item', 'gift_description' => 'Titan Edge Watch & Brass Ganapathi Idol', 'notes' => 'Honored guest gift'],
    ];
    $insCt = $pdo->prepare("
        INSERT INTO contributions (user_id, direction, event_name, event_type, event_date, person_name, relationship, amount, payment_mode, gift_description, notes, sync_to_ledger)
        VALUES (:uid, :dir, :ename, :etype, :edate, :pname, :rel, :amt, :mode, :desc, :notes, 1)
    ");
    foreach ($contributions as $ct) {
        $insCt->execute([
            ':uid' => $userId,
            ':dir' => $ct['direction'],
            ':ename' => $ct['event_name'],
            ':etype' => $ct['event_type'],
            ':edate' => $ct['event_date'],
            ':pname' => $ct['person_name'],
            ':rel' => $ct['relationship'],
            ':amt' => $ct['amount'],
            ':mode' => $ct['payment_mode'],
            ':desc' => $ct['gift_description'],
            ':notes' => $ct['notes'],
        ]);
    }
    echo "  ✓ Contributions & Moi Registry seeded: " . count($contributions) . " events\n";

    // H. Daily Closing Snapshots (for Networth curves)
    $pdo->prepare("DELETE FROM daily_closing_snapshots WHERE user_id = :uid")->execute([':uid' => $userId]);
    $insSnap = $pdo->prepare("
        INSERT INTO daily_closing_snapshots (user_id, date, liquid_closing_balance, cc_liability, loans_payable, net_worth, net_worth_lakhs, total_credits, total_debits, audit_locked)
        VALUES (:uid, :dt, :liq, :cc, :loan, :nw, :nwl, :cr, :dr, 1)
    ");
    $baseNW = 1850000.00;
    for ($d = 30; $d >= 0; $d--) {
        $sDate = date('Y-m-d', strtotime("-{$d} days"));
        $liq = 450000.00 + ($d * 2100);
        $cc = 42700.00 - ($d * 200);
        $loan = 3845000.00 - ($d * 1200);
        $nw = $baseNW + ((30 - $d) * 15400);
        $insSnap->execute([
            ':uid' => $userId,
            ':dt' => $sDate,
            ':liq' => $liq,
            ':cc' => $cc,
            ':loan' => $loan,
            ':nw' => $nw,
            ':nwl' => round($nw / 100000.0, 2),
            ':cr' => 25000.00,
            ':dr' => 12500.00,
        ]);
    }
    echo "  ✓ Daily Closing Snapshots seeded: 31 days\n";

    // I. Transactions Ledger
    $pdo->prepare("DELETE FROM transactions WHERE user_id = :uid")->execute([':uid' => $userId]);
    $rawTransactions = [
        // SALARY & INCOMES
        ['date' => '2026-11-01', 'account' => 'ICICI_DM_3142', 'particulars' => 'ACH CR/FINTECH SERVICES CORP/SALARY NOV 2026/00198273', 'type' => 'Cr', 'amt' => 185000.00, 'cat' => 'SALARY', 'sub' => 'SALARY', 'div' => 'EARNINGS', 'tx' => 'ACTUAL', 'audit' => 'frozen', 'cc' => 'CC_VARUN', 'pc' => 'PC_SALARY', 'bud' => 'BUD_LIVING'],
        ['date' => '2026-11-03', 'account' => 'FED_SB_99980101746902', 'particulars' => 'NEFT CR-CITI0000002-HEALTHCARE CORP-CONSULTING RETAINER', 'type' => 'Cr', 'amt' => 65000.00, 'cat' => 'LD SALARY/INCOME', 'sub' => 'LD SALARY/INCOME', 'div' => 'EARNINGS', 'tx' => 'ACTUAL', 'audit' => 'verified', 'cc' => 'CC_VARUN', 'pc' => 'PC_CONSULTING', 'bud' => 'BUD_INVEST'],
        ['date' => '2026-11-05', 'account' => 'ICICI_DM_3142', 'particulars' => 'ACH CR-TCS INTERIM DIVIDEND FY26/DIV-1049281', 'type' => 'Cr', 'amt' => 8400.00, 'cat' => 'RETURNS OF INVESTMENT', 'sub' => 'RETURNS OF INVESTMENT', 'div' => 'WEALTH', 'tx' => 'ACTUAL', 'audit' => 'verified', 'cc' => 'CC_VARUN', 'pc' => 'PC_DIVIDENDS', 'bud' => 'BUD_INVEST'],

        // HOME & LIVING EXPENSES
        ['date' => '2026-11-02', 'account' => 'ICICI_DM_3142', 'particulars' => 'UPI/530612984120/NATURE BASKET GROCERIES/PROVISIONS', 'type' => 'Dr', 'amt' => 6450.00, 'cat' => 'GROCERIES', 'sub' => 'GROCERIES', 'div' => 'LIVING', 'tx' => 'ACTUAL', 'audit' => 'verified', 'cc' => 'CC_HOME', 'pc' => NULL, 'bud' => 'BUD_LIVING'],
        ['date' => '2026-11-04', 'account' => 'FED_SB_99980101746902', 'particulars' => 'BBPS/EB PB BILL/BESCOM CONSUMER 99182310/BANGALORE', 'type' => 'Dr', 'amt' => 3120.00, 'cat' => 'EB BILL', 'sub' => 'EB BILL', 'div' => 'SERVICES', 'tx' => 'ACTUAL', 'audit' => 'frozen', 'cc' => 'CC_HOME', 'pc' => NULL, 'bud' => 'BUD_LIVING'],
        ['date' => '2026-11-06', 'account' => 'FED_SB_99980101746902', 'particulars' => 'ACH DR-ACT FIBERNET GIGABIT BROADBAND/OCT-NOV', 'type' => 'Dr', 'amt' => 1415.00, 'cat' => 'BROADBAND RECHARGE', 'sub' => 'BROADBAND RECHARGE', 'div' => 'SERVICES', 'tx' => 'ACTUAL', 'audit' => 'verified', 'cc' => 'CC_TECH', 'pc' => NULL, 'bud' => 'BUD_LIVING'],
        ['date' => '2026-11-08', 'account' => 'Cash_1', 'particulars' => 'CASH/DAILY VEGETABLES AND MILK VENDOR RESTOCK', 'type' => 'Dr', 'amt' => 1250.00, 'cat' => 'GROCERIES', 'sub' => 'GROCERIES', 'div' => 'LIVING', 'tx' => 'ACTUAL', 'audit' => 'verified', 'cc' => 'CC_HOME', 'pc' => NULL, 'bud' => 'BUD_LIVING'],

        // MOBILITY & COMMUTE
        ['date' => '2026-11-04', 'account' => 'ICICI_CC_8003', 'particulars' => 'POS/HPCL FUEL STATION/SHELL WHITEFIELD/PETROL REFILL', 'type' => 'Dr', 'amt' => 3800.00, 'cat' => 'PETROL', 'sub' => 'PETROL', 'div' => 'MOBILITY', 'tx' => 'ACTUAL', 'audit' => 'verified', 'cc' => 'CC_CAR', 'pc' => NULL, 'bud' => 'BUD_MOBILITY'],
        ['date' => '2026-11-09', 'account' => 'FED_SB_99980101746902', 'particulars' => 'FASTAG RECHARGE/NHAI TOLL PLAZA WALLET/IDFC-10928', 'type' => 'Dr', 'amt' => 2000.00, 'cat' => 'TOLLS FEE', 'sub' => 'TOLLS FEE', 'div' => 'COMPLIANCE', 'tx' => 'ACTUAL', 'audit' => 'verified', 'cc' => 'CC_CAR', 'pc' => NULL, 'bud' => 'BUD_MOBILITY'],
        ['date' => '2026-11-11', 'account' => 'HDFC_CC_0733', 'particulars' => 'UBER TRIP INDIA/AIRPORT TO ELECTRONIC CITY CAB', 'type' => 'Dr', 'amt' => 1420.00, 'cat' => 'TRANSPORT', 'sub' => 'TRANSPORT', 'div' => 'MOBILITY', 'tx' => 'ACTUAL', 'audit' => 'draft', 'cc' => 'CC_VARUN', 'pc' => NULL, 'bud' => 'BUD_MOBILITY'],

        // EMIS & HOUSING
        ['date' => '2026-11-05', 'account' => 'FED_SB_99980101746902', 'particulars' => 'STANDING INSTRUCTION/SBI HOME LOAN PRINCIPAL+INT/39820019918', 'type' => 'Dr', 'amt' => 36180.00, 'cat' => 'HOUSE/ROOM RENT', 'sub' => 'HOUSE/ROOM RENT', 'div' => 'SERVICES', 'tx' => 'ACTUAL', 'audit' => 'frozen', 'cc' => 'CC_HOME', 'pc' => NULL, 'bud' => 'BUD_LIVING'],
        ['date' => '2026-11-10', 'account' => 'ICICI_DM_3142', 'particulars' => 'ACH DEBIT-HDFC AUTO LOAN EMI/CRETA-859218', 'type' => 'Dr', 'amt' => 17540.00, 'cat' => 'LD PAYROLL', 'sub' => 'LD PAYROLL', 'div' => 'COMPLIANCE', 'tx' => 'ACTUAL', 'audit' => 'frozen', 'cc' => 'CC_CAR', 'pc' => NULL, 'bud' => 'BUD_MOBILITY'],

        // WEALTH & SIPS
        ['date' => '2026-11-07', 'account' => 'ICICI_DM_3142', 'particulars' => 'ACH DR-BSE STAR MF/PARAG PARIKH FLEXI CAP SIP/99128', 'type' => 'Dr', 'amt' => 25000.00, 'cat' => 'MUTUAL FUND', 'sub' => 'MUTUAL FUND', 'div' => 'WEALTH', 'tx' => 'ACTUAL', 'audit' => 'verified', 'cc' => 'CC_VARUN', 'pc' => NULL, 'bud' => 'BUD_INVEST'],
        ['date' => '2026-11-07', 'account' => 'ICICI_DM_3142', 'particulars' => 'ACH DR-BSE STAR MF/MIRAE ASSET LARGE CAP SIP/11092', 'type' => 'Dr', 'amt' => 15000.00, 'cat' => 'MUTUAL FUND', 'sub' => 'MUTUAL FUND', 'div' => 'WEALTH', 'tx' => 'ACTUAL', 'audit' => 'verified', 'cc' => 'CC_VARUN', 'pc' => NULL, 'bud' => 'BUD_INVEST'],

        // LIFESTYLE & DINING
        ['date' => '2026-11-09', 'account' => 'HDFC_CC_0733', 'particulars' => 'POS/SMOKE HOUSE DELI/WEEKEND FAMILY DINNER', 'type' => 'Dr', 'amt' => 3850.00, 'cat' => 'FOOD/SNACKS', 'sub' => 'FOOD/SNACKS', 'div' => 'LIVING', 'tx' => 'ACTUAL', 'audit' => 'verified', 'cc' => 'CC_VARUN', 'pc' => NULL, 'bud' => 'BUD_LIFESTYLE'],
        ['date' => '2026-11-10', 'account' => 'HDFC_CC_0733', 'particulars' => 'NETFLIX ENTERTAINMENT SERVICES/PREMIUM 4K FAMILY PLAN', 'type' => 'Dr', 'amt' => 649.00, 'cat' => 'DIGITAL SUBSCRIPTIONS', 'sub' => 'DIGITAL SUBSCRIPTIONS', 'div' => 'SERVICES', 'tx' => 'ACTUAL', 'audit' => 'verified', 'cc' => 'CC_VARUN', 'pc' => NULL, 'bud' => 'BUD_LIFESTYLE'],
        ['date' => '2026-11-12', 'account' => 'HDFC_CC_0733', 'particulars' => 'PVR INOX CINEMAS LTD/IMAX TICKETS & REFRESHMENTS', 'type' => 'Dr', 'amt' => 1820.00, 'cat' => 'MOVIE', 'sub' => 'MOVIE', 'div' => 'LIFESTYLE', 'tx' => 'ACTUAL', 'audit' => 'draft', 'cc' => 'CC_VARUN', 'pc' => NULL, 'bud' => 'BUD_LIFESTYLE'],

        // ROTATIONAL TRANSFERS (CONTRA / ATM)
        ['date' => '2026-11-06', 'account' => 'FED_SB_99980101746902', 'particulars' => 'ATM CASH WDL/FED BANK WHITEFIELD ATM/CARD-9918/CASH PHY', 'type' => 'Dr', 'amt' => 10000.00, 'cat' => 'CONTRA/TRANSFER', 'sub' => 'ATM CASH OUT', 'div' => 'INTERNAL', 'tx' => 'ROTATIONAL', 'audit' => 'frozen', 'cc' => 'CC_VARUN', 'pc' => NULL, 'bud' => NULL],
        ['date' => '2026-11-06', 'account' => 'Cash_1', 'particulars' => 'CASH DEPOSIT FROM FED BANK ATM/SELF WITHDRAWAL RESTOCK', 'type' => 'Cr', 'amt' => 10000.00, 'cat' => 'CONTRA/TRANSFER', 'sub' => 'ATM CASH OUT', 'div' => 'INTERNAL', 'tx' => 'ROTATIONAL', 'audit' => 'frozen', 'cc' => 'CC_VARUN', 'pc' => NULL, 'bud' => NULL],

        // DRAFT PENDING TRANSACTIONS (FOR DAILY VALIDATION DEMO)
        ['date' => '2026-11-15', 'account' => 'FED_SB_99980101746902', 'particulars' => 'UPI/631980192841/APOLLO PHARMACY WHITEFIELD/MEDS', 'type' => 'Dr', 'amt' => 1840.00, 'cat' => 'MEDICAL', 'sub' => 'MEDICAL', 'div' => 'LIVING', 'tx' => 'ACTUAL', 'audit' => 'draft', 'cc' => 'CC_HOME', 'pc' => NULL, 'bud' => 'BUD_HEALTH'],
        ['date' => '2026-11-16', 'account' => 'ICICI_DM_3142', 'particulars' => 'POS/CHAI POINT/TEAM SNACKS AND COFFEE MEET', 'type' => 'Dr', 'amt' => 680.00, 'cat' => 'FOOD/SNACKS', 'sub' => 'FOOD/SNACKS', 'div' => 'LIVING', 'tx' => 'ACTUAL', 'audit' => 'draft', 'cc' => 'CC_VARUN', 'pc' => NULL, 'bud' => 'BUD_LIVING'],
        ['date' => '2026-11-16', 'account' => 'ICICI_DM_3142', 'particulars' => 'UPI/632001928412/AMAZON SELLER REIMBURSEMENT REFUND', 'type' => 'Cr', 'amt' => 2490.00, 'cat' => 'REWARDS', 'sub' => 'GIFT AMOUNT', 'div' => 'EARNINGS', 'tx' => 'ACTUAL', 'audit' => 'draft', 'cc' => 'CC_VARUN', 'pc' => 'PC_CONSULTING', 'bud' => NULL],
        ['date' => '2026-11-17', 'account' => 'FED_SB_99980101746902', 'particulars' => 'UPI/632110928419/CARGO DELIVERY LOGISTICS CHARGE', 'type' => 'Dr', 'amt' => 850.00, 'cat' => 'CARGO/COURIER', 'sub' => 'CARGO/COURIER', 'div' => 'LIVING', 'tx' => 'ACTUAL', 'audit' => 'draft', 'cc' => 'CC_HOME', 'pc' => NULL, 'bud' => 'BUD_LIVING'],
        ['date' => '2026-11-17', 'account' => 'FED_SB_99980101746902', 'particulars' => 'UPI/632120938491/FREELANCE CLIENT ADVANCE MILESTONE 1', 'type' => 'Cr', 'amt' => 35000.00, 'cat' => 'LD SALARY/INCOME', 'sub' => 'LD SALARY/INCOME', 'div' => 'EARNINGS', 'tx' => 'ACTUAL', 'audit' => 'draft', 'cc' => 'CC_VARUN', 'pc' => 'PC_CONSULTING', 'bud' => 'BUD_INVEST'],
    ];

    $stmtTx = $pdo->prepare("
        INSERT INTO transactions (
            user_id, account_no, date, category_name, subcategory, group_type, net_type, sub_type,
            transaction_type, type, amount, notes, audit_status, balance, budget, cost_center, profit_center, project, division
        ) VALUES (
            :uid, :acc_no, :dt, :cat, :sub, :grp, :net, :subtype,
            :tx, :type, :amt, :notes, :audit, :bal, :bud, :cc, :pc, 'PRJ_MONEY_MATRIX', :div
        )
    ");

    $runningBal = 250000.00;
    foreach ($rawTransactions as $tx) {
        $deb = $tx['type'] === 'Dr' ? $tx['amt'] : 0.00;
        $cred = $tx['type'] === 'Cr' ? $tx['amt'] : 0.00;
        $runningBal += ($cred - $deb);

        $stmtTx->execute([
            ':uid' => $userId,
            ':acc_no' => $tx['account'],
            ':dt' => $tx['date'],
            ':cat' => $tx['cat'],
            ':sub' => $tx['sub'],
            ':grp' => $tx['div'],
            ':net' => $tx['type'] === 'Cr' ? 'INCOME' : 'NEEDS',
            ':subtype' => $tx['type'] === 'Cr' ? 'INCOME' : 'NEEDS',
            ':tx' => $tx['tx'],
            ':type' => $tx['type'],
            ':amt' => $tx['amt'],
            ':notes' => $tx['particulars'],
            ':audit' => $tx['audit'],
            ':bal' => $runningBal,
            ':bud' => $tx['bud'],
            ':cc' => $tx['cc'],
            ':pc' => $tx['pc'],
            ':div' => $tx['div'],
        ]);
    }
    echo "  ✓ Core Ledger seeded: " . count($rawTransactions) . " transactions (Frozen, Verified, & Drafts)\n";

    echo ">>> User ID {$userId} completely initialized!\n\n";
}

echo "========================================================\n";
echo "✓ ALL MASTER DATA SEEDED SUCCESSFULLY FOR ALL MODULES!\n";
echo "========================================================\n";
