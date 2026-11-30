// ============================================================================
// THE GROUND QUAD — the whole vertex program for a cycling ground.
//
// Eight lines, and they are eight lines on purpose: everything interesting in
// palette animation happens per-PIXEL, so the vertex stage's entire job is to
// put a rectangle where the ground is and hand the fragment stage a
// coordinate. A vertex shader that did more than this would be doing the
// fragment shader's work early and worse.
//
// `vUv` is passed through unchanged. The ground TILES, so the caller scales
// the uv rather than the geometry — a 64x64 ILBM covering a whole plane is
// one quad and one wrap mode, not four thousand quads.
// ============================================================================

varying vec2 vUv;

void main() {
  vUv = uv;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
