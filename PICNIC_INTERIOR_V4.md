# Lakeside Picnic v4 J9 — browser interior

Source: owner-provided `Lakeside_Picnic_J9_Runtime_Assets.zip`, committed to main 2cd77208. The Vite plugin extracts only seven whitelisted entries and emits versioned runtime assets; no new dependency or startup GLB requests.

Entry: walk to the existing Lakeside Picnic doorway and use Enter shop. The door actions also offer the virtual ice-cream menu. Leave shop or E exits the independent first-person interior. Existing exterior/door geometry is unchanged. The separate scene pauses outdoor actor updates and only renders the shop; the outdoor world remains resident for fast return. Interior mesh, texture and material resources are disposed on exit, cancellation or reset. The stock room is excluded, and fixture collision rectangles are based on supplied model bounds. The J9 cabinet is included in the fixed fixtures; no duplicate freezer is loaded. The vendor uses the existing player rig with a separate apron, no backpack, and limited turning toward customers.

The current flavour service, catalogue, doorway rendering and coverage limits are documented in the [retail audit](docs/evidence/2026-12-03/retail/README.md).

## Cold entry and virtual service

The door uses a 3×2 WebP atlas of six 256-pixel faces captured from the running Waterhead scene at the shop threshold (commit `3079379a`, camera 1.64 m above the existing shop base and 0.45 m out from the frontage). It is not a live weather or traffic feed. Match the background brightness to the weather, keep the existing 3D doorstep for near-field depth, and show the doorstep and sky if the image is unavailable. Load the image only on entry and dispose the texture on exit; none of the exterior is redrawn inside the shop. The atlas stores linear RGB; from Three.js WebGLCubeRenderTarget RGBA faces, use readback row order, swap X faces, mirror each face horizontally, and pack left to right, top to bottom.

The seller uses the detailed selected flavour when it is ready before the serve starts. Otherwise the seller, first-person hand and outdoor character keep the matching procedural scoop for that order, with no pause or model swap mid-handoff.
