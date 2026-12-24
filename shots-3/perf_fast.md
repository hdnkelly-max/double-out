| fast (7e33313) | measured | budget | |
|---|---|---|---|
| first paint | 0.2 s |  |  |
| title can be tapped | 18.1 s |  |  |
| bytes to the title | 4901 KB |  |  |
| requests to the title | 46  |  |  |
| longest main-thread block before the title | 6630 ms |  |  |
| main-thread blocks before the title, total | 15 s |  |  |
| script compile | 0 s |  |  |
| title to hub, pictures in | 4.2 s |  |  |
| bytes for the hub | 2392 KB |  |  |
| Play to first throw | 23.4 s |  |  |
| bytes for the first match | 1076 KB |  |  |
| longest block, hub to first throw | 3180 ms |  |  |
| result closed to hub again | 0.1 s |  |  |
| next start (practice) to first throw | 33.3 s |  |  |
| bytes between matches | 7235 KB |  |  |
| repeat open, title can be tapped | 20.3 s |  |  |
| bytes on a repeat open | 701 KB |  |  |
| missing files | 4  |  |  |
| page errors | 0  |  |  |

Main-thread work to the title, ms (4x slower CPU): {"FunctionCall":2100,"V8.CompileCode":337,"ParseHTML":485,"EvaluateScript":7038,"v8.compile":22,"UpdateLayoutTree":569,"Layout":210,"Paint":43,"v8.parseOnBackground":5434,"v8.parseOnBackgroundParsing":9121,"v8.parseOnBackgroundWaiting":5120,"ParseAuthorStyleSheet":83}

To the title by type: html 87 KB in 1, images 502 KB in 10, fonts 108 KB in 8, css 162 KB in 3, js 1302 KB in 18, other 98 KB in 3, models 2642 KB in 3

First match by type: images 91 KB in 1, audio 985 KB in 27

After the match: the hub stayed up (the fresh page waits for the next start)

Between matches by type: audio 2860 KB in 104, images 1742 KB in 23, missing 0 KB in 40, other 99 KB in 4, models 2171 KB in 2, html 87 KB in 1, css 59 KB in 1, js 217 KB in 2

Missing: 127.0.0.1/assets/.s3/assets/ui/bg_pub.webp, 127.0.0.1/assets/ui/s3/assets/ui/th_backroom.webp, 127.0.0.1/assets/ui/s3/assets/ui/bg_pub.webp, 127.0.0.1/assets/ui/s3/assets/ui/th_local.webp
