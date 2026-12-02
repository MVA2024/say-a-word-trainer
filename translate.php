<?php

header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');
header('X-Content-Type-Options: nosniff');

function sendError($status, $message)
{
    http_response_code($status);
    echo json_encode(['error' => $message]);
    exit;
}

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    header('Allow: POST');
    sendError(405, 'Method not allowed');
}

$contentType = explode(';', $_SERVER['CONTENT_TYPE'] ?? '', 2)[0];
if (strtolower(trim($contentType)) !== 'application/json') {
    sendError(415, 'Expected application/json');
}

$body = file_get_contents('php://input', false, null, 0, 4097);
if ($body === false || strlen($body) > 4096) {
    sendError(413, 'Request is too large');
}

$input = json_decode($body, true);
$word = $input['q'] ?? null;
$pair = $input['langpair'] ?? null;
if (!is_string($word) || trim($word) === '' || strlen($word) > 500 || !in_array($pair, ['en|ru', 'ru|en'], true)) {
    sendError(400, 'Invalid word or language pair');
}

if (!function_exists('curl_init')) {
    sendError(503, 'Translation is unavailable');
}

$query = ['q' => trim($word), 'langpair' => $pair];
$dictionaryOnly = ($input['mt'] ?? null) === 0;
if ($dictionaryOnly) {
    $query['mt'] = 0;
}

$upstream = 'https://api.mymemory.translated.net/get?' . http_build_query($query, '', '&', PHP_QUERY_RFC3986);
$curl = curl_init($upstream);
curl_setopt_array($curl, [
    CURLOPT_RETURNTRANSFER => true,
    CURLOPT_CONNECTTIMEOUT_MS => 1500,
    CURLOPT_TIMEOUT_MS => $dictionaryOnly ? 2000 : 4500,
    CURLOPT_HTTPHEADER => ['Accept: application/json'],
]);

$response = curl_exec($curl);
if ($response === false) {
    $timedOut = curl_errno($curl) === CURLE_OPERATION_TIMEDOUT;
    sendError($timedOut ? 504 : 502, 'Translation service did not respond');
}

$status = curl_getinfo($curl, CURLINFO_HTTP_CODE);
if ($status === 429) {
    sendError(429, 'Translation limit reached');
}

$data = json_decode($response, true);
if ($status !== 200 || !is_array($data) || !isset($data['responseStatus'])) {
    sendError(502, 'Invalid response from translation service');
}

echo $response;
