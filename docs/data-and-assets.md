# Data and assets

Content JSON is manually maintained in `src/data`, with typed access under `src/lib/data`. The route registry supplies static paths, search results and the sitemap. Add new records with a stable slug and a direct source. Update related links when renaming a slug. Internal links are regular anchors for document navigation.

The Steam listing and developer news cover release and update details. Use the extracted Early Access configuration for specifications, fittings, material properties, factory paint, map placements, mission parameters, and control defaults. Use the community launch reference for in-game availability and the extended paint palette. Valley and Flower Hill have December 5, 2026 entries in the map version files. The extraction has no verified Steam build ID or Badlands map configuration. The December 7 patch is tracked separately. Mission payouts and material sale values serve different purposes. Null values indicate gaps.

From the project root, regenerate the configuration-backed records with Python 3.11 or later.

```powershell
python -X utf8 scripts/import/game-config.py '<path-to-unpacked-game-files>'
```

The importer updates the catalog JSON and writes detailed values to `src/data/game-config/pack.json`. It reconciles placement and mission changes in the map recipes. Site records include the source filename and SHA-256 for version comparison.

Before committing content changes, run `npm run seo:refresh` locally and include `src/data/page-revisions.json` in the same commit. The refresh compares page copy, visible data, links, local images and search metadata against the previous revision. Pages with unchanged content keep their sitemap dates. The production build (`npm run build`) publishes `/sitemap.xml` with the recorded dates. Run `node scripts/audit/site.mjs` after a local build to check the published URL list and metadata.

The interactive map plots world X eastward and Z southward. The local WebP basemaps are rectangular crops of the game’s Valley and Flower Hill job-sheet maps. The inner edges of each screenshot are aligned with the extracted site bounds. The paper maps retain markings from the captured saves. Equipment and objectives use extracted coordinates. Resource locations are approximate and derived from public map pins calibrated against the extracted coordinates.

Original illustrations were generated with the built-in ImageGen tool and stored as WebP in `public/images/hero` and `public/images/scenes`. The hero prompt requested a panoramic stylized 3D alpine quarry with yellow equipment on the right and misty terrain on the left. The image sheet requested twelve original machine, workshop and landscape scenes in a sunny alpine quarry. The website labels these images as illustrations. The paint tool uses original Canvas diagrams and factory panel values from the extracted configuration.

The social image is a 1200 × 630 PNG at `public/images/og-image.png`. Built-in ImageGen prompt: “Create an original widescreen 1.91:1 social share image for an independent English Dirt Town fan site. Stylized 3D construction scene, rugged yellow excavator at work with a small articulated hauler in a forest quarry, layered exposed earth, winding work road, distant pine ridges. Warm cream and dark forest-green shadows to match the site, golden equipment, natural afternoon light. The left 45 percent should be very dark forest green with quiet subtle terrain texture behind a large clean, hand-specified, bold condensed off-white title exactly ‘DIRT TOWN’, and a single small line exactly ‘MAPS, GUIDES & TOOLS’. Keep all text well within a safe 9% margin. The active excavator and hauler are on the right. Original fan-site identity. No trademark logos, watermark, UI, or additional lettering. Make the construction equipment believable, with the excavator bucket visibly scooping inward. 1.91:1 horizontal crop.” The site mark and ICO use a separate original excavator silhouette for small sizes.

The 3D Paint Studio uses original schematic geometry, with no game-model assets. The Heightmap Generator produces original 8-bit grayscale PNGs via a Web Worker. The community Site Editor reference describes low/high mapping, but supported file dimensions, coordinate orientation, import procedure and actual acceptance need in-game testing. The map viewer accepts a user-supplied north-up raster within manually calibrated world bounds. No raster is uploaded or redistributed.
