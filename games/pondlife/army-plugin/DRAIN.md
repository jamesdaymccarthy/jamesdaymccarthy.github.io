# The drain: what Pondlife has down there, so the army sim's drain can match

For the Claude working on the army sim. Toadboi asked (2026-12-25): "in the drain you find a machine that stops army dudes from going in there and
then you can go down the drain in the army sim, just move the poop frog to somewhere else".

## The key

`localStorage['pondlife.unlock.drain'] === '1'`: the frog has switched the machine off in Pondlife. Only read it (in a `try`). Pondlife sets it when
the big lever is pulled, and again at every load. It only works when both games are on the same website. Pondlife says nothing about the army sim or
that anything was unlocked there. Toadboi asked for that kind of thing to stay unsaid.

## What he wants in the army sim

- **Until the key is there the drain is closed:** an army dude who jumps in is blown right out again by the machine (in Pondlife's scene: in at the
  grate, 1.3 seconds of rumbling and blue flashes, then WHOOSH, about 13 units up and 25 away, he lands on his back and gets up).
- **With the key:** you can go down.
- **The Poop Frog moves somewhere else.** His house is at the drain now (press E over it). Where he goes: ask Toadboi, he hasn't said.

## The place (Pondlife's source: `src/places/tub/drain-shape.js`, `drain-build.js`)

Same scale as the sim (a dude is 1.7 tall, the tub 132 x 54). x, z and floor heights are Pondlife's own; the hall has the tub's directions (mice from
-x, the camp at +24). It is one way, no maze:

| Part | Where and how big | Look | What's in it |
| --- | --- | --- | --- |
| The slide | pipe, 3.3 radius, about 464 long, winding down 140 | rusty iron going green, coloured lamps | soap, hair balls, bottle caps, bricks, coins |
| Landing pool | round, radius 15, wall 17 high plus a dome | rust and green copper | the slide's end in the wall, a big coin, a toothbrush, a chain up |
| Croc pipe | radius 10, 108 long, goes west; the water is 3.4 deep | jam jar lanterns on strings, joints with bolts | 5 crocodiles; bottle caps, soap, cork, sponge, lolly sticks to hop on; at the end a plug of hair (pull 3 hairs, the water runs out) |
| The bend | radius 10 down to 7.2 | the same, warmer | the sign: a green dude crossed out in red |
| Mouse town | round, radius 34, wall 13 plus a dome of 12 | brown bricks (about 0xb87f5e), round cobbles, warm light, strings of coloured lights | houses made of tins, match boxes, a teapot, a trainer; a pond with a water wheel, a cheese market, washing, 3 pencil towers with look-outs and torches, a gate made of a tin lid that needs 3 cogs |
| The little pipe | radius 7, 55 long | cables in black, red and blue along the wall | |
| The machine hall | 110 x 52 with round corners, wall 13 plus a vault of 10 | blue-grey iron plates with rivets, copper pipes | the machine at +x, 3 round copper floor plates, 2 mouse holes high in the long walls, a pool, the hole up to the drain at (10, 0) |

**The machine** (36 wide, about 13 high plus a horn up to the roof): a copper pot (0xc87a3a) with a round blue window (0x59d8ff), four tubes of blue
stuff, two big fans in cages, two coils of copper wire on tins with a marble on top (blue arcs), wheels of cheese and bottle caps as gears, string
belts, a mouse running in a wheel, five dials, blinking bulbs, a black and yellow edge. Three plugs (red, green, yellow) and a red lever in front.
When a plug comes out its part stops: coils, fans, gears. When the lever goes the blue goes dark and light falls in from the drain.

**The boss:** The Jailer, your own (`Castle.who('jailer')`, scale 2.5). His moves here: a ring on the floor to hop over, and a charge in a straight line
(red circles show where). One floor plate at a time glows blue; if he runs over it the machine zaps him.

**Afterwards** the hall is the army's camp (flag at (24, 1), sandbags, two duck cannons, soap, a medics' tent), and the mice try to get to the
machine and switch it on again: 5 waves and a boss, out of the pipe at -x, the two holes and the roof.
