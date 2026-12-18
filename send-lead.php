<?php
/**
 * Bogemia B2B Partners Landing (bogemia.in.ua) — Verified Lead Handler (PHP 5.6 – 8.3 compatible)
 * Handles JSON/POST from assets/js/app.js (5-step Partner Quiz & Callback Modal, all 6 (+1) B2B types).
 * 1) Validates & saves every B2B lead (with partner_role, key_argument & UTM tags) to protected leads_log/leads.jsonl.
 * 2) Sends instant UTF-8 email backup notification via Hosting Ukraine mail().
 * 3) Bitrix24 CRM delivery: configure EITHER dedicated Make.com webhook in assets/js/app.js
 *    OR $BITRIX24_WEBHOOK_URL below (never both simultaneously to prevent duplicate CRM leads).
 */

header('Content-Type: application/json; charset=utf-8');
header('X-Content-Type-Options: nosniff');

$method = isset($_SERVER['REQUEST_METHOD']) ? $_SERVER['REQUEST_METHOD'] : 'GET';

if ($method === 'OPTIONS') {
    http_response_code(200);
    echo json_encode(array('success' => true));
    exit;
}

if ($method !== 'POST') {
    http_response_code(405);
    echo json_encode(array('success' => false, 'error' => 'Method Not Allowed'));
    exit;
}

// ==================== CONFIGURATION ====================
$SITE_LABEL = isset($_SERVER['HTTP_HOST']) ? $_SERVER['HTTP_HOST'] : 'bogemia.in.ua';
$RECIPIENT_EMAILS = array('xmavar@gmail.com');
$FROM_EMAIL = 'noreply@bogemia.in.ua';
// Keep empty while Make.com webhook in assets/js/app.js creates B2B leads in Bitrix24 (prevents duplicate CRM leads).
$BITRIX24_WEBHOOK_URL = '';
$LEAD_SOURCE_LABEL = 'B2B Лендінг bogemia.in.ua';
// =======================================================

$raw = file_get_contents('php://input');
$data = json_decode($raw ? $raw : '', true);
if (!is_array($data)) {
    $data = $_POST;
}

function b2b_clean($v, $maxLen) {
    $s = trim((string)($v !== null ? $v : ''));
    $cleaned = preg_replace('/[\x00-\x08\x0B\x0C\x0E-\x1F]/u', '', $s);
    if ($cleaned !== null) {
        $s = $cleaned;
    }
    if (function_exists('mb_substr')) {
        return mb_substr($s, 0, $maxLen, 'UTF-8');
    }
    return substr($s, 0, $maxLen);
}

$nameRaw            = isset($data['name']) ? $data['name'] : (isset($data['client_name']) ? $data['client_name'] : '');
$phoneRaw           = isset($data['phone']) ? $data['phone'] : (isset($data['client_phone']) ? $data['client_phone'] : '');
$subjectRaw         = isset($data['subject']) ? $data['subject'] : (isset($data['form_subject']) ? $data['form_subject'] : 'B2B-заявка партнера bogemia.in.ua');
$channelRaw         = isset($data['channel']) ? $data['channel'] : 'Телефонний дзвінок';
$partnerRoleRaw     = isset($data['partner_role']) ? $data['partner_role'] : '';
$selectedTabRoleRaw = isset($data['selected_tab_role']) ? $data['selected_tab_role'] : '';
$equipmentFocusRaw  = isset($data['equipment_focus']) ? $data['equipment_focus'] : '';
$keyArgumentRaw     = isset($data['key_argument']) ? $data['key_argument'] : '';
$regionRaw          = isset($data['region']) ? $data['region'] : '';
$monthlyVolumeRaw   = isset($data['monthly_volume']) ? $data['monthly_volume'] : '';
$companyTgRaw       = isset($data['company_tg']) ? $data['company_tg'] : '';
$messageRaw         = isset($data['message']) ? $data['message'] : '';

