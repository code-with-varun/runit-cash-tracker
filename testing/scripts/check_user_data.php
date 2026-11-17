<?php
require_once __DIR__ . '/../../code/api/config/db.php';
$pdo = getDb();

$users = $pdo->query("SELECT id, username, name FROM users")->fetchAll();
echo "========================================================\n";
echo " DATABASE RECORD COUNTS PER USER\n";
echo "========================================================\n";

$tables = [
    'accounts',
    'transactions',
    'categories',
    'budgets_master',
    'cost_centers',
    'profit_centers',
    'projects',
    'budgets',
    'loan_masters',
    'loan_amortization_schedule',
    'stock_holdings',
    'career_milestones',
    'contributions',
    'daily_closing_snapshots',
];

foreach ($users as $u) {
    echo "\nUser [{$u['id']}] {$u['username']} ({$u['name']}):\n";
    foreach ($tables as $t) {
        try {
            $stmt = $pdo->prepare("SELECT COUNT(*) FROM `{$t}` WHERE user_id = :uid");
            $stmt->execute([':uid' => $u['id']]);
            $count = $stmt->fetchColumn();
            echo "  - {$t}: {$count}\n";
        } catch (Exception $e) {
            echo "  - {$t}: (Error: " . $e->getMessage() . ")\n";
        }
    }
}
