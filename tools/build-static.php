<?php
// Renders the fresh-pom-live theme into a static site for GitHub Pages.
// Usage: php tools/build-static.php [output-dir]   (default: dist)
// Asset URLs become relative ("./assets/..."), so the site works under any sub-path.

function get_template_directory_uri() { return '.'; }

$root = dirname(__DIR__);
$source = $root . '/fresh-pom-live';
$output = $argv[1] ?? $root . '/dist';

// Files that only matter to the PHP/WordPress preview, or are no longer used by the page.
$skip = ['front-page.php', 'index.php', 'preview.php', 'parts', 'assets/orchard-pour.mp4'];

function copy_tree(string $from, string $to, string $relative, array $skip): void {
    if (!is_dir($to)) mkdir($to, 0777, true);
    foreach (scandir($from) as $name) {
        if ($name === '.' || $name === '..') continue;
        $path = ltrim("$relative/$name", '/');
        if (in_array($path, $skip, true)) continue;
        if (is_dir("$from/$name")) copy_tree("$from/$name", "$to/$name", $path, $skip);
        else copy("$from/$name", "$to/$name");
    }
}

copy_tree($source, $output, '', $skip);

ob_start();
require $source . '/front-page.php';
$html = ob_get_clean();
if (!str_contains($html, 'name="robots"')) {
    // Prototype for review: keep it out of search results so it isn't mistaken for the official site.
    $html = str_replace('<head>', "<head>\n    <meta name=\"robots\" content=\"noindex, nofollow\">", $html);
}
file_put_contents("$output/index.html", $html);
file_put_contents("$output/robots.txt", "User-agent: *\nDisallow: /\n");
file_put_contents("$output/.nojekyll", '');
echo "Built static site in $output\n";
