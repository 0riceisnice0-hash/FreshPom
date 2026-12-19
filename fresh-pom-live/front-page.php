<?php
$base = function_exists('get_template_directory_uri') ? get_template_directory_uri() . '/' : '/';
$asset = static fn ($name) => htmlspecialchars($base . $name, ENT_QUOTES, 'UTF-8');
$delivery = 'https://www.ubereats.com/gb/store/fresh-pom/H71E91IOR2mo69rdAOF5pw';
// Sizes and prices: Fresh Pom public catalogue, https://www.freshpom.co.uk/api/products
$sizes = [
    '250' => ['250 ml', '£5.99', 'Perfect for a quick boost', .74],
    '500' => ['500 ml', '£7.99', 'Great for sharing', .87],
    '1000' => ['1 litre', '£11.99', 'Ideal for the whole family', 1],
];
// Stores, hours and phone: https://www.freshpom.co.uk/api/locations
$stores = [
    ['Kilburn', '277 Kilburn High Road', 'London NW6 7JG', 'https://maps.app.goo.gl/3yn2yzsSnzdHntWA6', '020 4559 9022'],
    ['Birmingham', '299 Soho Road', 'Birmingham B21 9SA', 'https://maps.app.goo.gl/BYDqygaSfP6gcDdQA', ''],
    ['Southall', '11 South Road', 'Southall UB1 1SU', 'https://maps.app.goo.gl/v5tyBEyDQRjKV8SP6', ''],
];
$bottleGlyph = static fn () => '<svg viewBox="0 0 40 100" aria-hidden="true" focusable="false"><rect class="glyph-cap" x="13" y="2" width="14" height="10" rx="2"/><path class="glyph-body" d="M15 13v6c0 6-9 10-9 21v52c0 4 3 6 7 6h14c4 0 7-2 7-6V40c0-11-9-15-9-21v-6z"/><circle class="glyph-label" cx="20" cy="62" r="7"/></svg>';
$wordmark = static function (array $words, string $class = '') {
    $out = '<span class="wordmark-type ' . $class . '" aria-hidden="true">';
    $i = 0;
    foreach ($words as $word) {
        $out .= '<span class="wordmark-row">';
        foreach (str_split($word) as $letter) {
            $out .= '<span class="wm-slot" data-letter="' . $i++ . '"><span class="wm-arrive"><span class="wm-glyph">' . $letter . '</span></span></span>';
        }
        $out .= '</span>';
    }
    return $out . '</span>';
};
?>
<!doctype html>
<html lang="en-GB">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <meta name="description" content="Fresh Pom is 100% cold-pressed pomegranate juice in 250 ml, 500 ml and 1 litre bottles. Order on Uber Eats or visit us in Kilburn, Birmingham or Southall.">
    <meta name="theme-color" content="#a90a39">
    <title>Fresh Pom · Cold-pressed pomegranate juice</title>
    <script>document.documentElement.classList.add('js');</script>
    <style>
        @font-face{font-family:Bricolage;src:url('<?= $asset('assets/bricolage.woff2') ?>') format('woff2');font-weight:200 800;font-display:swap}
        #startup-loader[hidden]{display:none!important}
        #startup-loader:not([hidden]){
            position:fixed;inset:0;z-index:9999;box-sizing:border-box;display:grid;place-content:center;justify-items:center;
            gap:22px;padding:24px;background:#fff;color:#6d0726;text-align:center;
            font:750 clamp(16px,1.6vw,24px)/1.3 Bricolage,Arial,sans-serif;
        }
        #startup-loader img{display:block;width:clamp(100px,9vw,144px);height:auto}
        #startup-loader p{margin:0}
        #startup-loader .startup-track{display:block;width:min(240px,70vw);height:5px;border-radius:5px;overflow:hidden;background:#f4e0e6}
        #startup-loader .startup-fill{display:block;width:100%;height:100%;border-radius:inherit;background:#a90a39;transform-origin:left;animation:startup-progress 2s linear both}
        @keyframes startup-progress{from{transform:scaleX(0)}to{transform:scaleX(1)}}
    </style>
    <link rel="icon" href="<?= $asset('assets/favicon.png') ?>" type="image/png" sizes="64x64">
    <link rel="apple-touch-icon" href="<?= $asset('assets/apple-touch-icon.png') ?>">
    <link rel="preload" href="<?= $asset('assets/bricolage.woff2') ?>" as="font" type="font/woff2" crossorigin>
    <link rel="preload" href="<?= $asset('assets/hero/standby.webp') ?>" as="image">
    <link rel="preload" href="<?= $asset('assets/hero/bottle.glb') ?>" as="fetch" crossorigin="anonymous" fetchpriority="low">
    <link rel="stylesheet" href="<?= $asset('vendor/lenis/lenis.css') ?>">
    <link rel="stylesheet" href="<?= $asset('style.css') ?>">
    <link rel="stylesheet" href="<?= $asset('orchard.css') ?>">
    <?php if (function_exists('wp_head')) wp_head(); ?>
