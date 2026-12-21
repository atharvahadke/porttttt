# After the Rain

**Atharva Hadke’s portfolio at Lake Vesper**

[![The first walk along the lakeshore](verification/screenshots/lakeside.jpg)](verification/README.md)

Walk from the lakeside house to an old workshop, follow the path to the laboratory and archive, climb the observatory steps or cross the bridge to the lighthouse. Each place opens a section of the same portfolio. The Quick Portfolio button works during loading. A separate HTML edition works without WebGL and JavaScript.

## Run locally

Install Node.js 22.12 or newer in the 22.x series. Open a terminal in the folder containing `package.json` and run

```sh
npm ci
npm run dev
```

Open the local address Vite prints, usually [localhost:5173](http://localhost:5173/). The game needs HTTP or HTTPS to fetch models, WebAssembly, textures and audio. Double-clicking a file on disk bypasses that server and can block these requests.

To check a production build, run

```sh
npm run build
npm run preview
```

The usual preview address is [localhost:4173](http://localhost:4173/). If you already have the release ZIP, it includes a ready-to-serve `dist/` folder. From this project’s root, `python3 -m http.server 8080 --directory dist` is another way to run that copy. Visit [localhost:8080](http://localhost:8080/).

| Entry point | What it opens |
| --- | --- |
| `/` | The 3D experience, including a skippable opening on the first visit |
| `/portfolio.html` | Static, keyboard-accessible HTML containing all six chapters |
| `/portfolio.html#workshop` | A direct link to the projects section |
| `/credits.html` | Asset credits, sources, licence summaries and local licence texts |

The world is designed for a current browser with WebGL 2, WebAssembly and hardware acceleration. Recent Chromium is the tested browser family. If the graphics context or a required resource fails, the recovery panel offers the reader and a retry. With JavaScript disabled, use the link to the HTML edition.

## Explore

| Action | Desktop | Touch |
| --- | --- | --- |
| Walk | W A S D or arrow keys | Drag the left stick |
| Sprint | Hold Shift while moving | Tap the runner to toggle |
| Jump | Space | Tap the jump arrow |
| Look around | Drag the scene | Swipe the scene |
| Adjust camera distance | Wheel | Pinch or spread |
| Interact | E or the nearby prompt | Tap the prompt |
| Map and travel | M or the minimap | Tap the minimap |
| Quick Portfolio | P or the book button | Tap Quick Portfolio |
| Settings or pause | Esc or the gear | Tap the gear |
| Close a view | Esc or close button | Close or Return to walk |
| Respawn | R | Settings → Respawn |

Start by holding W. The opening camera eases toward the first bend. With camera motion disabled you start facing down the road and the view remains steady. Dragging, steering sideways or reversing gives you manual control. The camera pulls in at obstacles and hides the character when the lens is too close to the backpack. Take the glass doorway into the house and approach the oak desk to open the notebook.

Open the map and select a numbered location to preview it. **Set waypoint** shows a route, distance and direction. **Fast travel** takes you to the entrance. You can also return to the starting path or the house. Sections are available before discovery. Look for a working flywheel, a lakeside engraving and a small bronze whale.

On touchscreens you can hold the movement stick with one thumb while pressing sprint or jump with the other. Sprint stays on until you tap it again.

Sound starts muted. Use the speaker button to enable the local music, ambience, footsteps and interaction cues. The sound controls in Settings adjust music and environmental audio independently. The browser may need a fresh gesture after reopening a tab.

Settings and discoveries are stored in the browser under `rain:preferences:1` and `rain:seen:1`. Gameplay still works if storage is disabled. The operating system’s reduced-motion preference sets the initial camera option. Turning camera motion off reduces camera follow effects and skips the automatic opening. Settings also has **Replay opening**. The launch sequence is skipped automatically on software renderers. Use `?intro` to explicitly request it, or `?skip` to go straight to the path.

## Add Atharva’s information

Edit [src/content/portfolio.json](src/content/portfolio.json). [profile.ts](src/content/profile.ts) defines the field types. Rebuild with `npm run build` after editing. The in-world text, reading panels and static pages all use this source. The delivered data includes Atharva’s name, the LifeOS title and interests in technology and chemical engineering. Blank fields display an explicit pending message where appropriate. Empty links stay inactive.

| Place | Fields to edit | In-world presentation |
| --- | --- | --- |
| Lakeside House | `name`, `title`, `introduction`, `background`, `personality`, `interests`, `education`, `goals` | Notebook, photographs, bookshelf and desk computer |
| Workshop | `projects` | Main display and four additional stations populated in array order |
| Laboratory | `skills` | First three categories correspond to the computing bench, glassware and microscope |
| Archive | `education`, `certificates`, `achievements` | First record on each framed cover, complete lists in the reader |
| Observatory | `goals`, `learning` | Telescope and observation log |
| Lighthouse | `contact` | Radio and address book |

The entrance index and the reading views can list additional projects and categories beyond the dedicated stations. Add new physical displays in [workshop.ts](src/world/workshop.ts) or [lab.ts](src/world/lab.ts) if you expand the rooms. Gallery photographs of the six locations live in `public/interface/`. Re-capture these if you substantially change the rooms or the project branding.

Keep the existing keys. Use plain text for descriptions and strings for dates. `interests`, `technologies`, `items` and `learning` are arrays of strings. The following examples illustrate the shapes of individual entries. Replace bracketed text and supply your own files before adding them to the published data.

**One entry in `projects`**

```json
{
  "title": "LifeOS",
  "description": "[What the project does and what you built]",
  "technologies": ["[Technology]"],
  "screenshots": [
    { "src": "./portfolio/lifeos.webp", "alt": "[What the screenshot shows]" }
  ],
  "demo": "",
  "repository": ""
}
```

**One entry in `education`, `certificates` or `achievements`**

```json
{
  "title": "[Record title]",
  "date": "[Date or period]",
  "institution": "[Institution or issuer]",
  "description": "[Context]",
  "image": { "src": "./portfolio/record.webp", "alt": "[Description of the record]" },
  "url": ""
}
```

`image` and `url` are optional on a record. A skill entry uses `{"category":"[Area]","details":"[Context]","items":["[Tool or skill]"]}`. Each `contact.social` entry uses `{"name":"[Platform]","url":"[Full HTTPS address]"}`. Set `contact.email` to a plain email address. Set `github`, `linkedin`, `demo` and `repository` to full HTTP or HTTPS links.

For a résumé, put the PDF in `public/portfolio/` and set `contact.resume` to `"./portfolio/resume.pdf"`. Use the same convention for photographs and screenshots. Simple file names such as `lab-01.webp` are safest. Relative paths keep deployments in subfolders working. The first local screenshot of each displayed project and the first local record image in each collection can be drawn directly onto the corresponding 3D display. Remote images stay in the reading view. Each image should include meaningful alt text.

Only place files intended for public download in `public/`. Check scans for personal identifiers and redact information you do not want published. The app needs no API keys, database, account service or private environment variables.

## Publish on Netlify

**Manual upload**

1. Unzip `after-the-rain-netlify.zip` into an empty folder. Check that `index.html`, `portfolio.html`, `credits.html`, `_headers` and `assets/` sit directly inside it. You can also use the `dist/` folder from the project ZIP or your own build.
2. Sign in to [Netlify Drop](https://app.netlify.com/drop) and drag that folder onto the page. For an existing site, use its manual deploy area.
3. Test `/`, `/portfolio.html#workshop` and `/credits.html` on the assigned HTTPS address. Confirm that the game can fetch the character GLB and the Rapier WebAssembly file. Open the map and travel to one interior.

**From GitHub**

Commit the source folder, including `public/`, `package-lock.json` and `netlify.toml`, to your repository. Choose **Import an existing project** in Netlify and connect the repository. The checked-in [netlify.toml](netlify.toml) uses Node 22, command `npm run build` and publish directory `dist`. If you keep this project inside a larger repository, choose its directory as the Netlify base. Git ignores generated builds and dependency folders.

[public/_headers](public/_headers) is copied into the build. It sets content types for the lighting maps and WebAssembly, and long-term caching for fingerprinted bundles. Keep unversioned models, documents and HTML revalidatable when configuring an additional CDN. This is a static multipage site. Rewriting every path to `index.html` can hide missing textures and break WebAssembly loading. A GitHub Pages deployment can serve the contents of `dist/` from a repository subpath because asset URLs are relative.

## Graphics and performance

To see the frame rate on your device, walk around for a few seconds and open **Settings**. The Graphics heading shows the active quality level and the most recent completed frame-rate sample. Changing quality clears the old reading. Resume the walk and reopen Settings for a new measurement. The site keeps this measurement in memory and sends no performance data anywhere.

Auto chooses an initial preset using WebGL capabilities, the renderer, CPU concurrency and touch input. On accelerated devices, sustained frame-time samples can move the preset up or down and scale the drawing buffer. It avoids changing quality on a single slow frame. Ultra is a manual option. Desktop and mobile FPS targets depend on the GPU, browser, power mode and screen size.

| Preset | Pixel budget | Sun shadow map | Reflection long edge |
| --- | ---: | ---: | ---: |
| Low | 1.10 MP | 1024 | 384 |
| Medium | 1.78 MP | 1536 | 640 |
| High | 2.45 MP | 2048 | 920 |
| Ultra | 5.30 MP | 4096 | 1480 |

The actual size is capped by the device and viewport. On a software renderer, Auto uses the compact shaders, a smaller buffer in motion and a sharper stationary view. A dedicated or integrated GPU with browser graphics acceleration is strongly recommended. If the world stutters, try Low, then reload. Changing presets updates rendering immediately. The starter mesh set, lighting pack and context anti-aliasing are selected at page load. Reload after changing from Low to a higher preset to fetch the larger variants.

- The loader counts completed startup tasks. The final lighting and shader preparation stage may take additional time. No time-based percentage is used.
- The character, initial vegetation, lighting and lakeside surfaces load first. Props, additional species and surfaces stream after the first frame. Music and samples are fetched after sound is enabled.
- The renderer uses Meshopt-compressed GLBs, WebP textures, instancing, distance culling, distant tree cards, merged geometry and a lower-resolution reflected scene. The sky and far mountains form a distant backdrop. The town, accessible shoreline, paths, interiors, hill and player are rendered in 3D.
- One shared reflection pass, a filtered HDR environment, ambient occlusion textures, projected light pools and contact shadows approximate indirect light. Lighting is fixed at golden hour. Reflections, animated plant shadows, foot placement and tight camera clearances are approximations. Small discrepancies can appear at steep steps, glass edges, tight turns or quality transitions.

## How it is built

TypeScript, Vite, Three.js, Rapier and the Web Audio API power the experience. UI and content use browser-native HTML, dialogs, CSS and canvas. The simulation loop runs independently of menu rendering.

| Area | Source |
| --- | --- |
| Startup, travel, focus and UI state | [src/main.ts](src/main.ts) |
| Loading, streaming and scene lifecycle | [assets.ts](src/engine/assets.ts), [game.ts](src/engine/game.ts) |
| HDR, materials, water, reflections and presets | [stage.ts](src/engine/stage.ts), [compatibility.ts](src/engine/compatibility.ts), [settings.ts](src/engine/settings.ts) |
| Input, 90 Hz controller, camera, motion mixing and leg IK | [input.ts](src/engine/input.ts), [physics.ts](src/engine/physics.ts), [camera.ts](src/engine/camera.ts), [character.ts](src/engine/character.ts) |
| Paths, structures, vegetation, weather and exhibit views | [src/world/](src/world/) |
| HUD, cartography, route graph and menus | [src/ui/](src/ui/) |
| Shared portfolio text and HTML reader | [src/content/](src/content/), [vite.config.ts](vite.config.ts) |
| Local sound and original score | [audio.ts](src/engine/audio.ts), [compose.py](tools/compose.py) |

All runtime assets are included. The explorer is a fictional visitor. Seven clips are embedded alongside each character skeleton. Motion-capture data was adapted for the rig. Speed-based blending handles acceleration, stopping and gait changes. The jump clip is sampled using vertical speed and a landing phase. Terrain probes and a two-segment IK solve adjust the legs. The visible stairs use a continuous collision ramp and individual tread heights for foot placement. Camera sweeps shorten the boom near solid obstacles. In tight spaces the view shifts to eye level. Overhanging leaves and branches fade between the lens and the player.

The prefiltered lighting maps and the original music loop are already packaged. `npm run bake:light` can regenerate the maps with Playwright and Chromium from `tools/lighting/shore.hdr`. The optional `python3 tools/compose.py` requires NumPy, SciPy and FFmpeg. Neither tool runs on a normal build.

## Verify a build

Run these commands after `npm ci`. Install Chromium for Playwright if you do not already have a compatible executable. The test runner uses `CHROMIUM_PATH` if set, then `/usr/bin/chromium` if present, then Playwright’s bundled browser.

```sh
npx playwright install chromium
npm test
npm run test:perf
npm run test:quality
npm run gallery
```

- `npm test` builds the site and runs the HTML, recovery, gameplay, interaction, settings, audio and mobile checks. `npm run test:screens` runs the same browser suites against an existing build and saves images.
- `npm run test:perf` uses live animation frames. Run it without another render or build competing for the device. On Linux with Mesa, `SOFTWARE_GL=1 npm run test:perf` selects the software path used for the cloud checks.
- `npm run test:quality` renders the same view on all five settings and checks WebGL errors, shadow map size and reflection buffer size after each change.
- `npm run gallery` captures the 3D world and exhibits at High. The gameplay checks and gallery use deliberate time steps for repeatable poses. These runs cannot establish real-time FPS.
- Generated evidence goes to `test-results/`. See [verification/README.md](verification/README.md) for the delivery checks and selected images. Tests exercise the supplied portfolio and location layout. If you replace the owner, LifeOS or the room layout, update the corresponding content assertions and walking routes in `tests/`.

The game supports `?quality=Low`, `?quality=Medium`, `?quality=High`, `?quality=Ultra` and `?quality=Auto` for testing. These values can persist with the other settings. The optional `?qa` query exposes scene references to the browser test harness.

### Offline gallery

The separate `after-the-rain-gallery.html` file contains 33 captured views, embedded fonts and credits. Download it and open it in a browser with JavaScript enabled. Browse using the arrows, the filmstrip, **All views** or a horizontal swipe. Click an image to enlarge it. Escape returns to the controls.

Run `npm run album` after a production build to recreate the file in `test-results/` from the reviewed images in `verification/screenshots/`. Use `npm run test:album` to verify the self-contained HTML with the browser offline. For a changed site, review fresh captures and replace the selected images before rebuilding the gallery.

### Optional motion sample

With a production build, Chromium and FFmpeg on the path, run `npm run film` to produce `test-results/after-the-rain-walk.mp4`. This takes 432 screenshots in the High preset. The scene advances by 1/24 of a second per frame. The 18-second clip demonstrates the opening, walking, sprinting, jumping and opening the Lakeside House introduction. For an actual frame-rate measurement use `npm run test:perf`.

The encoder mixes the score, water, bird recordings and individual shoe sounds using simulated contact times. The in-browser sound mix responds to the position and volume settings and starts muted. The capture resumes from existing frames in `test-results/walk-film/`. Move this directory aside before capturing a changed build or route. Run `node tools/encode-film.mjs` to re-encode an existing capture.

## Credits and redistribution

See [ASSETS.md](ASSETS.md) for source links, artists, licences and adaptation notes. Keep `credits.html` and `licenses/` with redistributed builds, including the attribution for the character components, trees and CMU motion data. The reference informed the exploration mechanic. Lake Vesper’s architecture, layout, controller, visual identity, soundscape and interactions were developed for this portfolio.
