# 2048

The 2048 puzzle game, built with React and TypeScript. **[Play it](https://apomelitos.github.io/2048-typescript)**

- Board sizes 4×4, 5×5 and 6×6, Undo, and a saved best score
- Move tiles with the arrow keys, by swiping, or with hand gestures through the webcam ([MediaPipe](https://ai.google.dev/edge/mediapipe/solutions/vision/hand_landmarker))

## Development

Needs Node 24 (see `.nvmrc`).

```sh
npm install
npm run dev        # start the dev server
npm run build      # production build into dist/
npm run typecheck  # TypeScript
npm run lint       # Biome lint; `npm run format` formats the code
```

Every push to `main` is deployed to GitHub Pages.
