# Lake Vesper · delivery checks

[Back to setup and deployment](../README.md) · [Asset sources and licences](../ASSETS.md)

![Lakeside Path in the running application](screenshots/lakeside.jpg)

## What ran

Production HTML, bundles, WebAssembly and local assets were served over HTTP to Chromium 156.0.8078.79 on Linux. Playwright drove the actual pages. The device used Mesa llvmpipe through ANGLE, with a two-CPU quota and no hardware GPU. The browser used one graphics context per test page. The gameplay and gallery tests advance simulation time in controlled steps. The separate performance test uses live browser animation frames.

| Test | Observed result |
| --- | --- |
| Loading | Low completed all 40 initial tasks. Progress was monotonic. The normal run reached 44 models, 44 loaded texture entries and seven clips with an empty failure set. |
| Controls | Walk, jog blend, sprint, stop, reverse, jump, fall, land, arrows, orbit, wheel and respawn passed. Measured walk speed was about 1.91 m/s, sprint speed about 5.33 m/s and jump rise about 0.73 m in the test. |
| Physics | Walk results agreed within the test tolerance for 30, 60, 90 and 120 Hz input steps. Shore, house wall, camera clearance, stairs in both directions and manual override at the first bend passed. These are simulated update rates. |
| Exploration | All six entrances reached from the starting path by following the route graph on foot. Walking probes inside each destination reached the intended exhibits. |
| Interactions | All 25 prompts opened and closed with the expected position and camera restoration. Both vistas, a rapid Escape during transition, the mechanical switch, map pins, travel, return home and all Quick Portfolio chapters passed. |
| Sound and preferences | No audio fetched before activation. Four local tracks fetched on demand, AudioContext resumed, the six-second footstep bank decoded, volume preferences persisted and muting suspended output. The test exercised all five graphics switches and the opening replay. |
| Graphics presets | Switched a loaded scene from Low through Medium, High and Ultra to Auto, with real WebGL draws between selections. Shadow maps measured 1024, 1536, 2048 and 4096 pixels per side. Reflection buffer widths measured 384, 640, 920 and 1480 pixels. Auto selected Low here. The context stayed available and WebGL reported no errors. |
| Content changes | A separate copy was built with synthetic test entries and a local image. Five in-world project stations loaded, and all six test project entries appeared in Quick Portfolio and HTML. Checked four skill groups, record images, contact links and résumé link markup. No test data was copied into the supplied profile. |
| Touch | Joystick, release, sprint toggle, jump, swipe, pinch, travel, reading and interaction passed using emulated touch input. Checked portrait dimensions of 320 × 640, 375 × 812, 390 × 844 and 430 × 932 and landscape dimensions of 568 × 320, 667 × 375 and 844 × 390. |
| Recovery | HTML reader worked without JavaScript. The WebGL-disabled recovery screen and failed character download both retained reading access. The missing optional clock prop was retried and the world remained usable. Two deliberate network failures in the mobile log correspond to that blocked prop. |
| Accessibility | No violations were reported by the selected axe-core WCAG A and AA rules on the tested pages and panels. Keyboard and dialog controls were exercised. This is a limited automated assessment. A screen-reader user study and a formal conformance audit remain outstanding. |

### Touch input after a drag

Chromium sometimes suppressed the click after a joystick gesture. In a [24-trial comparison](sprint-retest.txt), only two of the original rapid taps engaged sprint. All 24 did after moving the control to the initial pointer press. The keyboard path remains available. The permanent mobile suite also checked 12 rapid tap sequences and 12 sprints with a second finger while steering. All 24 exceeded 5 m/s and a sprint animation weight of 0.8. It verified jumping with a second finger and keyboard activation as well.

With reduced motion enabled the camera now starts facing along the road. An extended forward input covered 14.55 m along the Z axis with no camera rotation and cleared the lakeside posts. The [mobile results](mobile.json) include these checks.

### Feet and animation

The test tracks the forward travel of the ball of each shoe during a defined mid-stance window in steady motion on the starting path. Clearance measures the lowest of the heel, forefoot and toe probes relative to the surface. The values describe the sampled strides only.

| Gait | Maximum forward drift | Clearance range |
| --- | ---: | ---: |
| Walking | 23 mm | −1 to 24 mm |
| Jogging | 12 mm | 2 to 13 mm |
| Sprinting | 16 mm | −4 to 14 mm |

The controller uses retargeted motion, procedural turns and a two-bone IK adjustment. Some sliding, clipping or lifting can occur in sharp direction changes, on stairs or around obstacles. The explorer is a custom game character. No personal likeness was supplied.

### Rendering measurements

Chromium ran at 1280 × 800 with a local Vite preview server. Auto chose Low on Mesa llvmpipe. Each live test ran on its own with no concurrent capture or build. These results are specific to a CPU-only cloud instance. The final build from the ZIP averaged **4.90 FPS standing** and **6.48 FPS walking**. Holding W advanced 13.43 m along the Z axis. The two previous runs are included for comparison.