</head>
<body>
<div id="startup-loader" data-startup-loader role="status" aria-atomic="true" hidden>
    <img src="<?= $asset('assets/label-world.webp') ?>" width="525" height="580" alt="">
    <p>loading screen cos its laggy without, will optimise</p>
    <span class="startup-track" aria-hidden="true"><span class="startup-fill" data-startup-progress></span></span>
</div>
<script>
    (() => {
        const loader = document.getElementById('startup-loader');
        const page = document.documentElement;
        const finish = () => {
            if (loader.hidden) return;
            loader.hidden = true;
            page.classList.remove('startup-pending');
            dispatchEvent(new Event('freshpom:startup-ready'));
        };
        loader.hidden = false;
        page.classList.add('startup-pending');
        setTimeout(finish, 2000);
        addEventListener('pagehide', finish, { once: true });
    })();
</script>
<?php if (function_exists('wp_body_open')) wp_body_open(); ?>
<a class="skip" href="#main">Skip to content</a>

<header class="header" data-header>
    <a class="brand" href="#top" aria-label="Fresh Pom, back to the top"><img src="<?= $asset('assets/label-world.webp') ?>" width="525" height="580" alt=""></a>
    <nav class="nav" aria-label="Main">
        <div class="nav-shop" data-shop>
            <a class="nav-link" href="#shop">Shop</a>
            <button class="nav-toggle" type="button" aria-expanded="false" aria-controls="shop-panel" data-shop-toggle>
                <span class="visually-hidden">Show bottle sizes</span>
                <svg viewBox="0 0 12 8" aria-hidden="true" focusable="false"><path d="M1 1.5l5 5 5-5"/></svg>
            </button>
            <div class="shop-panel" id="shop-panel" data-shop-panel hidden>
                <div class="shop-panel-inner">
                    <div class="shop-panel-intro">
                        <p class="shop-panel-title">One juice, three sizes</p>
                        <p>100% cold-pressed pomegranate. Catalogue prices; delivery apps may differ.</p>
                        <a class="shop-panel-link" href="<?= $delivery ?>">Order on Uber Eats <span aria-hidden="true">↗</span></a>
                    </div>
                    <ul class="shop-panel-sizes">
                        <?php foreach ($sizes as $volume => [$name, $price, $note, $scale]): ?>
                        <li><a href="#shop" data-choose="<?= $volume ?>" style="--bottle-scale:<?= $scale ?>">
                            <span class="shop-bottle"><img src="<?= $asset('assets/bottle.webp') ?>" width="404" height="1200" alt=""></span>
                            <span class="shop-size"><?= $name ?></span>
                            <span class="shop-price"><?= $price ?></span>
                        </a></li>
                        <?php endforeach; ?>
                    </ul>
                </div>
            </div>
        </div>
        <a class="nav-link" href="#story">Our story</a>
        <a class="nav-link" href="#find">Find us</a>
    </nav>
    <a class="nav-order mark-link" href="#delivery">Order <span aria-hidden="true">↓</span></a>
</header>

