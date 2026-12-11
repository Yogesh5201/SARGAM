# SARGAM Architecture

## Overview
SARGAM is built using a monorepo structure with `npm` workspaces. It separates core domain logic from the React UI to ensure performance and maintainability.

## Packages
- `@sargam/shared-types`: Universal TS interfaces (Project, Track, Clip).
- `@sargam/audio-core`: Web Audio API wrapper. Manages AudioContext, routing, and playback independently of React.
- `@sargam/project-core`: Project persistence via IndexedDB (idb).
- `@sargam/waveform`: Canvas-based waveform rendering.
- `@sargam/timeline`: Pure math functions for time-to-pixel conversions.

## State Management
- `Zustand` is used for the global UI state and syncs with `project-core` for persistence.
- Audio execution is managed imperatively through `@sargam/audio-core` rather than tying Web Audio Nodes to React component lifecycles.

## Future Expansion
The architecture is designed to support:
- DSP Processors (Pitch Correction, EQ) by chaining AudioNodes in the `audio-core` routing layer.
- AI Generation by extending the UI and creating independent packages that interact with the backend API or external services.
- Real-time multitrack by allocating AudioBufferSourceNodes on demand rather than keeping them active.
