# Liquid Glass displacement optics

Adapted from Armagan Amcalar’s [Liquid Glass JS container shader](https://github.com/dashersw/liquid-glass-js/blob/78cb6ccb0b9987bb60a88b14ccbd13a9e6e8ab2a/container.js#L282-L515), commit `78cb6ccb0b9987bb60a88b14ccbd13a9e6e8ab2a`. The original MIT notice accompanies this file.

`createDisplacementMap(width, height, radius)` preserves the rounded rectangle signed distance and mask, edge and rim exponential falloff, corner enhancement and perpendicular ripple. Surface normals and distances are calculated in CSS pixels. As in the upstream default, center warp is disabled. Displacement tapers to neutral through the middle so content remains readable.

The returned PNG encodes horizontal displacement in red and vertical displacement in green for SVG `feDisplacementMap`. The returned `scale` is in CSS pixels; the filter must use `color-interpolation-filters="sRGB"` so the neutral value 128 remains near 0.5. Its `feImage` must fit the same CSS-pixel bounds as the filter with `preserveAspectRatio="none"`. The browser supplies the current backdrop pixels to the filter.

The map is bounded at 768 × 128, with four samples per texel. Regenerate it when surface dimensions or radius change.
