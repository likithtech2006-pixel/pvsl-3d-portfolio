# Sai Likith — Interactive portfolio

Open portfolio.html in a modern browser or run npm start and visit http://localhost:5173/. Keep resume.html, page-controls.js and assets beside the direct-open file. The local server needs Node.js 18 or newer. The source site is index.html.

## Editing and rebuilding

Run npm ci, npm run build and npm run check, in that order. The production site is in dist/. The build also generates portfolio.html with embedded fonts, the cutout portrait and the main JavaScript modules. All primary scenes run offline. The optional Vanta NET background loads from jsDelivr when the particle chapter comes into view. To package it locally, run npm run vanta with registry access.

- Edit biography, links and page structure in index.html, and the printable résumé in resume.html.
- Edit project details in portfolio-data.js and the chapter text, skill links, architecture and pipelines in experience-model.js.
- The animation controls in app.js use Lenis with the GSAP ticker and ScrollTrigger. A shared Three.js renderer in scene.js draws the project illustrations, glass panels, timeline and finale. hardware.js draws the circuit boards and interactive keyboard. name.js forms the dotted name in the intro and header. particles.js generates the résumé highlights and contact particle shapes.
- The projects are illustrative models. The case studies describe the work and provide a contact link.
- Use the motion toggle or reduced motion preference to choose static scenes. Chapter buttons also work without WebGL and on short screens.

## Music and motion

The original Web Audio score starts on the first click or keypress. Use the waveform button in the header or beside the page to toggle it. The game switches to its own score. Portfolio music, game music and driving effects have independent switches stored on the device. The keyboard clicks follow the portfolio music setting. Music pauses while the tab is hidden. Edit the arrangement and synthesised effects in sound.js.

The name intro takes about 3.5 seconds. Skip switches immediately to the dotted title. Reduced motion bypasses the intro. The scroll-based highlights use 410 viewport height units and their buttons animate over 1.65 seconds.

## Circuit Island

The final section at #game loads an original WebGL driving game. The central island contains the five portfolio stops. Ten bridges connect it and the five surrounding districts. Use Map or the mini-map to travel directly to any destination.

- Drive with WASD or arrows. Space jumps. Choose Garage or press G to preview and select one of eight vehicles. Each has its own speed, acceleration, grip on dirt and steering.
- Choose Fly or press F to deploy wings. W climbs, S descends, A and D steer. Hold Shift+W for level forward flight or Shift+S for reverse. Maximum height is 52 metres. Choose Land over open ground. On phones use GO to fly forward.
- Drive over the yellow arrows on any of 50 ramps to earn 50 points at takeoff and 5 points per rounded metre on landing. Each of the 44 arcade TNT crates gives 125 points. Each of the 15 gold sky rings gives 300 points.
- Visit an outer island on the ground for 200 points. Each portfolio stamp gives 250 points and completing the set adds a 500-point bonus. Reset clears the current run. Your best score and vehicle choice stay in this browser when local storage is available.
- Press H for controls and R to reset. Drive through the PV SAI LIKITH sign for 25 points per letter. Jump at speed to roll, or steer hard at takeoff to land upside down and pop back up.
- Drive through water at reduced speed. Headlights come on at dusk, 50 seconds into the 150-second day and night cycle.
- M opens the map. Press Escape to leave the garage or game. Progress stays available until reload or reset.

The scene and landmarks use procedural geometry in island.js and districts.js. Vehicles are built in vehicles.js. arcade.js defines geography, flight and rewards. drive.js handles controls, navigation, game state and project interactions. The driving portfolio idea was inspired by Bruno Simon’s Folio 2025 (https://github.com/brunosimon/folio-2025). All game code and models are original to this project.

## Credits

The portrait and reference typography were supplied with the project. Three.js, Lenis, React, React DOM and Scheduler notices are in assets/vendor. GSAP and ScrollTrigger use the GSAP Standard License at https://gsap.com/standard-license/. Vanta NET is by Teng Bao, https://github.com/tengbao/vanta. The skill panel adapts the React Bits SpotlightCard interaction by David Haz, copyright 2026, under the MIT + Commons Clause terms at https://github.com/DavidHDev/react-bits/blob/main/LICENSE.md.


## Deployment

Publish only dist/ after npm run build and npm run check. The original photo, reference site, and private inputs are excluded. The web résumé omits the phone number. The page-controls.js script suppresses the context menu and common inspection shortcuts where the browser allows it. Anything delivered to a browser is public. Never include secrets in the site.

Vercel project name is pvsl-portfolio. The committed vercel.json builds the static site into dist/. Connect the private repository to Vercel and leave the production deployment public. The requested domain is pvsl-portfolio.vercel.app, subject to availability.
