# Robots from Pondlife: a plug-in for THE ULTIMATE 3D ARMY DUDE WAR SIM

For the Claude working on the army sim. Toadboi asked: "make it so the robots you make are new robots that you can buy in the army sim".
In Pondlife he builds robots from 109 parts. This plug-in sells them in the Tech Lab of Bob, and they fight like Bob's other robots.

## Put it in

Copy **`pondlife-robots.js`** (one file, about 165 KB, no other files needed) and load it **after all of the game's own code**. Pick one:

- a tag right before `</body>`, after the game's `<script>`: `<script src="pondlife-robots.js"></script>`
- or paste the whole file as the last source file (inside the game's script, or in a `<script>` of its own after it).

It must be a classic script (not `type="module"`), because it uses the game's top-level names (`Tech`, `Grindle`, `BotKit`...). Nothing in the game
has to be changed. When it starts it checks everything it needs. If something is missing it writes one `console.warn` ("not switched on,
the army sim has no (or a different) ...") and does nothing. If you rename or rewrite one of the things below, look for that line.

## What it hooks

| What | How |
| --- | --- |
| Bob's robot code | one system `Pond` on `Object.create(Grindle)`, wired with `BotKit.reg` (so: update, targets, reset, tow, H orders, save and restore, bay, unstuck). It uses `Grindle.chassis`, `driveTo`, `face`, `move`, `chargeAt`, `unpack`, `tow`, `order`, `grindPile` and `BotKit.garage` |
| The shop | wraps `UI.techLabPanel`, puts its own section at the top of `#pbody` |
| The Garage | wraps `UI.hqPanel`, adds cards under the `garage` tab |
| Counting | wraps `Tech.restore`: a robot that is neither out nor in the Garage goes back into the Garage |
| Order booth | wraps `Bay.boothOrder` |
| Fight Yard | adds its lists to `FightYard.sysAux`, wraps `FightYard.kinds` (each robot is its own fighter) |

It does not touch the mouse look, enemies, bosses, missions, rare events, or any other robot. No new PointLights. The only new global is
`window.PondRobots` (for tests). The robots' `TY` is `pond`, their `KEY` is `pondbots`.

**The Lavaf rule:** Toadboi's rule is that when a new robot is added, the Lavaf gets its power too. These robots are made by the player and
have no fixed power, so the plug-in does **not** do that. Ask him if he wants something for it.

## What is saved

- `localStorage['pondlife.robots.v1']`: written by Pondlife, only read here. `{ v: 1, r: [{ id: '1.0', d: design }] }`, a design is `{ n: name, b: body, f: finish, p: parts }`. It only works when both games are on the same website.
- In the army dude's own save (`SAVE.chars[..]`): `pondRobots` (yours: `{ id, slot, d: own copy of the design, own, n: in the Garage }`), `pondCodes` (pasted codes), `pondbots` and `pondbotsOwned` (counts for BotKit), `deployed.pond`, `roboOrders.pond`.
- There is no code to copy or paste: Toadboi didn't want one (2026-12-25). Pondlife also never tells the player that robots go to the army sim. (`PondRobots.paste` is still there, for tests only.)

## Good to know

- Bought once, it stays, even if he changes or deletes it in Pondlife. If he changed it, the shop offers an update for part of the price (a new name or metal is free). If it is destroyed, Bob builds it again for half the price. You can have 1 to 3 of each (dear ones 1), and 8 out at once.
- The price comes from the parts, from about 1,500 up to 24,000 coins with supplies and scrap. All weapons together do at most about 330 damage a second (before leaps and trails), and armor is at most 1,700.
- Online the host is in charge, like Bob's other robots: a player who isn't the host can't send them out (they get a message), and nothing about them is sent to the others, so players without the plug-in are fine.
- Found on the way, not changed: (1) the three.js r128 fallback in `boot()` can't start the game, `CapsuleGeometry` isn't in r128; (2) a robot of Bob's whose battery dies less than 1 step outside the edge of the Charging Bay stays there: `Bay.onBay` says it is on the bay, so the Tesla Grab leaves it, but `chargeAt` says it isn't.

## Test it

It was tested with three.js r128 (plus a stand-in for `CapsuleGeometry`) and r187, because r149, the one the game loads, could not be downloaded here.
**So look at it once in the real game with r149**: the robots' colors, the pictures in the shop, and one fight. Real online play with two computers was not tested either.

1. In the console: `localStorage.setItem('pondlife.robots.v1', JSON.stringify({ v: 1, r: [5, 12, 19].map((n, i) => ({ id: '1.' + i, d: PondRobots.kit().byoSurprise(n) })) }))` puts three random robots there. (This replaces what Pondlife wrote, until Pondlife is opened again.)
2. Open the Tech Lab of Bob, buy one, deploy it from the Garage, and try Hunt, Follow and Charge with H.
3. Without the plug-in's data (a fresh browser) the shop shows nothing extra.

## Make it again

The file is generated. In Pondlife's source: change `army-plugin/army-side.js` (everything about the army sim: the `AS` table says what each
part does and costs) or Pondlife's own parts, then run `python3 tools/army-plugin.py`. It stops if a new part has no line in `AS`.
`python3 tools/army-plugin.py --check` says if the file is up to date.
