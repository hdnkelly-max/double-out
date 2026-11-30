# Room style options (interior)

A style is an alternate FINISHED plate for a stage, rendered from the same camera as the repair plates. It swaps in once every repair job is done (it replaces the finished plate `B` in `tools/plates.py`; the run-down plate and the repair band swaps are unchanged). All item slots (board, cards, trophy, deco, feature, rug, plants, phone) stay where they are; the middle and right of the back wall are kept clear.

- **Paint:** the paint options apply to the default style only. A style carries its own finish, so the paint picker hides while a style is active.
- **Manifest:** `styles.json` → per stage, a list of `{id, label, plate}`. `default` = the stage's own finished plate.
- **Sheet:** `sheets/stage{n}-styles.jpg` (top: empty finished room, bottom: the same furnished set).

## Stage 1 (shack)
| Id | Label | Plate | Look |
|---|---|---|---|
| st_default | Fresh lining | bare/fixed/home_fixed_shack.webp | lined, painted (paint options) |
| st_bach | Kiwi bach | styles/shack_bach.webp | white-washed tongue-and-groove, limed floor, sea-blue window frame |
| st_cave | Garage man cave | styles/shack_cave.webp | charcoal ply, polished concrete floor, black trim |

## Stage 2 (flat)
| Id | Label | Plate | Look |
|---|---|---|---|
| st_default | Patched and painted | bare/fixed/home_fixed_flat.webp | stopped and painted (paint options) |
| st_scandi | Scandi | styles/flat_scandi.webp | r2 (Producer 21:05: r1 too close to the default): bright white walls, pale birch slat feature on the lower back wall with black gaps, black window frame and skirting, pale birch beams and floor |
| st_loft | Industrial loft | styles/flat_loft.webp | exposed brick, dark steel beams, black window frame, dark polished concrete |

A style is the whole finished room: when one is active the plate is the style plate everywhere (floor included), so `tools/plates.py` starts from the style plate instead of band-swapping. Known P2: a small dark wedge in the top-right corner of flat_scandi (alignment fill).

## Stage 3 (villa)
| Id | Label | Plate | Look |
|---|---|---|---|
| st_default | Painted villa | bare/home_bare_villa.webp | cream walls, rimu dado (paint options) |
| st_coastal | Coastal | styles/villa_coastal.webp | sand-white walls, blue-grey dado, whitewashed beams, limed oak floor |

| st_deco | Art deco | styles/villa_deco.webp | ink-blue walls, black lacquer panelling with brass lines, brass picture rail and pendant, walnut floor |

"Heritage green" was rendered and held back: it is almost the bungalow's default room, which would flatten the move up.

## Stage 4 (bungalow)
| Id | Label | Plate | Look |
|---|---|---|---|
| st_default | Heritage green | bare/home_bare_bungalow.webp | deep green walls, white dado (paint options) |
| st_midcentury | Mid-century | styles/bung_midcentury.webp | ochre walls, walnut slat panelling, walnut beams, teak herringbone parquet |
| st_den | Dark den | styles/bung_den.webp | charcoal-navy walls and moulded panels, black ceiling, smoked oak floor |

Sheets: `sheets/stage{2,3,4}-styles.jpg` (furnished, all repair jobs done).

## Stage 5
| Id | Label | Plate | Look |
|---|---|---|---|
| st_default | Barn conversion | bare/home_bare_lifestyle.webp | the stage's own finished room |
| st_farmhouse | Modern farmhouse | styles/life_farmhouse.webp | white board-and-batten, black trusses, black iron window, pale oak floor |
| st_lodge | Stone lodge | styles/life_lodge.webp | dry-stacked schist wall, dark rough-sawn trusses and ceiling, dark oak floor |

## Stage 6
| Id | Label | Plate | Look |
|---|---|---|---|
| st_default | Beach house | bare/home_bare_beach.webp | the stage's own finished room |
| st_coastalwhite | Coastal white | styles/beach_coastal.webp | whitewashed shiplap, white panelling and rafters, bleached oak, rope pendant |
| st_surfshack | Surf shack | styles/beach_surf.webp | ocean-blue boarded wall over teak dado, cedar ceiling, rattan pendant, teak floor |

## Stage 7
| Id | Label | Plate | Look |
|---|---|---|---|
| st_default | Mansion | bare/home_bare_mansion.webp | the stage's own finished room |
| st_gallery | Gallery white | styles/mansion_gallery.webp | white plaster panelling, white coffers, Calacatta marble floor, ivory boucle chair, brass |
| st_midnight | Midnight lacquer | styles/mansion_midnight.webp | navy lacquer panels with chrome trim, checkerboard marble floor, navy velvet chair, black marble bar |
