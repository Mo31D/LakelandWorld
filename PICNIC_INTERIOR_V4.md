# Lakeside Picnic v4 J9 — browser interior

Source: owner-provided `Lakeside_Picnic_J9_Runtime_Assets.zip`, committed to main 2cd77208. The Vite plugin extracts only seven whitelisted entries and emits versioned runtime assets; no new dependency or startup GLB requests.

Entry: walk to the existing Lakeside Picnic doorway and use Enter shop. The door actions also offer the virtual ice-cream menu. Leave shop or E exits the independent first-person interior. Existing exterior/door geometry is unchanged. The separate scene pauses outdoor actor updates and only renders the shop; the outdoor world remains resident for fast return. Interior mesh, texture and material resources are disposed on exit, cancellation or reset. The stock room is excluded, and fixture collision rectangles are based on supplied model bounds. The J9 cabinet is included in the fixed fixtures; no duplicate freezer is loaded. The vendor uses the existing player rig with a separate apron, no backpack, and limited turning toward customers.

The current flavour service, catalogue, doorway rendering and coverage limits are documented in the [retail audit](docs/evidence/2026-12-03/retail/README.md).
