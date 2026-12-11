# Lighthouse on the five signature screens

Lighthouse 12, mobile settings (simulated slow phone and network), run on 11 December 2026 against a production build on this machine, signed in as the demo point person.

| Screen | Performance | Accessibility | Best practices | SEO | First paint | Largest paint | Blocking time | Layout shift | Full report |
| --- | ---: | ---: | ---: | ---: | --- | --- | --- | --- | --- |
| Login | 93 | 100 | 100 | 63 | 0.9 s | 3.1 s | 130 ms | 0 | [report](login.report.html) |
| War room home | 75 | 100 | 100 | 63 | 1.1 s | 3.8 s | 530 ms | 0 | [report](war-room.report.html) |
| Brief editor | 87 | 100 | 100 | 63 | 0.9 s | 3.5 s | 210 ms | 0.001 | [report](brief-editor.report.html) |
| Approvals | 92 | 100 | 100 | 63 | 0.8 s | 3.0 s | 180 ms | 0.001 | [report](approvals.report.html) |
| WhatsApp preview | 89 | 100 | 100 | 63 | 0.9 s | 3.5 s | 160 ms | 0.001 | [report](whatsapp-preview.report.html) |

## What we fixed

* Every signed in page asked for `/favicon.ico` and got a 404, which showed as a console error. The app now has an icon in the brand mark's style (`src/app/icon.svg`), and best practices reads 100 on all five screens.
* `/robots.txt` sent crawlers to the login page. It is now a real file that asks every crawler to stay out.

## What we left, and why

* **SEO reads 63.** That is on purpose. Lighthouse marks a site down when `robots.txt` blocks crawlers, and a campaign war room must not show up in search results.
* **Largest paint is about 3 to 4 seconds.** Almost all of it is the time the browser spends starting the page's JavaScript under Lighthouse's simulated slow phone, not waiting on the network. We tried letting the page header skip the entrance fade; it made no difference, so the motion stays as it was. These numbers come from a shared sandbox and are only a rough guide. The live site on Render will read differently.
* Accessibility is 100 on every screen, which matches the axe checks in the end to end tests.

The session cookie used for the run has been taken out of the saved reports.
