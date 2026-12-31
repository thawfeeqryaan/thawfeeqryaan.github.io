# Taufiq Rayan T

[Open the portfolio](https://thawfeeqryaan.github.io/) · [Download my résumé](Taufiq-Rayan-T-Resume.pdf)

I’m a cybersecurity student in Chennai, exploring AI and cloud security. This is where I share my home lab notes, technical projects, certificates and experiments.

I built **AWS Lab Access Monitor**, a working Python prototype that analyzes simulated AWS CloudTrail sign-ins. Its local dashboard shows a review alert when the same known user has three failed sign-ins within five minutes. All nine automated tests pass.

## Local preview

Open `index.html` directly or start a local server from the repository folder.

```sh
python3 -m http.server 8000 --bind 127.0.0.1
```

Then open [localhost:8000](http://localhost:8000/). The site has no build step, package install, remote embed or API key. GitHub Pages serves the root of `main`.

## Updating the site

| Path | Contents |
| --- | --- |
| [index.html](index.html) | Text, links, accessible project panels, training history and social preview metadata |
| [styles.css](styles.css) | Typography, layout, focus and touch styles, small interactions and reduced motion |
| [script.js](script.js) | Menu, keyboard navigation, copy action, scroll choreography, mesh and starfield |
| [assets](assets/) | Original liquid chrome loop and poster, illustrative paintings, tool strip, SVG background and sharing image |
| [mark.svg](mark.svg) | Site icon |
| [Taufiq-Rayan-T-Resume.pdf](Taufiq-Rayan-T-Resume.pdf) | Public résumé used by the navigation and download link |

Keep each project button’s `aria-controls` value identical to the corresponding panel’s `id`. The order of panels matches the order of buttons. Keep private certificate IDs and non-public documents out of the repository.

## Motion and access

The opening clip is muted. It pauses off screen. The wireframe and stars draw only while visible. Choose **Pause motion** in the opening section to switch to the static reading layout for the session. The system reduced-motion preference also selects this layout and prevents the video from loading.

Use Tab to reach the project index, arrow keys to change projects, and Home or End to jump to the first or last one. Escape closes the mobile navigation. All projects remain in the document if JavaScript is disabled.

## Site credit

Design and development by **Taufiq Rayan T**.

## Third-party resources

- [Inter](fonts/Inter-OFL.txt) is distributed under the SIL Open Font License 1.1.
- [GSAP and ScrollTrigger](vendor/) include the original license headers. See the [GSAP standard license](https://gsap.com/standard-license/).
- The toolkit uses [Simple Icons](https://simpleicons.org/) v13.21.0. Product names and marks belong to their owners.
- The previous version’s [Work Sans](fonts/work-sans-OFL.txt) and [Anton](fonts/anton-OFL.txt) licenses are retained with their respective fonts.
