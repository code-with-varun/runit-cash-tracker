<?php
// MoneyMatrix AI — Events & Social Gift / Contribution Registry API (Moi Tracker)
// Multi-dimensional social reciprocity ledger for gifts given & received across functions and family events

require_once __DIR__ . '/config/cors.php';
require_once __DIR__ . '/config/db.php';
require_once __DIR__ . '/helpers/response.php';

handleCors();

try {
    $pdo = getDb();
    ensureSchema($pdo);

    $method = $_SERVER['REQUEST_METHOD'];
    $userId = (int)($_GET['user_id'] ?? ($_SERVER['HTTP_X_USER_ID'] ?? 2));
    if ($userId <= 0) $userId = 2; // Default user

    // ----------------------------------------------------
    // GET: Retrieve Contributions, Reciprocity & Event Stats
    // ----------------------------------------------------
    if ($method === 'GET') {
        $direction = $_GET['direction'] ?? 'all'; // 'all' | 'given' | 'received'
        $search = trim($_GET['search'] ?? '');
        $year = isset($_GET['year']) && $_GET['year'] !== 'all' ? (int)$_GET['year'] : null;
        $eventName = trim($_GET['event_name'] ?? '');
        $personName = trim($_GET['person_name'] ?? '');

        // Base query
        $sql = "SELECT * FROM `contributions` WHERE user_id = :uid";
        $params = [':uid' => $userId];

        if ($direction === 'given' || $direction === 'received') {
            $sql .= " AND direction = :dir";
            $params[':dir'] = $direction;
        }

        if (!empty($year)) {
            $sql .= " AND YEAR(event_date) = :yr";
            $params[':yr'] = $year;
        }

        if (!empty($eventName)) {
            $sql .= " AND event_name = :ev";
            $params[':ev'] = $eventName;
        }

        if (!empty($personName)) {
            $sql .= " AND person_name = :pname";
            $params[':pname'] = $personName;
        }

        if (!empty($search)) {
            $sql .= " AND (person_name LIKE :s OR event_name LIKE :s OR gift_description LIKE :s OR notes LIKE :s)";
            $params[':s'] = "%{$search}%";
        }

        $sql .= " ORDER BY event_date DESC, id DESC";

        $stmt = $pdo->prepare($sql);
        $stmt->execute($params);
        $contributions = $stmt->fetchAll(PDO::FETCH_ASSOC);

        // Calculate Overall Financial Aggregates
        $aggStmt = $pdo->prepare("
            SELECT
                COUNT(*) AS total_count,
                COALESCE(SUM(CASE WHEN direction = 'given' THEN amount ELSE 0 END), 0) AS total_given,
                COALESCE(SUM(CASE WHEN direction = 'received' THEN amount ELSE 0 END), 0) AS total_received,
                COUNT(DISTINCT person_name) AS unique_persons,
                COUNT(DISTINCT event_name) AS unique_events,
                COUNT(CASE WHEN direction = 'given' THEN 1 END) AS given_count,
                COUNT(CASE WHEN direction = 'received' THEN 1 END) AS received_count
            FROM `contributions`
            WHERE user_id = :uid
        ");
        $aggStmt->execute([':uid' => $userId]);
        $summary = $aggStmt->fetch(PDO::FETCH_ASSOC);
        $summary['net_balance'] = (float)$summary['total_received'] - (float)$summary['total_given'];

        // Person-wise Reciprocity Matrix (Social Relationship Balance)
        $recipStmt = $pdo->prepare("
            SELECT
                person_name,
                relationship,
                COUNT(*) AS total_interactions,
                COALESCE(SUM(CASE WHEN direction = 'given' THEN amount ELSE 0 END), 0) AS given_amount,
                COALESCE(SUM(CASE WHEN direction = 'received' THEN amount ELSE 0 END), 0) AS received_amount,
                (COALESCE(SUM(CASE WHEN direction = 'received' THEN amount ELSE 0 END), 0) - 
                 COALESCE(SUM(CASE WHEN direction = 'given' THEN amount ELSE 0 END), 0)) AS net_position,
                MAX(event_date) AS last_date,
                MAX(event_name) AS last_event
            FROM `contributions`
            WHERE user_id = :uid
            GROUP BY person_name, relationship
            ORDER BY total_interactions DESC, last_date DESC
        ");
        $recipStmt->execute([':uid' => $userId]);
        $reciprocity = $recipStmt->fetchAll(PDO::FETCH_ASSOC);

        // Event-wise Summary
        $evStmt = $pdo->prepare("
            SELECT
                event_name,
                event_type,
                direction,
                COUNT(*) AS entry_count,
                SUM(amount) AS total_amount,
                MIN(event_date) AS event_date
            FROM `contributions`
            WHERE user_id = :uid
            GROUP BY event_name, event_type, direction
            ORDER BY event_date DESC
        ");
        $evStmt->execute([':uid' => $userId]);
        $eventsSummary = $evStmt->fetchAll(PDO::FETCH_ASSOC);

        jsonResponse([
            'success' => true,
            'contributions' => $contributions,
            'summary' => $summary,
            'reciprocity' => $reciprocity,
            'events_summary' => $eventsSummary
        ]);
        exit;
    }

    // ----------------------------------------------------
    // POST: Create New Gift / Contribution Entry
    // ----------------------------------------------------
    if ($method === 'POST') {
        $input = getJsonInput();

        $eventName = trim($input['event_name'] ?? '');
        $eventType = trim($input['event_type'] ?? 'Wedding');
        $eventDate = trim($input['event_date'] ?? date('Y-m-d'));
        $direction = strtolower(trim($input['direction'] ?? 'given')); // 'given' or 'received'
        $personName = trim($input['person_name'] ?? '');
        $relationship = trim($input['relationship'] ?? 'Friend');
        $amount = (float)($input['amount'] ?? 0);
        $paymentMode = trim($input['payment_mode'] ?? 'Cash');
        $giftDescription = trim($input['gift_description'] ?? '');
        $accountNo = trim($input['account_no'] ?? 'Cash_1');
        $notes = trim($input['notes'] ?? '');
        $syncToLedger = !empty($input['sync_to_ledger']) ? 1 : 0;

        if (empty($eventName)) {
            jsonResponse(['success' => false, 'error' => 'Event name is required.'], 400);
        }
        if (empty($personName)) {
            jsonResponse(['success' => false, 'error' => 'Person name is required.'], 400);
        }

        $linkedTxId = null;

        // Auto-sync with Cash or Bank Ledger
        if ($syncToLedger && $amount > 0 && in_array($paymentMode, ['Cash', 'UPI', 'Bank Transfer', 'GPay', 'PhonePe'])) {
            $txType = ($direction === 'given') ? 'Dr' : 'Cr';
            $targetSubcat = ($direction === 'given') ? 'CONTRIBUTION/GIFTS/CHARITY' : 'GIFT AMOUNT';

            // Find matching category
            $catStmt = $pdo->prepare("SELECT * FROM `categories` WHERE subcategory = :sc OR name = :sc LIMIT 1");
            $catStmt->execute([':sc' => $targetSubcat]);
            $cat = $catStmt->fetch(PDO::FETCH_ASSOC);

            $particulars = ($direction === 'given' ? 'Gift to ' : 'Gift from ') . $personName . ' (' . $eventName . ')';
            $txNotes = $giftDescription ? "{$giftDescription} | {$notes}" : $notes;

            $insertTx = $pdo->prepare("
                INSERT INTO `transactions` (
                    user_id, date, tran_date, tran_no, account_no, particulars, notes, amount, type,
                    category_id, category_name, subcategory, category, division,
                    transaction_type, audit_status, tagging, remarks, mode, method
                ) VALUES (
                    :uid, :dt, :dt, :tno, :acc, :part, :notes, :amt, :type,
                    :cat_id, :cat_name, :subcat, :cat, :div,
                    'ACTUAL', 'verified', 'EVENT_GIFT', :rem, 'ONLINE', :mode
                )
            ");

            $autoTranNo = 'TXN_' . date('YmdHis') . '_' . rand(100, 999);
            $insertTx->execute([
                ':uid' => $userId,
                ':dt' => $eventDate,
                ':tno' => $autoTranNo,
                ':acc' => $accountNo,
                ':part' => $particulars,
                ':notes' => $txNotes,
                ':amt' => $amount,
                ':type' => $txType,
                ':cat_id' => $cat['id'] ?? null,
                ':cat_name' => $cat['name'] ?? $targetSubcat,
                ':subcat' => $cat['subcategory'] ?? $targetSubcat,
                ':cat' => $cat['category'] ?? ($direction === 'given' ? 'PHILANTHROPY' : 'REWARDS'),
                ':div' => $cat['division'] ?? ($direction === 'given' ? 'LIFESTYLE' : 'EARNINGS'),
                ':rem' => "Contribution Tracker Linked: {$eventName}",
                ':mode' => ($paymentMode === 'Cash') ? 'CASH' : 'UPI'
            ]);

            $linkedTxId = (int)$pdo->lastInsertId();

            // Update account balance
            $delta = ($txType === 'Cr') ? $amount : -$amount;
            $updAcc = $pdo->prepare("UPDATE `accounts` SET balance = balance + :delta WHERE code = :acc AND (user_id = :uid OR user_id IS NULL)");
            $updAcc->execute([':delta' => $delta, ':acc' => $accountNo, ':uid' => $userId]);
        }

        // Insert into contributions table
        $insStmt = $pdo->prepare("
            INSERT INTO `contributions` (
                user_id, event_name, event_type, event_date, direction, person_name, relationship,
                amount, payment_mode, gift_description, account_no, notes, sync_to_ledger, transaction_id
            ) VALUES (
                :uid, :ev, :ev_type, :ev_dt, :dir, :pname, :rel,
                :amt, :pmode, :gdesc, :acc, :notes, :sync, :tx_id
            )
        ");

        $insStmt->execute([
            ':uid' => $userId,
            ':ev' => $eventName,
            ':ev_type' => $eventType,
            ':ev_dt' => $eventDate,
            ':dir' => $direction,
            ':pname' => $personName,
            ':rel' => $relationship,
            ':amt' => $amount,
            ':pmode' => $paymentMode,
            ':gdesc' => $giftDescription ?: null,
            ':acc' => $accountNo,
            ':notes' => $notes ?: null,
            ':sync' => $syncToLedger,
            ':tx_id' => $linkedTxId
        ]);

        $newId = (int)$pdo->lastInsertId();

        jsonResponse([
            'success' => true,
            'message' => 'Gift contribution recorded successfully.',
            'id' => $newId,
            'linked_transaction_id' => $linkedTxId
        ]);
        exit;
    }

    // ----------------------------------------------------
    // PUT: Update Existing Contribution
    // ----------------------------------------------------
    if ($method === 'PUT') {
        $id = (int)($_GET['id'] ?? 0);
        $input = getJsonInput();
        if ($id <= 0 && isset($input['id'])) $id = (int)$input['id'];

        if ($id <= 0) {
            jsonResponse(['success' => false, 'error' => 'Valid contribution ID is required.'], 400);
        }

        // Fetch existing
        $fetchStmt = $pdo->prepare("SELECT * FROM `contributions` WHERE id = :id AND user_id = :uid");
        $fetchStmt->execute([':id' => $id, ':uid' => $userId]);
        $existing = $fetchStmt->fetch(PDO::FETCH_ASSOC);

        if (!$existing) {
            jsonResponse(['success' => false, 'error' => 'Contribution not found.'], 404);
        }

        $eventName = trim($input['event_name'] ?? $existing['event_name']);
        $eventType = trim($input['event_type'] ?? $existing['event_type']);
        $eventDate = trim($input['event_date'] ?? $existing['event_date']);
        $direction = strtolower(trim($input['direction'] ?? $existing['direction']));
        $personName = trim($input['person_name'] ?? $existing['person_name']);
        $relationship = trim($input['relationship'] ?? $existing['relationship']);
        $amount = isset($input['amount']) ? (float)$input['amount'] : (float)$existing['amount'];
        $paymentMode = trim($input['payment_mode'] ?? $existing['payment_mode']);
        $giftDescription = trim($input['gift_description'] ?? ($existing['gift_description'] ?? ''));
        $accountNo = trim($input['account_no'] ?? $existing['account_no']);
        $notes = trim($input['notes'] ?? ($existing['notes'] ?? ''));

        $updStmt = $pdo->prepare("
            UPDATE `contributions` SET
                event_name = :ev,
                event_type = :ev_type,
                event_date = :ev_dt,
                direction = :dir,
                person_name = :pname,
                relationship = :rel,
                amount = :amt,
                payment_mode = :pmode,
                gift_description = :gdesc,
                account_no = :acc,
                notes = :notes
            WHERE id = :id AND user_id = :uid
        ");

        $updStmt->execute([
            ':ev' => $eventName,
            ':ev_type' => $eventType,
            ':ev_dt' => $eventDate,
            ':dir' => $direction,
            ':pname' => $personName,
            ':rel' => $relationship,
            ':amt' => $amount,
            ':pmode' => $paymentMode,
            ':gdesc' => $giftDescription ?: null,
            ':acc' => $accountNo,
            ':notes' => $notes ?: null,
            ':id' => $id,
            ':uid' => $userId
        ]);

        // If linked transaction exists, update its particulars, amount, date
        if (!empty($existing['transaction_id'])) {
            $txId = (int)$existing['transaction_id'];
            $particulars = ($direction === 'given' ? 'Gift to ' : 'Gift from ') . $personName . ' (' . $eventName . ')';
            $txNotes = $giftDescription ? "{$giftDescription} | {$notes}" : $notes;
            $txType = ($direction === 'given') ? 'Dr' : 'Cr';

            $updTx = $pdo->prepare("
                UPDATE `transactions` SET
                    particulars = :part,
                    notes = :notes,
                    amount = :amt,
                    date = :dt,
                    tran_date = :dt,
                    type = :type,
                    account_no = :acc
                WHERE id = :tx_id AND user_id = :uid
            ");
            $updTx->execute([
                ':part' => $particulars,
                ':notes' => $txNotes,
                ':amt' => $amount,
                ':dt' => $eventDate,
                ':type' => $txType,
                ':acc' => $accountNo,
                ':tx_id' => $txId,
                ':uid' => $userId
            ]);
        }

        jsonResponse(['success' => true, 'message' => 'Contribution updated successfully.']);
        exit;
    }

    // ----------------------------------------------------
    // DELETE: Delete Contribution (and optionally linked tx)
    // ----------------------------------------------------
    if ($method === 'DELETE') {
        $id = (int)($_GET['id'] ?? 0);
        if ($id <= 0) {
            jsonResponse(['success' => false, 'error' => 'Contribution ID required.'], 400);
        }

        // Fetch existing
        $fetchStmt = $pdo->prepare("SELECT * FROM `contributions` WHERE id = :id AND user_id = :uid");
        $fetchStmt->execute([':id' => $id, ':uid' => $userId]);
        $existing = $fetchStmt->fetch(PDO::FETCH_ASSOC);

        if (!$existing) {
            jsonResponse(['success' => false, 'error' => 'Contribution not found.'], 404);
        }

        // If linked transaction exists and delete requested
        if (!empty($existing['transaction_id'])) {
            $txId = (int)$existing['transaction_id'];
            $delTx = $pdo->prepare("DELETE FROM `transactions` WHERE id = :tx_id AND user_id = :uid");
            $delTx->execute([':tx_id' => $txId, ':uid' => $userId]);

            // Revert balance
            $delta = ($existing['direction'] === 'given') ? (float)$existing['amount'] : -(float)$existing['amount'];
            $revertAcc = $pdo->prepare("UPDATE `accounts` SET balance = balance + :delta WHERE code = :acc AND (user_id = :uid OR user_id IS NULL)");
            $revertAcc->execute([':delta' => $delta, ':acc' => $existing['account_no'], ':uid' => $userId]);
        }

        $delStmt = $pdo->prepare("DELETE FROM `contributions` WHERE id = :id AND user_id = :uid");
        $delStmt->execute([':id' => $id, ':uid' => $userId]);

        jsonResponse(['success' => true, 'message' => 'Contribution deleted successfully.']);
        exit;
    }

    jsonResponse(['success' => false, 'error' => 'Method not allowed.'], 405);

} catch (Exception $e) {
    jsonResponse(['success' => false, 'error' => $e->getMessage()], 500);
}
