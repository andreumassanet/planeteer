# planeteer

A calm game about flying a small seaplane over the real Earth, painted like a 1930s travel poster, with other people in the same sky.

The relief, the woods, the fields, the towns and the coasts are the real ones. Every region is a poster of its own: cross a border and the painting changes. There are no missions, no scores and nothing to unlock. You dress your plane in the hangar, take off from the bay, fly, land on any water, and look.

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

The mouse looks around, the wheel stands back. Every key can be changed in the settings. It needs a computer with a keyboard and WebGL 2.

## Running it

```sh
pnpm install
pnpm dev      # the game, on http://localhost:5173
pnpm relay    # the other pilots, on ws://localhost:8787
```

Without the relay you fly alone. `pnpm build` writes `dist/`; `VITE_SKY_URL` tells it where the relay lives (see `.env.example`). `vercel.json` forwards the land cover, whose host does not answer browsers directly.

`scripts/` holds the bakes behind `public/data`; each says at the top what it needs. The sources are in [CREDITS.md](CREDITS.md).