<main id="main">
    <div class="hero-run" data-hero-run>
        <section class="hero" id="top" aria-labelledby="hero-title" data-hero>
            <div class="hero-ground" aria-hidden="true" data-hero-ground><span class="hero-light"></span></div>
            <span class="hero-ring" aria-hidden="true" data-hero-ring></span>
            <div class="hero-inner">
                <div class="hero-copy">
                    <h1 class="wordmark" id="hero-title" data-wordmark>
                        <span class="visually-hidden">Fresh Pom</span>
                        <?= $wordmark(['FRESH', 'POM']) ?>
                    </h1>
                    <div class="hero-intro" data-exit="0">
                        <h2>Fresh pomegranate juice</h2>
                        <p>Deep ruby, tart and sweet. Every bottle is 100% cold-pressed pomegranate with no additives, preservatives or concentrates.</p>
                    </div>
                    <fieldset class="picker" data-picker data-exit="1">
                        <legend class="visually-hidden">Choose a bottle size</legend>
                        <div class="picker-options">
                            <?php foreach ($sizes as $volume => [$name, $price, $note, $scale]): ?>
                            <label class="picker-option" style="--glyph-scale:<?= $scale ?>">
                                <input type="radio" name="hero-size" value="<?= $volume ?>" data-size-radio<?= $volume === '500' ? ' checked' : '' ?>>
                                <span class="picker-glyph"><?= $bottleGlyph() ?></span>
                                <span class="picker-name"><?= $name ?></span>
                            </label>
                            <?php endforeach; ?>
                        </div>
                        <p class="picker-readout" aria-live="polite">
                            <span class="picker-price" data-size-price>£7.99</span>
                            <span class="picker-note" data-size-note>Great for sharing</span>
                            <span class="picker-small">Catalogue price. Delivery apps may differ.</span>
                        </p>
                    </fieldset>
                    <div class="hero-actions" data-exit="2">
                        <a class="mark-link" href="<?= $delivery ?>">Order on Uber Eats <span aria-hidden="true">↗</span></a>
                        <a class="line-link" href="#find">Find a shop <span aria-hidden="true">↓</span></a>
                    </div>
                </div>
                <div class="hero-scene" data-hero-scene>
                    <span class="hero-fruit fruit-far" data-fruit="far"><img src="<?= $asset('assets/fruit-whole.webp') ?>" width="575" height="587" alt=""></span>
                    <span class="hero-fruit fruit-back" data-fruit="back"><img src="<?= $asset('assets/fruit-whole.webp') ?>" width="575" height="587" alt=""></span>
                    <div class="hero-bottle" data-hero-bottle>
                        <span class="bottle-shadow" aria-hidden="true"></span>
                        <div class="product-stage" data-live-product data-product-size="500" data-model="<?= $asset('assets/hero/bottle.glb') ?>">
                            <img class="poster" data-product-poster src="<?= $asset('assets/hero/standby.webp') ?>" alt="A 500 ml bottle of Fresh Pom pomegranate juice" width="275" height="863" fetchpriority="high">
                            <canvas aria-hidden="true"></canvas>
                            <div class="inspect">
                                <span aria-hidden="true">Drag to turn the bottle</span>
                                <button type="button" data-product-reset>Reset view</button>
                                <span class="visually-hidden" data-product-status aria-live="polite"></span>
                            </div>
                        </div>
                    </div>
                    <span class="hero-fruit fruit-front" data-fruit="front"><img src="<?= $asset('assets/fruit-open.webp') ?>" width="571" height="352" alt=""></span>
                    <span class="hero-fruit fruit-near" data-fruit="near"><img src="<?= $asset('assets/fruit-open.webp') ?>" width="571" height="352" alt=""></span>
                </div>
            </div>
            <p class="scroll-cue" data-exit="4"><span>Scroll to the orchard</span> <a href="#inside">Product details</a></p>
        </section>
    </div>

    <?php require __DIR__ . '/parts/orchard.php'; ?>

    <section class="facts" id="inside" aria-labelledby="facts-title" data-scene>
        <h2 id="facts-title" class="facts-title lines"><span class="line"><span>Nothing but</span></span> <span class="line"><span>pomegranate</span></span></h2>
        <p class="facts-lede" data-rise>One fruit, pressed and bottled. Made fresh every day.</p>
        <div class="facts-stage">
            <img class="facts-sun" src="<?= $asset('assets/art-sun.webp') ?>" width="370" height="306" alt="" loading="lazy" data-float=".03" data-turn="40">
            <figure class="facts-photo" data-mask>
                <img src="<?= $asset('assets/bottle-photo.webp') ?>" width="1152" height="1536" alt="A 500 ml bottle of Fresh Pom between two opened pomegranates" loading="lazy" data-depth=".12">
            </figure>
            <img class="facts-fruit facts-fruit-a" src="<?= $asset('assets/fruit-whole.webp') ?>" width="575" height="587" alt="" loading="lazy" data-float="-.1" data-turn="10">
            <img class="facts-fruit facts-fruit-b" src="<?= $asset('assets/fruit-open.webp') ?>" width="571" height="352" alt="" loading="lazy" data-float=".08" data-turn="-6">
            <img class="facts-butterfly" src="<?= $asset('assets/art-butterfly.webp') ?>" width="110" height="125" alt="" loading="lazy" data-float="-.08" data-drift="-50" data-turn="-14">
            <ul class="facts-notes">
                <li class="note note-a" data-rise>
                    <h3>100% cold-pressed</h3>
                    <p>Every bottle is cold-pressed pomegranate juice and nothing else.</p>
                </li>
                <li class="note note-b" data-rise>
                    <h3>Nothing added</h3>
                    <p>No additives, no preservatives and no concentrates.</p>
                </li>
                <li class="note note-c" data-rise>
                    <h3>Mediterranean fruit</h3>
                    <p>Deep crimson pomegranates from sunny Mediterranean groves, hand-picked when they are ripe.</p>
                </li>
                <li class="note note-d" data-rise>
                    <h3>Tart and sweet</h3>
                    <p>Deep ruby red, bracingly tart and sweet at the same time.</p>
                </li>
            </ul>
        </div>
    </section>

    <section class="catalogue" id="shop" aria-labelledby="shop-title" data-scene>
        <div class="catalogue-body">
            <div class="catalogue-stage" data-rise>
                <span class="catalogue-sun" aria-hidden="true" data-float="-.1"></span>
                <div class="product-stage product-stage-shop" data-live-product data-product-size="500" data-model="<?= $asset('assets/hero/bottle.glb') ?>">
                    <img class="poster" data-product-poster src="<?= $asset('assets/bottle.webp') ?>" alt="A Fresh Pom bottle of pomegranate juice" width="404" height="1200">
                    <canvas aria-hidden="true"></canvas>
                    <div class="inspect">
                        <span aria-hidden="true">Drag to turn the bottle</span>
                        <button type="button" data-product-reset>Reset view</button>
                        <span class="visually-hidden" data-product-status aria-live="polite"></span>
                    </div>
                </div>
            </div>
            <div class="catalogue-list">
                <h2 id="shop-title" class="lines"><span class="line"><span>Choose your bottle</span></span></h2>
                <p class="catalogue-intro" data-rise>The same juice in three sizes. Turn the bottle to look around it, then order for delivery or pick one up from a shop.</p>
                <fieldset class="sizes" data-picker>
                    <legend class="visually-hidden">Choose a bottle size</legend>
                    <span class="sizes-marker" aria-hidden="true" data-size-marker></span>
                    <?php foreach ($sizes as $volume => [$name, $price, $note, $scale]): ?>
                    <label class="size-row" data-rise style="--glyph-scale:<?= $scale ?>">
                        <input type="radio" name="shop-size" value="<?= $volume ?>" data-size-radio<?= $volume === '500' ? ' checked' : '' ?>>
                        <span class="size-glyph"><?= $bottleGlyph() ?></span>
                        <span class="size-name"><?= $name ?></span>
                        <span class="size-note"><?= $note ?></span>
                        <span class="size-price"><?= $price ?></span>
                    </label>
                    <?php endforeach; ?>
                </fieldset>
                <div class="catalogue-order" data-rise>
                    <a class="mark-link mark-link-ruby" href="<?= $delivery ?>">Order <span data-size-name>500 ml</span> on Uber Eats <span aria-hidden="true">↗</span></a>
                    <p>Or buy a bottle in <a href="#find">Kilburn, Birmingham or Southall</a>. Prices are from the Fresh Pom catalogue and may differ on delivery apps.</p>
                </div>
            </div>
        </div>
    </section>

    <section class="story" id="story" aria-labelledby="story-title" data-scene>
        <div class="story-copy">
            <h2 id="story-title" class="lines"><span class="line"><span>It started at a market</span></span> <span class="line"><span>outside Beirut</span></span></h2>
            <p data-rise>On a warm afternoon in a small market on the edge of Beirut, a vendor handed us a glass of freshly pressed pomegranate juice. It was deep ruby, bracingly tart and sweet, and we had never tasted anything like it.</p>
            <p data-rise>We knew right then that we had to bring it to the world. Fresh Pom keeps it simple: fresh fruit, cold-pressed, with nothing else in the bottle.</p>
            <a class="line-link" href="https://www.freshpom.co.uk/about" data-rise>Read our story <span aria-hidden="true">↗</span></a>
        </div>
        <div class="story-media">
            <!-- Image: Fresh Pom's public site, https://www.freshpom.co.uk/assets/hero-OCzTaSw7.jpg (used on /about) -->
            <figure class="story-photo" data-mask>
                <img src="<?= $asset('assets/grove.webp') ?>" width="1024" height="1024" alt="Ripe pomegranates in a basket beside a glass of juice in a sunlit grove" loading="lazy" data-depth=".14">
            </figure>
            <img class="story-fruit" src="<?= $asset('assets/fruit-open.webp') ?>" width="571" height="352" alt="" loading="lazy" data-float="-.28" data-turn="-12">
            <img class="story-butterfly" src="<?= $asset('assets/art-butterfly.webp') ?>" width="110" height="125" alt="" loading="lazy" data-float="-.6" data-drift="-40">
        </div>
    </section>

    <section class="delivery" id="delivery" aria-labelledby="delivery-title" data-scene>
        <img class="delivery-bird" src="<?= $asset('assets/art-bird.webp') ?>" width="236" height="212" alt="" loading="lazy" data-drift="-260" data-float="-.3">
        <div class="delivery-media">
            <!-- Image: Fresh Pom catalogue photo of the 1 litre bottle, https://www.freshpom.co.uk/api/products (Large Pomegranate Juice imageUrl) -->
            <figure class="delivery-photo" data-mask>
                <img src="<?= $asset('assets/litre-shelf.webp') ?>" width="2048" height="1152" alt="A 1 litre bottle of Fresh Pom in front of baskets of pomegranates" loading="lazy" data-depth=".1">
            </figure>
        </div>
        <div class="delivery-copy">
            <h2 id="delivery-title" class="lines"><span class="line"><span>Liquid ruby,</span></span> <span class="line"><span>delivered daily</span></span></h2>
            <p data-rise>Fresh Pom is on Uber Eats. Enter your postcode there to check whether we deliver to you.</p>
            <a class="mark-link mark-link-sun" href="<?= $delivery ?>" data-rise>Check delivery on Uber Eats <span aria-hidden="true">↗</span></a>
        </div>
    </section>

    <section class="find" id="find" aria-labelledby="find-title" data-scene>
        <div class="find-head">
            <h2 id="find-title" class="lines"><span class="line"><span>Find Fresh Pom</span></span></h2>
            <p data-rise>Three shops in London and Birmingham, open seven days a week.</p>
        </div>
        <ul class="stores">
            <?php foreach ($stores as $index => [$name, $street, $town, $map, $phone]): ?>
            <li class="store" data-rise style="--pin-turn:<?= [-14, 9, -4][$index] ?>deg">
                <img class="store-pin" src="<?= $asset('assets/fruit-whole.webp') ?>" width="575" height="587" alt="" loading="lazy">
                <h3><?= $name ?></h3>
                <p class="store-address"><?= $street ?><br><?= $town ?></p>
                <p class="store-hours">Monday to Sunday, 8am to 2am</p>
                <a class="line-link" href="<?= $map ?>">Directions<span class="visually-hidden"> to Fresh Pom <?= $name ?></span> <span aria-hidden="true">↗</span></a>
                <?php if ($phone): ?><p class="store-phone"><a href="tel:+44<?= str_replace(' ', '', substr($phone, 1)) ?>"><?= $phone ?></a></p><?php endif; ?>
            </li>
            <?php endforeach; ?>
        </ul>
        <img class="find-grass find-grass-left" src="<?= $asset('assets/art-grass.webp') ?>" width="593" height="402" alt="" loading="lazy" data-float=".12">
        <img class="find-grass find-grass-right" src="<?= $asset('assets/art-grass-right.webp') ?>" width="461" height="423" alt="" loading="lazy" data-float=".18">
    </section>

    <section class="franchise" aria-labelledby="franchise-title" data-scene>
        <img class="franchise-fruit" src="<?= $asset('assets/fruit-whole.webp') ?>" width="575" height="587" alt="" loading="lazy" data-float="-.22" data-turn="14">
        <img class="franchise-bird" src="<?= $asset('assets/art-bird.webp') ?>" width="236" height="212" alt="" loading="lazy" data-float="-.5" data-drift="120">
        <div class="franchise-copy">
            <h2 id="franchise-title" class="lines"><span class="line"><span>Open a Fresh Pom</span></span></h2>
            <p data-rise>Fresh Pom is accepting franchise enquiries. Tell us about yourself and your market, and our franchise team will be in touch within three business days.</p>
            <a class="mark-link mark-link-ruby" href="https://www.freshpom.co.uk/franchise" data-rise>Make a franchise enquiry <span aria-hidden="true">↗</span></a>
        </div>
    </section>