| Build and sample | FPS | Frames | Elapsed | Median interval | Drawing buffer at end |
| --- | ---: | ---: | ---: | ---: | ---: |
| [Final standing](final-performance.json) | 4.90 | 32 | 6.534 s | 198.4 ms | 1117 × 698 |
| [Final walking](screenshots/final-walk.jpg) | 6.48 | 51 | 7.867 s | 125.7 ms | 586 × 366 |
| [Before touch fixes](release-performance.json) standing | 5.40 | 35 | 6.487 s | 184.4 ms | 1117 × 698 |
| [Before touch fixes](screenshots/release-walk.jpg) walking | 6.98 | 55 | 7.880 s | 116.8 ms | 586 × 366 |
| [Earlier build](performance.json) standing | 5.30 | 35 | 6.598 s | 190.3 ms | 1117 × 698 |
| [Earlier build](screenshots/live-raf.jpg) walking | 6.47 | 51 | 7.888 s | 121.1 ms | 586 × 366 |

The software setting uses a smaller buffer during movement. The HUD remains at native resolution. The final build marked its first render at 17.95 seconds after navigation and the end of streaming at 20.07 seconds. The runs finished without browser errors or warnings. These measurements reflect local loading and software graphics.

The [Settings panel](screenshots/final-settings.jpg) shows the latest complete in-game sample, which covers a shorter time window than the table. The panel showed 4.8 FPS when opened in the final run. The browser matched that value to the engine’s measurement and confirmed that changing the quality preset clears the sample.

A machine with graphics acceleration is recommended. A 60 FPS desktop target and 30–60 FPS on phones remain unverified. Touch emulation checks layout and input. It cannot establish the speed, battery use or thermal behavior of a physical phone. Firefox, Safari and physical mobile hardware have not been tested here.

## Screenshots

These are direct captures of the application. The images of destinations and objects use the High preset. The mobile controls were captured on Low. The game uses licensed meshes, custom architecture, physically based surfaces, live water and a scenic distant background. The visual target is a naturalistic real-time game. It does not reproduce every detail of a photograph.

| Place | Captures |
| --- | --- |
| Opening and travel | [Opening](screenshots/opening.jpg) · [Lakeside path](screenshots/lakeside.jpg) · [World map](screenshots/map.jpg) · [Tall viewport](screenshots/vertical.jpg) |
| Motion | [Walk](screenshots/walking.jpg) · [Sprint](screenshots/sprinting.jpg) · [Jump](screenshots/jumping.jpg) |
| Lakeside House | [Entrance](screenshots/house.jpg) · [Notebook](screenshots/notebook.jpg) · [Photographs](screenshots/photographs.jpg) |
| Workshop | [Entrance](screenshots/workshop.jpg) · [LifeOS display](screenshots/lifeos.jpg) · [Flywheel](screenshots/flywheel.jpg) |
| Laboratory | [Entrance](screenshots/laboratory.jpg) · [Glassware](screenshots/glassware.jpg) · [Microscope](screenshots/microscope.jpg) |
| Archive | [Exterior](screenshots/archive.jpg) · [Framed collection](screenshots/collection.jpg) |
| Observatory | [Steps](screenshots/stairs.jpg) · [Telescope](screenshots/telescope.jpg) · [Summit](screenshots/summit.jpg) · [Terrace](screenshots/terrace.jpg) |
| Lighthouse | [Lantern Bridge](screenshots/bridge.jpg) · [Radio](screenshots/radio.jpg) |
| Lakeside discovery | [Bronze whale](screenshots/whale.jpg) |
| Touch | [Portrait](screenshots/mobile-portrait.jpg) · [Landscape](screenshots/mobile-landscape.jpg) · [Map](screenshots/mobile-map.jpg) · [Reading](screenshots/mobile-interaction.jpg) |
| Other views | [Quick Portfolio](screenshots/quick.jpg) · [Preferences](screenshots/preferences.jpg) · [HTML reader](screenshots/portfolio-1280.jpg) · [WebGL recovery](screenshots/unsupported.jpg) |

The movement captures include the first bend. An earlier pass showed a maple branch across the character at jump height. The new capture repeats the same inputs with a soft cutout for leaves and wood in front of the lens. Camera collision still handles the trunk.

The 33-image gallery also ran in a Chromium page with network access disabled. All images decoded, the overview and credits opened, and keyboard navigation, enlarged views and four viewport sizes passed. This check loaded the file contents directly into the test page. Managed Chrome in the cloud blocks navigation to local file addresses.

### Motion sample

The optional walkthrough shows a continuous 18 seconds of simulation. Chromium rendered 432 individual frames at 1280 × 800 using High. The H.264 video plays them at 24 frames per second. The soundtrack combines local music and nature recordings with 13 timed shoe contacts across asphalt, stone and wood. The final shot holds on the introduction so it can be read. A full decode confirmed the duration, frame count and stereo audio. This recording illustrates movement only. See the live measurements above for performance.

## Evidence and reproduction

[Gameplay results](gameplay.json) · [Touch results](mobile.json) · [Final performance](final-performance.json) · [Before touch fixes](release-performance.json) · [Earlier performance](performance.json) · [Preset switches](quality.json) · [Edited copy](edited-content.txt) · [Desktop log](gameplay.txt) · [Reader log](reader.txt) · [Touch log](mobile.txt)

A clean install with Node 22.24.0 and npm 10.9.11 reproduced the 131 deployable files byte for byte. The empty portfolio directory marker is omitted from the deployment. Each of the 130 browser resources responded over HTTP at the preview origin with the same bytes as the deployment archive. The last file, `_headers`, configures Netlify.

Run the browser checks described in the [project README](../README.md). The included app requires no remote asset requests. Optional links and media added by the owner may introduce additional requests. Mobile support and public deployment should be checked again with the final personal content.
