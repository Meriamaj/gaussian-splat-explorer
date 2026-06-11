# Gaussian Splat Explorer

## Overview

Gaussian Splat Explorer is a standalone personal side project for exploring local Gaussian Splatting files in the browser. It uses Vue, Three.js, and SparkJS to provide a small viewer with upload, render controls, camera interaction, and basic runtime statistics.

This is a prototype viewer architecture, not a production application or a research contribution. It is a standalone personal project.

## Features

- Local file loading in the browser
- SparkJS-based Gaussian Splat rendering for supported files
- Three.js fallback for ordinary PLY point clouds
- Orbit camera controls
- Camera reset and fullscreen controls
- Point size, opacity, background, grid, orientation, and quality controls
- Basic viewer statistics: FPS, average FPS, min/max FPS, frame time, DPR, file size, load time, renderer type

## Why I Built This

I built this project to explore browser-based 3D visualization around Gaussian Splatting, point clouds, and WebGL rendering constraints. The goal is to keep the architecture readable while leaving clear places to extend real dataset loading and viewer behavior.

## Technical Stack

- Vue 3
- Vite
- Three.js
- SparkJS (`@sparkjsdev/spark`)
- Three.js `PLYLoader` for ordinary PLY fallback

## Supported Formats

The upload control accepts:

- `.spz`
- `.splat`
- `.ksplat`
- `.ply`

SparkJS is used for Gaussian Splat files when the file format is compatible. Files are read locally through the browser `File` API; they are not uploaded to a server.

## Important Note About `.ply`

`.ply` is an ambiguous extension. Some `.ply` files contain Gaussian Splat data, while many others are ordinary point clouds or meshes.

This project first tries to load `.ply` files through SparkJS as Gaussian Splat data. If SparkJS cannot decode the file as a splat, the viewer falls back to Three.js `PLYLoader` and displays it as an ordinary point cloud. In that fallback mode, it is not rendering real Gaussian splats.

## How It Works

1. The user selects a local `.spz`, `.splat`, `.ksplat`, or `.ply` file.
2. The viewer reads the file in the browser.
3. SparkJS attempts to create a `SplatMesh`.
4. If a `.ply` cannot be decoded as splat data, Three.js parses it as an ordinary PLY point cloud.
5. The viewer normalizes the fallback point cloud, applies render controls, and updates basic stats.

The FPS panel is useful as lightweight viewer telemetry while interacting with a model. It is not a scientific benchmark.

## Run Locally

```bash
npm install
npm run dev
```

Open the local Vite URL printed in the terminal.

## Build

```bash
npm run build
```

## Project Structure

```text
src/
  App.vue
  main.js
  style.css
  projects/
    gaussian-splat-explorer/
      GaussianSplatExplorer.vue
      SplatControls.vue
      SplatStatsPanel.vue
      SplatViewer.vue
      datasets.js
      three/
        cameraUtils.js
        performanceStats.js
        pointCloudFallback.js
        pointCloudMaterial.js
        renderingConstants.js
docs/
  screenshots/
    .gitkeep
```

## Technical Decisions

- Keep the app client-only so local files stay in the browser.
- Use SparkJS for compatible Gaussian Splat rendering instead of pretending to implement a splat renderer from scratch.
- Keep the ordinary PLY fallback separate from splat rendering so the UI can label the mode honestly.
- Normalize fallback point clouds to make different local files easier to inspect.
- Use simple deterministic point sampling in fallback mode to keep interaction responsive.
- Keep render constants in one file so camera, material, and renderer settings are easier to tune.

## Limitations

- WebXR is not implemented.
- The project does not include hosted sample datasets.
- The `.ply` fallback is a point-cloud renderer, not Gaussian Splat rendering.
- Large files can still be slow or memory-heavy in the browser.
- The stats panel is a lightweight runtime indicator, not a benchmark suite.
- SparkJS compatibility depends on the exact file encoding.

## Possible Improvements

- Add tested public sample datasets with clear licenses.
- Add drag-and-drop multi-file handling for datasets with companion files.
- Add screenshot export.
- Add better loading progress for large local files.
- Add persistent viewer presets.
- Add a dedicated benchmark mode with controlled measurements.
- Add WebXR only after implementing and testing it properly.

## Screenshots

Screenshots can be added under:

```text
docs/screenshots/
```

Suggested first screenshot:

```text
docs/screenshots/gaussian-splat-explorer-viewer.png
```
