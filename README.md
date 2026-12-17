# Sai Likith — Interactive portfolio

Open portfolio.html in a modern browser or run npm start and visit http://localhost:5173/. Keep resume.html, page-controls.js and assets beside the direct-open file. The local server needs Node.js 18 or newer. The source site is index.html.

## Editing and rebuilding

Run npm ci, npm run build and npm run check, in that order. The production site is in dist/. The build also generates portfolio.html with embedded fonts, the cutout portrait and the main JavaScript modules. Run the game over HTTP using npm start or the hosted site. The optional Vanta NET background loads from jsDelivr when the particle chapter comes into view. To package it locally, run npm run vanta with registry access.

- Edit biography, links and page structure in index.html, and the printable résumé in resume.html.
- Edit project details in portfolio-data.js and the chapter text, skill links, architecture and pipelines in experience-model.js.
- The animation controls in app.js use Lenis with the GSAP ticker and ScrollTrigger. A shared Three.js renderer in scene.js draws the project illustrations, glass panels, timeline and finale. hardware.js draws the circuit boards and interactive keyboard. name.js forms the dotted name in the intro and header. particles.js generates the résumé highlights and contact particle shapes.
- The projects are illustrative models. The case studies describe the work and provide a contact link.
- Use the motion toggle or reduced motion preference to choose static scenes. Chapter buttons also work without WebGL and on short screens.

## Music and motion

The original Web Audio score starts on the first click or keypress. Use the waveform button in the header or beside the page to toggle it. The game switches to its own score. Portfolio music, game music and driving effects have independent switches stored on the device. The keyboard clicks follow the portfolio music setting. Music pauses while the tab is hidden. Edit the arrangement and synthesised effects in sound.js.

The name intro takes about 3.5 seconds. Skip switches immediately to the dotted title. Reduced motion bypasses the intro. The scroll-based highlights use 410 viewport height units and their buttons animate over 1.65 seconds.

## Folio Circuit

Use M for the map, G for the garage, V for the camera and F for flight. W and S adjust height. Hold Shift with W or S to fly forward or backward. On the ground, Shift boosts, J sounds the horn, B brakes and Space jumps. Enter uses the nearest prompt. Escape closes an active display or leaves a race. Select Exit to leave the game.

The nine rides share the supplied vehicle chassis, suspension, wheels and materials. The garage shows a rotating preview. The source for body kits and flight is in vehicles.js and arcade.js. The adapter under adaptation/ connects the engine to drive.js. The generated game in assets/folio is ready to deploy. To rebuild it after editing the adapter or vehicle files, extract the original supplied source to inputs/engine, install its locked dependencies there and run python3 adaptation/build.py from the project root before the normal build.

Open the leaderboard with L. Country points sort highest first, and completed race times sort fastest first. Records are stored locally. Choosing a country starts a pending race. New records sync automatically with retries, sending only the selected country code and points or milliseconds to the private Blob store via api/scores.js. These are client-reported, informal records. The static preview operates locally without a production store.

## Credits

Folio Circuit adapts Bruno Simon’s Folio 2025 from the supplied archive under the MIT license in assets/folio/LICENSE.txt. See assets/folio/sounds/musics/license.md for the music license.

The portrait and reference typography were supplied with the project. Three.js, Lenis, React, React DOM and Scheduler notices are in assets/vendor. GSAP and ScrollTrigger use the GSAP Standard License at https://gsap.com/standard-license/. Vanta NET is by Teng Bao, https://github.com/tengbao/vanta. The skill panel adapts the React Bits SpotlightCard interaction by David Haz, copyright 2026, under the MIT + Commons Clause terms at https://github.com/DavidHDev/react-bits/blob/main/LICENSE.md.


## Deployment

Publish only dist/ after npm run build and npm run check. The original photo, reference site, and private inputs are excluded. The web résumé omits the phone number. The page-controls.js script suppresses the context menu and common inspection shortcuts where the browser allows it. Anything delivered to a browser is public. Never include secrets in the site.

Vercel project name is pvsl-portfolio. The committed vercel.json builds the static site into dist/. Connect the private repository to Vercel and leave the production deployment public. The requested domain is pvsl-portfolio.vercel.app, subject to availability.
