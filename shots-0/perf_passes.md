| passes (0e1313c) | measured | budget | |
|---|---|---|---|
| the new board is up | 1  |  |  |
| the governor steps down when frames are slow | 1  |  |  |
| no step during a pull | 1  |  |  |
| the readout shows | 1  |  |  |
| a match frame, times the live one | 1.3  | 1.2 | OVER |
| missing files | 0  |  |  |
| page errors | 0  |  |  |

live canvas 585x1266, quality step -

now canvas 877x1899, quality step 1

governor (time ms, step, pulling): [[5659,1,false],[25132,2,false],[31542,3,false]]; readout: "2 fps now   2 this match\n100% slow   longest 1367 ms   step 3 (2 moves)\n682x1477   25 draws   3.8 ms code"

| | ms a frame | draws | frames in 9 s |
|---|---|---|---|
| live as shipped, 9 s free run |  |  | 18 |
| live as shipped | 524.6 | 98 |  |
| live nothing drawn in 3D, 9 s free run |  |  | 535 |
| live canvas at 2 | 800 | 98 |  |
| now as shipped, 9 s free run |  |  | 14 |
| now as shipped | 679.8 | 28 |  |
| now nothing drawn in 3D, 9 s free run |  |  | 467 |
| now 24 shadow taps everywhere | 674.2 | 28 |  |
| now shadows every frame | 686.4 | 29 |  |
| now pane at full sharpness | 845.1 | 28 |  |
| now no edge smoothing in the pane | 675 | 28 |  |
| now glow on | 679.3 | 31 |  |
| now no final pass | 816.5 | 27 |  |
| now no board | 451 | 24 |  |
| now no board5 surround | 662.5 | 27 |  |
| now no board5 steel | 647.3 | 27 |  |
| now no board5 print | 676.4 | 27 |  |
| now no board5 face | 360.4 | 27 |  |
| now no lkBack | 599.4 | 27 |  |
| now canvas at 3 | 946.2 | 28 |  |
| now canvas at 2.5 | 759 | 28 |  |
| now canvas at 2 | 603 | 28 |  |
| now canvas at 1.75 | 539 | 28 |  |
| now canvas at 1.5 | 461 | 28 |  |
| now canvas at 1.5, 9 s free run |  |  | 21 |

Console warnings: 7x now Failed to load resource: net::ERR_CONNECTION_REFUSED | 3x live [.WebGL-0x5d4000c8e00]GL Driver Message (OpenGL, Performance, GL_CLOSE_PATH_NV, High): GPU stall due to ReadPixels | 2x live Service Worker registration blocked by Playwright | 2x now Service Worker registration blocked by Playwright | 2x governor Failed to load resource: net::ERR_CONNECTION_REFUSED | 1x live [.WebGL-0x5d4000c8e00]GL Driver Message (OpenGL, Performance, GL_CLOSE_PATH_NV, High): GPU stall due to ReadPixels (this message will no longer repeat) | 1x live Failed to load resource: net::ERR_CONNECTION_REFUSED | 1x governor Service Worker registration blocked by Playwright
