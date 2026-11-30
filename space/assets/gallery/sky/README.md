# Shared astrophotographic night sky

`eso-milky-way-2048.jpg` is a real full-sky photograph from **GigaGalaxy Zoom: The Milky Way panorama**, credited by ESO to **ESO/S. Brunier**. ESO describes a 360-degree view of the northern and southern celestial sphere, with the Galactic plane horizontal.

- Official source: https://www.eso.org/public/images/eso0932a/
- ESO image-use terms: https://www.eso.org/public/outreach/copyright/
- License: Creative Commons Attribution 4.0 International, https://creativecommons.org/licenses/by/4.0/
- Local derivative: 2048 × 1024 JPEG, 815,824 bytes.
- Retrieved from the documented mirror: https://github.com/BastiaanOlij/godot-sky-asset/blob/31a4dcb544a0eb3ab5ac7cd0b8079781981bfe53/milkywaypan_brunier_2048.jpg
- Mirror provenance and additional photographic credit: https://github.com/BastiaanOlij/godot-sky-asset/blob/31a4dcb544a0eb3ab5ac7cd0b8079781981bfe53/README.md
- Retrieved blob SHA: `58bbcdd63a8274d5c79acdbb7f0775b6fd8cfa5f`.

The JPEG bytes are unchanged from that mirror. TOTEHM adapts the displayed exposure, colour and orientation in its shader. Its black point suppresses the neutral background, and the photographic dust lanes carry cobalt, violet and turquoise with warm gold limited to the bright warm detail. Star positions and dust contours come from the original panorama. The fixed orientation is a shared composition for Lisbon, New York and Origin; it does not claim dated, astrometrically calibrated coordinates. The scene also retains a procedural reflection map, authored fine star points and lunar relief.

The local JPEG requires no third-party network or CORS access while rendering. If it fails to load, the shared procedural sky remains available and diagnostics report the fallback. A visible source/license credit is created by `gallery-drowned-sky.mjs` in all three scenes.

The old `painted-nebula.jpg` is retained as an existing repository asset but is not used by the current shared sky.


## Lunar surface

`lroc-moon-2048.jpg` is NASA Scientific Visualization Studio’s 2048 × 1024 lunar colour map assembled from LRO/LROC imagery. Credit: NASA Scientific Visualization Studio, Ernie Wright (USRA) and Noah Petro (NASA/GSFC).

- Source and requested credit: https://svs.gsfc.nasa.gov/4720/
- Source JPEG: https://svs.gsfc.nasa.gov/vis/a000000/a004700/a004720/lroc_color_2k.jpg
- NASA media-use guidelines: https://www.nasa.gov/nasa-brand-center/images-and-media/
- Byte-for-byte mirror: https://github.com/sudoaanish/COSMOS/blob/master/assets/textures/moon-lroc-2k.jpg
- Retrieved blob SHA: `ed05d2cbce6b1258bc06d0f74ed8bb05851a6a55`.

TOTEHM projects the map onto the Moon’s nearside and lights the sphere to match the gibbous phase. The procedural disc remains the loading fallback. The sea shares the photograph, orientation and grading of the Earth sky and samples coarser levels of the panorama for rough reflections.

`gallery-photographic-stars.mjs` contains 4,608 compact point highlights derived from the ESO JPEG. Source pixels were screened for local luminance contrast, with a per-tile limit to keep coverage across the sphere. View coordinates, contrast and approximate colours are quantized. This layer restores faint detail on the wide dome and shares the panorama’s orientation.

The celestial opening begins with stars on black and reveals the photographic colour in a short burst once the plate is available. The moving colour follows the photograph’s visible dust, including in Origins. The water shares the opening phase and pigments.
