STREET CLASH 3D
===============

A playable mobile-first 3D arcade fighting prototype.

RUN
---
1. Keep index.html, style.css and game.js in the same folder.
2. Open the folder through a local web server or static hosting (GitHub Pages / Netlify).
3. Internet is required for the Three.js module loaded from jsDelivr.
4. Open on Android Chrome and rotate to landscape for the best experience.

CONTROLS
--------
Left virtual joystick: move in all directions.
PUNCH / KICK: close-range attacks.
BLOCK: reduce incoming damage.
SPECIAL: stronger attack; consumes stamina and has a cooldown.

GAMEPLAY
--------
Enemy AI approaches, guards periodically and attacks at close range.
Win by reducing the rival's health to zero, or by having more health when the timer ends.
Use FIGHT AGAIN to restart.

TECH NOTES
----------
The scene and fighters are procedurally built from Three.js geometry. This avoids large model downloads and keeps the prototype lightweight. The visuals are stylized 3D arcade graphics, not photorealistic scanned characters or a full commercial-game asset pipeline. For best mobile performance, shadows and pixel ratio are capped.
