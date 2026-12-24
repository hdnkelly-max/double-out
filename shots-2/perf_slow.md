| slow (7e33313) | measured | budget | |
|---|---|---|---|
| first paint | 0.4 s |  |  |
| title can be tapped | 21 s |  |  |
| bytes to the title | 5099 KB |  |  |
| requests to the title | 47  |  |  |
| longest main-thread block before the title | 4454 ms |  |  |
| main-thread blocks before the title, total | 10.9 s |  |  |
| script compile | 0 s |  |  |
| title to hub, pictures in | 6.7 s |  |  |
| bytes for the hub | 5001 KB |  |  |
| Play to first throw | 20.3 s |  |  |
| bytes for the first match | 2344 KB |  |  |
| longest block, hub to first throw | 2230 ms |  |  |
| result closed to hub again | 0.1 s |  |  |
| next start (practice) to first throw | 30.3 s |  |  |
| bytes between matches | 13587 KB |  |  |
| repeat open, title can be tapped | 12.6 s |  |  |
| bytes on a repeat open | 185 KB |  |  |
| missing files | 4  |  |  |
| page errors | 0  |  |  |

Main-thread work to the title, ms (4x slower CPU): {"FunctionCall":1704,"V8.CompileCode":332,"ParseHTML":363,"EvaluateScript":4774,"v8.compile":18,"UpdateLayoutTree":639,"Layout":258,"Paint":167,"v8.parseOnBackground":34673,"v8.parseOnBackgroundParsing":57232,"v8.parseOnBackgroundWaiting":34457,"ParseAuthorStyleSheet":76}

To the title by type: html 87 KB in 1, images 502 KB in 10, fonts 108 KB in 8, css 162 KB in 3, js 1500 KB in 19, other 98 KB in 3, models 2642 KB in 3

First match by type: audio 1015 KB in 35, images 27 KB in 1, models 1302 KB in 1

After the match: the hub stayed up (the fresh page waits for the next start)

Between matches by type: audio 2727 KB in 81, images 1653 KB in 21, missing 0 KB in 26, other 99 KB in 4, html 87 KB in 1, models 8745 KB in 7, css 59 KB in 1, js 217 KB in 2

Missing: 127.0.0.1/assets/.s3/assets/ui/bg_pub.webp, 127.0.0.1/assets/ui/s3/assets/ui/th_backroom.webp, 127.0.0.1/assets/ui/s3/assets/ui/bg_pub.webp, 127.0.0.1/assets/ui/s3/assets/ui/th_local.webp