</main>

<footer class="footer">
    <div class="footer-top">
        <img class="footer-logo" src="<?= $asset('assets/label-world.webp') ?>" width="525" height="580" alt="Fresh Pom" loading="lazy">
        <nav class="footer-nav" aria-label="Footer">
            <div>
                <p class="footer-title">Shop</p>
                <a href="#shop">Bottle sizes</a>
                <a href="<?= $delivery ?>">Uber Eats</a>
                <a href="#find">Our shops</a>
            </div>
            <div>
                <p class="footer-title">Fresh Pom</p>
                <a href="#story">Our story</a>
                <a href="https://www.freshpom.co.uk/franchise">Franchise</a>
                <a href="https://www.freshpom.co.uk/contact">Contact</a>
            </div>
            <div>
                <p class="footer-title">Follow</p>
                <a href="https://www.instagram.com/fresh.pom/">Instagram</a>
                <a href="https://www.tiktok.com/@fresh.pom">TikTok</a>
            </div>
        </nav>
    </div>
    <p class="footer-word" data-wordmark><?= $wordmark(['FRESH', 'POM'], 'wordmark-footer') ?><span class="visually-hidden">Fresh Pom</span></p>
    <p class="footer-small">Prices are from the Fresh Pom catalogue and may differ on delivery apps. © Fresh Pom 2026</p>
</footer>
<script>
    (() => {
        if (!document.documentElement.classList.contains('startup-pending')) return;
        const background = [...document.querySelectorAll('body > :is(.skip, header, main, footer):not([inert])')];
        for (const element of background) element.inert = true;
        addEventListener('freshpom:startup-ready', () => {
            for (const element of background) element.inert = false;
        }, { once: true });
    })();
</script>
<script type="module" src="<?= $asset('storefront.js') ?>"></script>
<script type="module" src="<?= $asset('orchard.js') ?>"></script>
<script type="module" src="<?= $asset('live-product.js') ?>"></script>
<?php if (function_exists('wp_footer')) wp_footer(); ?>
</body>
</html>
