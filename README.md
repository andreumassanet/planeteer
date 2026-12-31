<p align="center">
  <a href="https://planeteer.vercel.app"><img src="media/banner.webp" width="100%" alt="planeteer: a red seaplane beside the Golden Gate Bridge at sunset"></a>
</p>

<p align="center">
  A calm game about flying a small seaplane over the real Earth,<br>
  painted like a 1930s travel poster, with other people in the same sky.
</p>

<p align="center">
  <a href="https://planeteer.vercel.app"><b>Fly now →</b></a><br>
  <sub>In the browser, free, no account. It needs a computer with a keyboard.</sub>
</p>

There are no missions, no scores and nothing to unlock. You dress your plane in the hangar, take off from San Francisco Bay, and go and see how beautiful the world is.

<p><img src="media/hangar.webp" width="100%" alt="The hangar on the waterfront, with one seaplane after another being painted"></p>

## Every region is a poster of its own

Eighteen palettes, each with its own light at dawn, noon, dusk and night. Cross a border and the painting changes.

<p><img src="media/regions-1.webp" width="100%" alt="Three seaplanes over the Sahara, the tulip fields of the Netherlands and the ice of Antarctica"></p>
<p><img src="media/regions-2.webp" width="100%" alt="Three seaplanes over the Serengeti at sunset, a rainbow in the Maldives and the northern lights in Norway"></p>

## The real one

The mountains, coasts, woods, fields and towns are where they are, from satellite data read as you fly. Forty-eight landmarks stand in their places, and you can fly under the Golden Gate.

<p><img src="media/new-york.webp" width="100%" alt="Flying up the Hudson beside the towers of Manhattan at sunset"></p>
<p><img src="media/places.webp" width="100%" alt="Following the Great Wall along its ridge, and landing on the sea below Oia, on Santorini"></p>

It is alive, too: boats, balloons, airships, birds, whales and herds go about their day, and the grass leans when you pass. Clouds drift, showers hang under the great ones, and a low sun across from the rain makes a rainbow.

## Somebody else's sky

Everybody flies over the same planet. Hold `Tab` to see who is up there and where, press `Enter` to talk to them.

<p><img src="media/together.webp" width="100%" alt="Four seaplanes in formation over the temples of Bagan, talking in the chat"></p>

## Print where you have been

`P` prints what you see as a travel poster, upright or wide, in four layouts.

<p><img src="media/posters.webp" width="100%" alt="Seven posters printed by the game: Itsukushima, Turkey, Norway, the Serengeti, the Alps, the Eiffel Tower and Mont-Saint-Michel"></p>

## From the seat

`V` sits you in the cockpit, where the instruments work.

<p><img src="media/cockpit.webp" width="100%" alt="Flying over the Netherlands from inside the cockpit"></p>

`M` opens the map. Click a place to fly there.

<p><img src="media/map.jpg" width="100%" alt="The map of the world, open over western Europe"></p>

## Flying

| | |
|---|---|
| `W` `S` | throttle |
| `A` `D` | turn |
| `I` `K` or numpad `5` `2` | nose down, nose up |
| `J` `L` or numpad `1` `3` | roll, all the way round if held |
| `Shift` | boost |
| `V` | cockpit |
| `M` | map: click a place to fly there |
| `P` | print what you see as a poster |
| `H` | hide everything |
| `Enter` or `T` | say something to everybody |
| `Tab`, held | who is in the sky, and where |
| `O` | settings |
| `Esc` | the menu, and the mouse back |
| `R`, held | back to the hangar |

The mouse looks around, the wheel stands back. Every key can be changed in the settings.

A controller works too, in flight, on the map and in every menu. The game draws the buttons of the one in your hand, Xbox, PlayStation or Nintendo. By the names on an Xbox one:

| | |
|---|---|
| left stick | turn, nose down, nose up |
| right stick | look around; pressed, look ahead again |
| `RT` `LT` | throttle |
| `LB` `RB` | roll; in the settings, turn the page |
| `A` | boost; in a menu, press |
| `B` | back |
| `Y` `X` | cockpit, photo |
| D-pad | up and down stand nearer and farther, left held shows who is in the sky, right hides everything |
| `View` `Menu` | map, menu |

On the map the sticks move it under the cross, the triggers bring it closer, and `A` picks a place, then flies there.

## How it is painted

It is [three.js](https://threejs.org) and WebGL 2, in TypeScript, with no other library at run time and no model, texture or recording: every house, tree, cloud, wave and note of music is made in code.

- **Land.** Six nested squares of map tiles follow the plane, each twice as wide as the last. Relief and land cover are read and combined in a worker, and the planet bends away under the horizon.
- **Colour.** Every surface has three tones: lit, body and a violet shade, with a brushed edge between them. A region's palette and the hour decide them all, and neighbours blend.
- **Finish.** A [Kuwahara filter](https://en.wikipedia.org/wiki/Kuwahara_filter) lays the picture down in dabs, over the tooth of the paper.
- **Music.** Six quiet pieces, played by instruments that are synthesised when the game opens.
- **Company.** A small [Cloudflare Worker](server) passes on where everybody is. If it is away you still fly, alone.

## Running it

```sh
pnpm install
pnpm dev      # the game, on http://localhost:5173
pnpm relay    # the other pilots, on ws://localhost:8787
```

`pnpm build` writes `dist/`; `VITE_SKY_URL` points it at another relay (see `.env.example`). `vercel.json` forwards the land cover, whose host does not answer browsers directly.

`scripts/` holds the bakes behind `public/data`; each says at the top what it needs.

## Credits

Relief from AWS Terrain Tiles, land cover from ESA WorldCover, borders from Natural Earth, towns from GeoNames, lettering in Jost*. The full list is in [CREDITS.md](CREDITS.md).