$name            = b2b_clean($nameRaw, 120);
$phone           = b2b_clean($phoneRaw, 40);
$subject         = b2b_clean($subjectRaw, 220);
$channel         = b2b_clean($channelRaw, 60);
$partnerRole     = b2b_clean($partnerRoleRaw, 180);
$selectedTabRole = b2b_clean($selectedTabRoleRaw, 180);
$equipmentFocus  = b2b_clean($equipmentFocusRaw, 220);
$keyArgument     = b2b_clean($keyArgumentRaw, 240);
$region          = b2b_clean($regionRaw, 160);
$monthlyVolume   = b2b_clean($monthlyVolumeRaw, 140);
$companyTg       = b2b_clean($companyTgRaw, 160);
$message         = b2b_clean($messageRaw, 3500);
$utm             = (isset($data['utm']) && is_array($data['utm'])) ? $data['utm'] : array();

$digits = preg_replace('/\D+/', '', $phone);
if ($digits === null) {
    $digits = '';
}
$nameLen = function_exists('mb_strlen') ? mb_strlen($name, 'UTF-8') : strlen($name);
if ($nameLen < 2 || strlen($digits) < 9 || strlen($digits) > 15) {
    http_response_code(400);
    echo json_encode(array('success' => false, 'error' => 'Invalid name or phone'));
    exit;
}

$ip = isset($_SERVER['HTTP_X_FORWARDED_FOR'])
    ? $_SERVER['HTTP_X_FORWARDED_FOR']
    : (isset($_SERVER['REMOTE_ADDR']) ? $_SERVER['REMOTE_ADDR'] : '');

$record = array(
    'timestamp'         => date('Y-m-d H:i:s T'),
    'ip'                => $ip,
    'site_id'           => 'bogemia_in_ua_b2b',
    'target_domain'     => 'bogemia.in.ua',
    'source_label'      => $LEAD_SOURCE_LABEL,
    'subject'           => $subject,
    'name'              => $name,
    'phone'             => $phone,
    'channel'           => $channel,
    'partner_role'      => $partnerRole,
    'selected_tab_role' => $selectedTabRole,
    'equipment_focus'   => $equipmentFocus,
    'key_argument'      => $keyArgument,
    'region'            => $region,
    'monthly_volume'    => $monthlyVolume,
    'company_tg'        => $companyTg,
    'message'           => $message,
    'utm'               => $utm,
);

// 1) Persistent protected backup log (leads_log/.htaccess denies direct web access)
$logDir = __DIR__ . '/leads_log';
if (!is_dir($logDir)) {
    @mkdir($logDir, 0750, true);
}
$jsonFlags = 0;
if (defined('JSON_UNESCAPED_UNICODE')) {
    $jsonFlags |= JSON_UNESCAPED_UNICODE;
}
if (defined('JSON_UNESCAPED_SLASHES')) {
    $jsonFlags |= JSON_UNESCAPED_SLASHES;
}
$logWritten = (@file_put_contents(
    $logDir . '/leads.jsonl',
    json_encode($record, $jsonFlags) . PHP_EOL,
    FILE_APPEND | LOCK_EX
) !== false);

// 2) Instant UTF-8 email delivery
$lines = array(
    'Нова B2B-заявка з лендінгу bogemia.in.ua (' . $SITE_LABEL . ')',
    'Джерело CRM: ' . $LEAD_SOURCE_LABEL,
    'Дата/час: ' . $record['timestamp'],
    'Тема: ' . $subject,
    "Ім'я: " . $name,
    'Телефон: ' . $phone,
    'Канал відповіді: ' . $channel,
);
if ($partnerRole !== '') {
    $lines[] = 'Тип B2B-партнера: ' . $partnerRole;
}
if ($selectedTabRole !== '' && $selectedTabRole !== $partnerRole) {
    $lines[] = 'Обрана вкладка на сторінці: ' . $selectedTabRole;
}
if ($equipmentFocus !== '') {
    $lines[] = 'Товарні групи: ' . $equipmentFocus;
}
if ($keyArgument !== '') {
    $lines[] = 'Ключовий аргумент (що спрацювало): ' . $keyArgument;
}
if ($region !== '') {
    $lines[] = 'Регіон / місто: ' . $region;
}
if ($monthlyVolume !== '') {
    $lines[] = 'Орієнтовний обсяг: ' . $monthlyVolume;
}
if ($companyTg !== '') {
    $lines[] = 'Компанія / Telegram: ' . $companyTg;
}
if ($message !== '') {
    $lines[] = '';
    $lines[] = 'Деталі B2B-звернення:';
    $lines[] = $message;
}
$bodyText = implode("\r\n", $lines);

