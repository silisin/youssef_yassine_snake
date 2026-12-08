# Snake (Canvas)

A classic Snake game built with **HTML, CSS and vanilla JavaScript** (no frameworks), using the Canvas API. Steer the snake, eat the food, grow longer, and avoid the walls and your own tail.

## Main features
- Arrow keys / WASD control, plus swipe gestures and on-screen buttons on mobile
- The snake grows when it eats; game over on collision with a wall or with itself
- Gold bonus food worth +5 points that disappears after a few moves
- Three levels (Easy, Normal, Hard) and a speed that increases with the score
- Optional wrap-around walls mode
- Best score saved with `localStorage` for each mode
- Pause / resume, game over screen, CSS animations, responsive layout

## Live demo
👉 https://YOUR_USERNAME.github.io/nom_prenom_snake/

## Project structure
```
index.html   -> page structure
style.css    -> design, layout, animations
script.js    -> game logic, Canvas drawing, localStorage
README.md    -> documentation
```

## New things I explored
- **Canvas API**: drawing a grid, rounded rectangles, circles and a diamond shape with `getContext("2d")`.
- **Game loop**: using `requestAnimationFrame` with a time check so the snake moves at a steady speed while the animation stays smooth.
- **Keyboard events**: reading `keydown`, using `preventDefault()` so the arrow keys don't scroll the page.
- **Touch events**: detecting swipes with `touchstart` and `touchend`.
- **localStorage**: saving and loading the best score, with one key per mode.
- **CSS**: variables (`:root`), keyframe animations (shake, pop), and a media query for touch devices.

## Difficulties encountered
- The snake could turn 180° into itself when two keys were pressed quickly, which caused an instant game over.
- The page scrolled up and down when pressing the arrow keys.
- The snake died when moving into the cell its tail was leaving, which is not a real collision.
- Pressing Space after changing the level re-triggered the dropdown instead of pausing.
- The canvas was too big on small phone screens.

## Solutions applied
- I added an **input queue** that checks each new direction against the last queued one and ignores reversals.
- I called `e.preventDefault()` in the `keydown` handler for the game keys.
- I checked collisions against the snake **without its last segment** when it is not eating, since the tail moves away.
- I called `blur()` on the control after a change so the keyboard goes back to the game.
- I used `width: 100%` and `aspect-ratio: 1` in CSS so the canvas scales while keeping its internal 480x480 resolution.
- For each problem I searched MDN Web Docs, tested in the browser, and used `console.log` and the DevTools console to debug.
