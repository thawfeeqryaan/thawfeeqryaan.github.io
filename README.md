# Taufiq Rayan T

[Visit my portfolio](https://thawfeeqryaan.github.io/)

I’m a cybersecurity student and AWS Certified Cloud Practitioner. This portfolio brings together my Jio Set-Top Box Home Lab, skills and certificates.

## Run locally

Download the repository as a ZIP, extract it and open `index.html` in a browser. All site assets, including the fonts, are local. There are no dependencies to install.

For an optional local server, open Terminal in the extracted folder and run the following command.

```sh
python3 -m http.server 8000 --bind 127.0.0.1
```

Open [the local preview](http://127.0.0.1:8000/). Press Control+C to stop the server.

## Source

| File | Purpose |
| --- | --- |
| [index.html](index.html) | Profile, skills, project, credentials and contact links |
| [Taufiq-Rayan-T-Resume.pdf](Taufiq-Rayan-T-Resume.pdf) | Single-page resume shown in the main menu and available to download under About me |
| [styles.css](styles.css) | Layout, colors, fonts, animations and mobile breakpoints |
| [script.js](script.js) | Letter animation, skills switch, mobile menu and scroll effects |
| [mark.svg](mark.svg) | Site icon and header mark |
| [home-lab.svg](home-lab.svg) | Original illustration for the featured project |
| [fonts](fonts/) | Anton and Work Sans with their SIL Open Font Licenses |

The skill switch reads the list in `index.html`. It also works with the keyboard. Press Escape to return to the introduction. The site honors reduced motion settings.

GitHub Pages serves the root of the `main` branch. To update the resume, replace the PDF in that folder and keep its filename exactly the same. Both links will use the new version.

## Credits

The visual direction and switch interaction take inspiration from [Jishnu’s dynamic portfolio](https://github.com/Jishnu09-siuu/Dynamic-Portfolio-Website-) and the GSAP × Webflow showcase it references. The site uses HTML, CSS, SVG and vanilla JavaScript.

[Anton](fonts/anton-OFL.txt) and [Work Sans](fonts/work-sans-OFL.txt) are distributed under the SIL Open Font License 1.1.
