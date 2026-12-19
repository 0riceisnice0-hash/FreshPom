<?php
/*
 * Orchard scroll sequence. Owned by the orchard work stream. Uses $asset from front-page.php.
 * Each beat has cues for the live opening and the approved AVIF fallback. Anchors use normalized coordinates.
 */
$orchard_beats = [
    [
        'frames' => '560,606,810,852', 'anchor' => '.065,.5', 'align' => 'left center', 'still' => 700,
        'seconds' => '5.45,5.65,7.06,7.20', 'live-anchor' => '.94,.69', 'live-align' => 'right center',
        'title' => 'Made fresh every day',
        'text' => 'Deep ruby red, tart and sweet.',
    ],
    [
        'frames' => '890,930,1030,1056', 'anchor' => '.935,.5', 'align' => 'right center', 'still' => 1000,
        'seconds' => '7.49,7.72,8.60,8.78', 'live-anchor' => '.06,.56', 'live-align' => 'left center',
        'title' => '250&nbsp;ml,<br>500&nbsp;ml or<br>1&nbsp;litre',
        'text' => 'From £5.99 in our shops and on Uber Eats.',
    ],
];
$orchard_frame = static fn ($frame) => $asset(sprintf('assets/orchard/f%04d.avif', $frame));
?>
    <section class="orchard" id="juice" aria-labelledby="orchard-title" data-orchard
        data-frames="1092" data-frame-path="<?= $asset('assets/orchard/') ?>">
        <h2 class="visually-hidden" id="orchard-title">From the orchard to the bottle</h2>
        <div class="orchard-stage">
            <div class="orchard-film" aria-hidden="true">
                <img class="orchard-standby opening-standby" src="<?= $asset('assets/opening-poster.webp') ?>" width="1920" height="1080" alt="">
                <img class="orchard-standby film-standby" src="<?= $orchard_frame(0) ?>" width="1920" height="1080" alt="" loading="lazy">
                <canvas class="orchard-film-frames"></canvas>
                <canvas class="orchard-opening"></canvas>
            </div>
            <div class="orchard-beats">
                <?php foreach ($orchard_beats as $beat): ?>
                <article class="beat <?= $beat['class'] ?? '' ?>" data-frames="<?= $beat['frames'] ?>"
                    data-anchor="<?= $beat['anchor'] ?>" data-align="<?= $beat['align'] ?>"
                    data-seconds="<?= $beat['seconds'] ?>" data-live-anchor="<?= $beat['live-anchor'] ?>" data-live-align="<?= $beat['live-align'] ?>"
                    style="--ax:<?= explode(',', $beat['anchor'])[0] ?>;--ay:<?= explode(',', $beat['anchor'])[1] ?>">
                    <img class="beat-still" src="<?= $orchard_frame($beat['still']) ?>" width="1920" height="1080" alt="" loading="lazy" decoding="async">
                    <div class="beat-copy">
                        <h3 class="beat-title"><?= $beat['title'] ?></h3>
                        <p class="beat-text"><?= $beat['text'] ?></p>
                    </div>
                </article>
                <?php endforeach; ?>
            </div>
        </div>
    </section>