$encodedSubject = '=?UTF-8?B?' . base64_encode('[bogemia.in.ua] ' . $subject) . '?=';
$headers = implode("\r\n", array(
    'MIME-Version: 1.0',
    'Content-Type: text/plain; charset=UTF-8',
    'From: Bogemia B2B <' . $FROM_EMAIL . '>',
    'Reply-To: ' . $FROM_EMAIL,
));

$mailOk = false;
foreach ($RECIPIENT_EMAILS as $to) {
    if (filter_var($to, FILTER_VALIDATE_EMAIL)) {
        if (@mail($to, $encodedSubject, $bodyText, $headers, '-f' . $FROM_EMAIL)) {
            $mailOk = true;
        }
    }
}

// 3) Optional direct Bitrix24 CRM integration (disabled while Make.com handles Bitrix24)
$bitrixOk = null;
if ($BITRIX24_WEBHOOK_URL !== '' && function_exists('curl_init')) {
    $bxTitleParts = array('[bogemia.in.ua]');
    if ($partnerRole !== '') {
        $bxTitleParts[] = $partnerRole;
    }
    $bxTitleParts[] = $name;
    $bxFields = array(
        'TITLE'              => implode(' · ', $bxTitleParts),
        'NAME'               => $name,
        'PHONE'              => array(array('VALUE' => $phone, 'VALUE_TYPE' => 'WORK')),
        'SOURCE_ID'          => 'WEB',
        'SOURCE_DESCRIPTION' => $LEAD_SOURCE_LABEL,
        'COMMENTS'           => $bodyText,
        'UTM_SOURCE'         => b2b_clean(isset($utm['utm_source']) ? $utm['utm_source'] : '', 120),
        'UTM_MEDIUM'         => b2b_clean(isset($utm['utm_medium']) ? $utm['utm_medium'] : '', 120),
        'UTM_CAMPAIGN'       => b2b_clean(isset($utm['utm_campaign']) ? $utm['utm_campaign'] : '', 120),
        'UTM_CONTENT'        => b2b_clean(isset($utm['utm_content']) ? $utm['utm_content'] : '', 120),
        'UTM_TERM'           => b2b_clean(isset($utm['utm_term']) ? $utm['utm_term'] : '', 120),
    );
    $ch = curl_init($BITRIX24_WEBHOOK_URL);
    if ($ch !== false) {
        curl_setopt_array($ch, array(
            CURLOPT_POST           => true,
            CURLOPT_RETURNTRANSFER => true,
            CURLOPT_TIMEOUT        => 8,
            CURLOPT_HTTPHEADER     => array('Content-Type: application/json'),
            CURLOPT_POSTFIELDS     => json_encode(array('fields' => $bxFields), $jsonFlags),
        ));
        $bxResp = curl_exec($ch);
        $bxCode = (int)curl_getinfo($ch, CURLINFO_HTTP_CODE);
        curl_close($ch);
        $bitrixOk = ($bxResp !== false && $bxCode >= 200 && $bxCode < 300);
    }
}

http_response_code(200);
echo json_encode(array(
    'success' => true,
    'logged'  => $logWritten,
    'mail'    => $mailOk,
    'bitrix'  => $bitrixOk,
));
