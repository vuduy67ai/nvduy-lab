<?php
// Generated entry point. Only the public page metadata and URL depend on the request.
// To pin one canonical domain, replace the empty string below with its HTTPS origin.
$publicOrigin = '';
$host = strtolower($_SERVER['HTTP_HOST'] ?? '');
$domain = preg_replace('/:[0-9]{1,5}$/D', '', $host);
if (!preg_match('/^[a-z0-9.-]+(?::[0-9]{1,5})?$/D', $host)
    || !filter_var($domain, FILTER_VALIDATE_DOMAIN, FILTER_FLAG_HOSTNAME)) {
    http_response_code(400);
    exit;
}
$local = $domain === 'localhost' || $domain === '127.0.0.1';
$origin = $publicOrigin ?: ($local ? 'http://' . $host : 'https://' . $domain);
$path = explode('?', $_SERVER['REQUEST_URI'] ?? '/', 2)[0];
$path = strtolower(rtrim($path, '/'));
if ($path === '' || $path === '/index.php' || $path === '/index.html') $path = '/';
$pages = json_decode(<<<'LAB_PAGES'
@@PAGES@@
LAB_PAGES
, true, 32, JSON_THROW_ON_ERROR);

header('X-Content-Type-Options: nosniff');
header('Referrer-Policy: strict-origin-when-cross-origin');
if ($path === '/robots.txt') {
    header('Content-Type: text/plain; charset=UTF-8');
    echo "User-agent: *\nAllow: /\nSitemap: " . $origin . "/sitemap.xml\n";
    exit;
}
if ($path === '/sitemap.xml') {
    header('Content-Type: application/xml; charset=UTF-8');
    echo '<?xml version="1.0" encoding="UTF-8"?>' . "\n";
    echo '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">' . "\n";
    foreach ($pages as $route => $meta) {
        echo '<url><loc>' . htmlspecialchars($origin . $route, ENT_XML1, 'UTF-8') . "</loc></url>\n";
    }
    echo "</urlset>\n";
    exit;
}
$found = isset($pages[$path]);
if (!$found) http_response_code(404);
header('Content-Type: text/html; charset=UTF-8');
header('Cache-Control: no-cache');
function labEscape($value) {
    return htmlspecialchars($value, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8');
}
$title = labEscape(($pages[$path]['title'] ?? 'Không tìm thấy trang') . ' · NVDUY LAB');
$description = labEscape($pages[$path]['description'] ?? 'Trang này không tồn tại. Tìm thí nghiệm trong thư viện NVDUY LAB.');
$canonical = labEscape($origin . ($found ? $path : '/'));
?>
