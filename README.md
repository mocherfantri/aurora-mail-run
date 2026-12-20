# aurora-mail-run

[![make.fun bounty](https://make.fun/badge/best-flight-game-20261220-1200.svg)](https://make.fun/bounty/best-flight-game-20261220-1200?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261220-1200)
[![rank](https://make.fun/badge/best-flight-game-20261220-1200/mocherfantri/aurora-mail-run/rank.svg)](https://make.fun/bounty/best-flight-game-20261220-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261220-1200)
[![reward](https://make.fun/badge/best-flight-game-20261220-1200/mocherfantri/aurora-mail-run/reward.svg)](https://make.fun/bounty/best-flight-game-20261220-1200?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261220-1200)

**Aurora Mail Run** — night post by seaplane through an Arctic fjord. Under the
aurora borealis you fly three delivery contracts between snow-capped walls:
thread glowing lantern gates, parachute supply crates onto village rafts, and
finish each run with a gentle touchdown on a buoy-lit water lane.

![Aurora Mail Run cover](screenshots/1-cover.jpg)

## The contracts

1. **Twilight Post** — five wide lantern gates, one supply drop for Skardvik,
   calm air, full tanks.
2. **Aurora Run** — seven gates and two villages, with a steady crosswind
   pushing you toward the east wall.
3. **Storm Mail** — nine narrow gates in gusting storm air on thin fuel.
   Glide if you must; the villages cannot wait for morning.

Finishing a contract unlocks the next and carries your score forward. Dead-centre
gates, bullseye drops, par-time finishes and greaser landings all pay bonus.

## How to run

No build step, no dependencies, no network. Either open `game/index.html`
directly in a desktop browser, or serve it:

```sh
node serve.ts            # http://localhost:8080/
node serve.ts --port 9000
```

## Controls

| Input | Action |
| --- | --- |
| ← / → (or A / D) | Bank left / right (banking turns the plane) |
| ↑ / ↓ | Climb / descend |
| W / S | Throttle up / down |
| Space | Air brake |
| X or right-click | Drop a supply crate |
| Hold mouse | Steer toward the pointer |
| C | Chase view ⇄ cockpit view (lit gauges) |
| P | Pause |
| R | Restart contract |
| M | Sound on/off |
| Enter | Launch / next contract |
| 1–3 | Pick a contract on the title screen |

## How to play

Follow the amber marker and the mission card (top right). Fly **through** the
lantern ring — the closer to dead centre, the bigger the bonus. For a drop,
line up over the pulsing raft target, slow down, and press **X** early: the
crate keeps your forward speed and drifts under its parachute, and accuracy is
scored by distance from the raft centre. You carry one spare crate.

Watch the tapes: speed in knots (left), altitude in feet (right), heading on
the compass tape (top), plus throttle, fuel and hull (bottom left) and a fjord
minimap. Fly too slowly and you stall — nose drops, warning sounds. Run the
tanks dry and you become a glider.

The contract ends on the **water lane** at Lysvik: between the red and green
buoys, wings level, aligned with the lane, slow and gentle. A silk-smooth
arrival earns the greaser bonus; arrive banked, fast or steep and you will
cartwheel, scrape the hull, or worse. A gentle touchdown on open water just
floats — throttle up and take off again.

Sound is fully procedural WebAudio: engine pitch follows the throttle, wind
rises with airspeed, gates chime, crates thud, and a fanfare greets a good
landing. Everything is drawn in original Canvas 2D pseudo-3D — aurora, fjord,
fishing villages, lighthouse and seaplane included.

## Screenshots

Deterministic scenes via `?shot=cover|title|cockpit|landing&seed=7`
(see `shots.json`).

---

Built for the [make.fun](https://make.fun) flight-game bounty. MIT licensed —
see `LICENSE`.
