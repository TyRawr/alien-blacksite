# BLACKSITE

The initial browser prototype renders a static Babylon.js scene.
Use Node.js 24 with npm and a WebGL-capable browser.

## Local development

```sh
npm ci
npm run dev
```

Open the local URL printed by Vite. Check for an orange cube resting on
a blue-gray plane and inspect the browser console for unexpected errors.
Stop the server with Ctrl+C.

## Validation

- `npm test` runs the scene test using Vitest and Babylon's NullEngine.
- `npm run build` checks strict TypeScript and builds the app into `dist/`.
