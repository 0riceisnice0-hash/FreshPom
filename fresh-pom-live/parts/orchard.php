<?php
/*
 * Orchard scroll sequence. Owned by the orchard work stream. Uses $asset from front-page.php.
 * The approved 1,092-frame film is drawn to a canvas from assets/orchard/f0000.avif to f1091.avif.
 * Each beat names the film frames it enters and leaves on (in-start, in-end, out-start, out-end)
 * and an anchor in film coordinates (0 to 1) that keeps it clear of the fruit, stream and bottle.
 */
$orchard_beats = [
    [
        'frames' => '120,140,178,196', 'anchor' => '.5,.17', 'align' => 'center top', 'still' => 120, 'class' => 'beat-broad',
        'title' => 'Grown in<br>Mediterranean orchards',
        'text' => 'Deep crimson pomegranates from sunny Mediterranean groves, hand-picked when ripe.',
    ],
    [
        'frames' => '186,226,330,358', 'anchor' => '.5,.955', 'align' => 'center bottom', 'still' => 286, 'class' => 'beat-wide',
        'title' => '100% pomegranate juice',
        'text' => 'No additives, preservatives or concentrates.',
    ],
    [
        'frames' => '396,430,500,526', 'anchor' => '.935,.9', 'align' => 'right bottom', 'still' => 470,
        'title' => 'Cold-pressed',
        'text' => 'Fresh fruit, cold-pressed.',
    ],
    [
        'frames' => '560,606,810,852', 'anchor' => '.065,.5', 'align' => 'left center', 'still' => 700,
        'title' => 'Made fresh every day',
        'text' => 'Deep ruby red, tart and sweet.',
    ],
    [
        'frames' => '890,930,1030,1056', 'anchor' => '.935,.5', 'align' => 'right center', 'still' => 1000,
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
                <canvas></canvas>
            </div>
            <div class="orchard-beats">
                <?php foreach ($orchard_beats as $beat): ?>
                <article class="beat <?= $beat['class'] ?? '' ?>" data-frames="<?= $beat['frames'] ?>"
                    data-anchor="<?= $beat['anchor'] ?>" data-align="<?= $beat['align'] ?>"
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
