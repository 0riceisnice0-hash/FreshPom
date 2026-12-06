# Fresh Pom storefront prototype

Interactive homepage prototype for Fresh Pom. Desktop first.

- `fresh-pom-live/` is the source. It is a WordPress-compatible theme (`front-page.php`, `style.css`) and also runs on PHP's built-in server.
- Local preview: `php -S 127.0.0.1:8771 -t fresh-pom-live fresh-pom-live/preview.php`
- Static build: `php tools/build-static.php dist`. GitHub Actions runs this on every push to `main` and publishes `dist/` to GitHub Pages.

This is a design prototype, not the official Fresh Pom website: https://www.freshpom.co.uk/
