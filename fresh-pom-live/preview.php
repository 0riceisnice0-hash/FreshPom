<?php
if (PHP_SAPI !== 'cli-server') {
    http_response_code(404);
    return;
}
$path = parse_url($_SERVER['REQUEST_URI'], PHP_URL_PATH);
if ($path === '/assets/orchard-pour.mp4') {
    $film = __DIR__ . '/assets/orchard-pour.mp4';
    if (!is_readable($film)) {
        http_response_code(404);
        return true;
    }
    $method = $_SERVER['REQUEST_METHOD'];
    if ($method !== 'GET' && $method !== 'HEAD') {
        header('Allow: GET, HEAD');
        http_response_code(405);
        return true;
    }
    $handle = fopen($film, 'rb');
    if (!$handle) {
        http_response_code(503);
        return true;
    }
    $length = fstat($handle)['size'];
    $start = 0;
    $end = $length - 1;
    if ($method === 'GET' && isset($_SERVER['HTTP_RANGE'])) {
        if (!preg_match('/^bytes=(\d*)-(\d*)$/D', $_SERVER['HTTP_RANGE'], $range) || ($range[1] === '' && $range[2] === '')) {
            $start = -1;
        } elseif ($range[1] === '') {
            $start = (int)$range[2] > 0 ? max(0, $length - (int)$range[2]) : -1;
        } else {
            $start = (int)$range[1];
            if ($range[2] !== '') {
                $end = min($end, (int)$range[2]);
            }
        }
        if ($start < 0 || $start > $end) {
            header('Content-Range: bytes */' . $length);
            http_response_code(416);
            fclose($handle);
            return true;
        }
        header("Content-Range: bytes $start-$end/$length", true, 206);
    }
    $remaining = $end - $start + 1;
    header('Content-Type: video/mp4');
    header('Accept-Ranges: bytes');
    header('Cache-Control: no-cache');
    header('Content-Length: ' . $remaining);
    if ($method === 'GET') {
        fseek($handle, $start);
        while ($remaining > 0 && !feof($handle) && !connection_aborted()) {
            $chunk = fread($handle, min($remaining, 65536));
            if ($chunk === false || $chunk === '') {
                break;
            }
            echo $chunk;
            $remaining -= strlen($chunk);
        }
    }
    fclose($handle);
    return true;
}
if ($path === '/') {
    require __DIR__ . '/front-page.php';
    return true;
}
return false;

