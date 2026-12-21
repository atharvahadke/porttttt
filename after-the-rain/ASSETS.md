# Credits and licences

**After the Rain** is an original interactive portfolio for Atharva Hadke. Lake Vesper, its architecture, signs, hand-drawn interface mark, map, wayfinding, terrain, material treatments and soundtrack were designed for this experience. The explorer is a fictional visitor. All runtime resources are served from this project.

[Bruno Simon’s portfolio](https://bruno-simon.com/) inspired the idea of exploring a portfolio as a place. The project uses its own scene, code, art and controls.

## Character and trees

The following nine source works are credited under [Creative Commons Attribution 4.0](https://creativecommons.org/licenses/by/4.0/) ([licence text](./public/licenses/CC-BY-4.0.txt)). Downloadable models were sourced from Sketchfab via [Objaverse 1.0](https://huggingface.co/datasets/allenai/objaverse). The per-model licence recorded in the source metadata is `by`. All were converted to glTF, re-packed with Meshopt and given WebP textures. Additional changes are listed below. No endorsement is implied.

### Explorer

Both `characters/trekker.glb` and `characters/trekker-mobile.glb` combine the following works. The compact version uses a simplified mesh and smaller textures.

- **[Man](https://sketchfab.com/3d-models/3af196cfa5254227ba169c04bea427f9)** by [TheJagStudio](https://sketchfab.com/thejagstudio). Base character. Adapted body, skin, denim and hand geometry, rebuilt the skeleton and skin weights and created new hair.
- **[Hooded Jacket](https://sketchfab.com/3d-models/562280813fa74612a89369d4b791e011)** by [ArtDevice](https://sketchfab.com/ArtDevice). Fitted to the new skeleton and recolored with an ochre finish.
- **[Oakley Kitchen Sink Backpack Model](https://sketchfab.com/3d-models/c2440ae21b14485095ba3da4d947f1ee)** by [Quinn Kuslich](https://sketchfab.com/qkuslic1). Rescaled, fitted to the jacket, weighted and recolored.
- **[Converse Sneakers](https://sketchfab.com/3d-models/56e6496ad9f144169687fa32755b07f7)** by [thomasmaherault](https://sketchfab.com/thomasmaherault). Repositioned, scaled and attached to the foot and toe bones.

### Woodland

These five models by evolveduk were produced with Tree It. The app adds instancing, shader wind and seasonal tinting. Meshes and distant views live in `vegetation/`.

- **[Spruce](https://sketchfab.com/3d-models/a50a5df3164246a5af97992cec33a143)** by [evolveduk](https://sketchfab.com/evolveduk). Packed as `elder.glb` and rendered to `elder.webp` for distant trees.
- **[Fir tree](https://sketchfab.com/3d-models/3f39aa5485e94477a36b435f7a1a8b54)** by [evolveduk](https://sketchfab.com/evolveduk). Packed as `fir.glb` and rendered to `fir.webp` for distant trees.
- **[Birch tree](https://sketchfab.com/3d-models/aa842dffd9654d33b8b91170ce83c172)** by [evolveduk](https://sketchfab.com/evolveduk). Packed as `birch.glb` and rendered to `birch.webp` for distant trees.
- **[Maple Tree](https://sketchfab.com/3d-models/b5e945e7abcc471da6547c04e314774c)** by [evolveduk](https://sketchfab.com/evolveduk). Packed as `maple.glb` and rendered to `maple.webp` for distant trees.
- **[Beech tree](https://sketchfab.com/3d-models/0983d8933531491f9be71c669e8a907b)** by [evolveduk](https://sketchfab.com/evolveduk). Packed as `beech.glb` and rendered to `beech.webp` for distant trees.

## Motion capture

The data used in this project was obtained from mocap.cs.cmu.edu. The database was created with funding from NSF EIA-0196217.

The [Carnegie Mellon University Graphics Lab Motion Capture Database](https://mocap.cs.cmu.edu/) permits research and commercial use. Bruce Hahne’s [cgspeed BVH conversions](https://sites.google.com/a/cgspeed.com/cgspeed/motion-capture/cmu-bvh-conversion) are available in the [CMU motion capture archive](https://github.com/una-dinosauria/cmu-mocap). Subject 16 sequences 02, 21, 35, 45 and 07 were used for rest, walking, jogging, sprinting and jumping. The clips were retargeted and edited for stride length, foot height, posture, looping and transitions. Procedural layers supply breathing, steering, turning, slope response, foot placement and interaction.

## Poly Haven

These source models, surfaces and lighting maps are released under [CC0 1.0](https://polyhaven.com/license) ([legal text](./public/licenses/CC0-1.0.txt)). Models were decimated as needed, repacked as GLB with Meshopt geometry and resized WebP textures. The moss set also has a compact variant. Texture groups include base color, with OpenGL normal and packed occlusion, roughness and metalness channels where used. The environment uses a separate HDR light probe. The source at `tools/lighting/shore.hdr` was prefiltered to full and compact CubeUV maps with Three.js. Paths are relative to the deployed site or to `public/` in the source.

### Architecture props, environment and plants

| Source | Artist | File |
| --- | --- | --- |
| [**Binder Notebook**](https://polyhaven.com/a/binder_notebook) | DaDrood | `buildings/book.glb` |
| [**Book Encyclopedia Set 01**](https://polyhaven.com/a/book_encyclopedia_set_01) | John Malcolm | `buildings/books.glb` |
| [**Cardboard Box 01**](https://polyhaven.com/a/cardboard_box_01) | Rahul Chaudhary | `buildings/box.glb` |
| [**Vintage Video Camera**](https://polyhaven.com/a/vintage_video_camera) | James Ray Cock, Jenelle van Heerden | `buildings/camera.glb` |
| [**Modern Arm Chair 01**](https://polyhaven.com/a/modern_arm_chair_01) | Vibrant Nordic | `buildings/chair.glb` |
| [**Lantern Chandelier 01**](https://polyhaven.com/a/lantern_chandelier_01) | Kirill Sannikov | `buildings/chandelier.glb` |
| [**Vintage Grandfather Clock 01**](https://polyhaven.com/a/vintage_grandfather_clock_01) | Yann Kervran, James Ray Cock | `buildings/clock.glb` |
| [**Wooden Crate 01**](https://polyhaven.com/a/wooden_crate_01) | James Ray Cock | `buildings/crate.glb` |
| [**Chemistry Set**](https://polyhaven.com/a/chemistry_set) | Jiří Ptáček | `buildings/flasks.glb` |
| [**Desk Lamp Arm 01**](https://polyhaven.com/a/desk_lamp_arm_01) | Yann Kervran, Kuutti Siitonen | `buildings/lamp.glb` |
| [**Classic Laptop**](https://polyhaven.com/a/classic_laptop) | Arrangemonk | `buildings/laptop.glb` |
| [**Industrial Microscope**](https://polyhaven.com/a/industrial_microscope) | Lukas Walzer | `buildings/microscope.glb` |
| [**Vintage Binoculars**](https://polyhaven.com/a/vintage_binocular) | Luke | `buildings/optics.glb` |
| [**Potted Plant 04**](https://polyhaven.com/a/potted_plant_04) | James Ray Cock | `buildings/palms.glb` |
| [**Hanging Industrial Lamp**](https://polyhaven.com/a/hanging_industrial_lamp) | Kuutti Siitonen | `buildings/pendant.glb` |
| [**Mantel Clock 01**](https://polyhaven.com/a/mantel_clock_01) | Yann Kervran, Rico Cilliers | `buildings/pendulum.glb` |
| [**Potted Plant 01**](https://polyhaven.com/a/potted_plant_01) | Rico Cilliers | `buildings/plant.glb` |
| [**Planter Box 02**](https://polyhaven.com/a/planter_box_02) | James Ray Cock | `buildings/planter.glb` |
| [**Vintage Radio Transceiver**](https://polyhaven.com/a/vintage_radio_transceiver) | Mateusz Sadek | `buildings/radio.glb` |
| [**Industrial Caged Sconce**](https://polyhaven.com/a/industrial_caged_sconce) | Ulan Cabanilla | `buildings/sconce.glb` |
| [**Steel Frame Shelves 01**](https://polyhaven.com/a/steel_frame_shelves_01) | James Ray Cock | `buildings/shelf.glb` |
| [**Sofa 03**](https://polyhaven.com/a/sofa_03) | Fran Calvente | `buildings/sofa.glb` |
| [**Bar Chair Round 01**](https://polyhaven.com/a/bar_chair_round_01) | Dairon Sanchez | `buildings/stool.glb` |
| [**Modern Coffee Table 01**](https://polyhaven.com/a/modern_coffee_table_01) | Amin | `buildings/table.glb` |
| [**Metal Toolbox**](https://polyhaven.com/a/metal_toolbox) | Mateusz Sadek | `buildings/tools.glb` |
| [**Industrial Wall Lamp**](https://polyhaven.com/a/industrial_wall_lamp) | Kuutti Siitonen | `buildings/walllamp.glb` |
| [**Bronze Whale Statue**](https://polyhaven.com/a/bronze_whale_statue) | Tina | `buildings/whale.glb` |
| [**Painted Wooden Bench**](https://polyhaven.com/a/painted_wooden_bench) | Kirill Sannikov | `environment/bench.glb` |
| [**Rock 09**](https://polyhaven.com/a/rock_09) | Jenelle van Heerden | `environment/boulder.glb` |
| [**Street Lamp 01**](https://polyhaven.com/a/street_lamp_01) | Josh Dean | `environment/lantern.glb` |
| [**Rock Moss Set 01**](https://polyhaven.com/a/rock_moss_set_01) | Kless Gyzen | `environment/moss.glb` |
| [**Lifebuoy**](https://polyhaven.com/a/lifebuoy) | Hank Kaamura | `environment/ring.glb` |
| [**Celandine 01**](https://polyhaven.com/a/celandine_01) | Rob Tuytel, Rico Cilliers | `vegetation/celandine_01.glb` |
| [**Fern 02**](https://polyhaven.com/a/fern_02) | Rob Tuytel, Rico Cilliers | `vegetation/fern.glb` |
| [**Flower Empodium**](https://polyhaven.com/a/flower_empodium) | Jenelle van Heerden, Rico Cilliers | `vegetation/flower_empodium.glb` |
| [**Grass Medium 02**](https://polyhaven.com/a/grass_medium_02) | Rico Cilliers | `vegetation/grass_medium_02.glb` |
| [**Shrub 03**](https://polyhaven.com/a/shrub_03) | Rico Cilliers | `vegetation/heath.glb` |
| [**Shrub 04**](https://polyhaven.com/a/shrub_04) | Rico Cilliers | `vegetation/shrub.glb` |

### Ground, buildings and light

| Source | Artist | File |
| --- | --- | --- |
| [**Red Bricks 04**](https://polyhaven.com/a/red_bricks_04) | Rob Tuytel | `textures/brick-*` |
| [**Japanese Cedar Planks**](https://polyhaven.com/a/japanese_cedar_planks) | Charlotte Baglioni, Rico Cilliers | `textures/cedar-*` |
| [**Concrete Wall 004**](https://polyhaven.com/a/concrete_wall_004) | Dario Barresi, Charlotte Baglioni | `textures/concrete-*` |
| [**Weathered Planks**](https://polyhaven.com/a/weathered_planks) | Dario Barresi, Dimitrios Savva | `textures/deck-*` |
| [**Forest Floor**](https://polyhaven.com/a/forest_floor) | eye-candy.xyz | `textures/forest-*` |
| [**Stone Pavers**](https://polyhaven.com/a/stone_pavers) | Amal Kumar | `textures/granite-*` |
| [**Grass Ground**](https://polyhaven.com/a/grass_ground) | Charlotte Baglioni | `textures/grass-*` |
| [**Rusty Painted Metal**](https://polyhaven.com/a/rusty_painted_metal) | Amal Kumar | `textures/metal-*` |
| [**Asphalt 02**](https://polyhaven.com/a/asphalt_02) | Rob Tuytel | `textures/path-*` |
| [**Concrete Pavement 02**](https://polyhaven.com/a/concrete_pavement_02) | Charlotte Baglioni | `textures/pavers-*` |
| [**Cobblestone Floor 09**](https://polyhaven.com/a/cobblestone_floor_09) | Charlotte Baglioni | `textures/setts-*` |
| [**Dark Planks**](https://polyhaven.com/a/dark_planks) | Rob Tuytel | `textures/slate-*` |
| [**Mossy Stone Wall**](https://polyhaven.com/a/mossy_stone_wall) | Amal Kumar | `textures/stone-*` |
| [**Qwantani Sunset**](https://polyhaven.com/a/qwantani_sunset) | Greg Zaal, Jarod Guest | `hdris/shore*.ibl` |

## Field recordings and music

The recordings below were released under [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/). Excerpts were filtered, normalized and encoded locally. The shoreline and woodland use crossfaded loop points. Footfalls are trimmed into a single bank with three variations per material.

- `audio/canopy.mp3` uses [Forest ambience](https://opengameart.org/content/forest-ambience) by TinyWorlds, OpenGameArt.
- `audio/water.mp3` uses [Water lapping on Lake Pukaki, South Island, New Zealand](https://freesound.org/people/laughatlantic/sounds/528067/) by laughatlantic, Freesound.
- `audio/soles.mp3` uses BenDrain’s pavement steps [01](https://freesound.org/people/BenDrain/sounds/488078/), [02](https://freesound.org/people/BenDrain/sounds/488081/) and [03](https://freesound.org/people/BenDrain/sounds/488080/) and [grass step 03](https://freesound.org/people/BenDrain/sounds/488074/), [Footsteps Grass](https://freesound.org/people/HenKonen/sounds/682128/) by HenKonen, [footsteps, gravel pavement](https://freesound.org/people/soundmary/sounds/117627/) by soundmary and [Footsteps, sneakers on wood](https://freesound.org/people/speedygonzo/sounds/235718/) by speedygonzo, Freesound.

**Between Showers** is an original 70.4-second looping score. The musical sequence, synthesis and reverb are in `tools/compose.py`. Wind, cloth movement, mechanical sounds, room acoustics, radio tones and interaction cues are synthesized by the app with the Web Audio API.

## Additional artwork

The highland horizon and cloud plates in `environment/east.webp` and `environment/west.webp` and the meadow cutouts in `vegetation/meadow.webp` were generated for this project using OpenAI Image Generation. They are used for the distant landscape and individual grass cards. Interface photographs and the loading view are captures of the real-time world. Display artwork, illustrated folder covers, paper details and the brass instrument are original scene assets. The portfolio content is maintained in `src/content/portfolio.json`. No certificates, project screenshots or professional credentials have been supplied.

## Type and software

- [Manrope](https://github.com/googlefonts/manrope) by the Manrope Project Authors, [SIL Open Font License 1.1](./public/licenses/manrope-OFL.txt).
- [Newsreader](https://github.com/productiontype/Newsreader) by the Newsreader Project Authors, [SIL Open Font License 1.1](./public/licenses/newsreader-OFL.txt). Both fonts are self-hosted via [Fontsource](https://fontsource.org/).
- [Three.js](https://threejs.org/), [MIT](./public/licenses/three-MIT.txt).
- [Meshoptimizer](https://github.com/zeux/meshoptimizer) by Arseny Kapoulkine, [MIT](./public/licenses/meshoptimizer-MIT.txt). The decoder is distributed with Three.js.
- [Rapier](https://rapier.rs/) by Dimforge, [Apache License 2.0](./public/licenses/rapier-Apache-2.0.txt).
- [Vite](https://vite.dev/), TypeScript, Marked, Prettier and Playwright are build and development tools. Exact package versions are recorded in `package-lock.json`.

Keep the credit page and the licence text files with redistributed builds. Retain attribution and descriptions of changes for the CC BY works. The content and code of this portfolio do not change the licences of their source assets.
