# SARGAM — AI Digital Audio Workstation & Music Studio Monorepo

[![License: Apache 2.0](https://img.shields.io/badge/License-Apache_2.0-blue.svg?style=for-the-badge)](LICENSE)
[![React 18](https://img.shields.io/badge/React-18-61DAFB?style=for-the-badge&logo=react)](https://react.dev/)
[![FastAPI](https://img.shields.io/badge/FastAPI-Python-009688?style=for-the-badge&logo=fastapi)](https://fastapi.tiangolo.com/)

**SARGAM** is an NPM-workspaces monorepo and FastAPI studio engineered for AI-assisted music production, multitrack timeline editing, stem separation, arrangement, vocal processing, and mix diagnostics.

---

## Monorepo Architecture

```text
SARGAM/
├── apps/
│   ├── web/                # React 18 + Vite + Zustand DAW Studio Frontend
│   └── api/                # FastAPI Backend (ai, arranger, generation, mix_doctor, music,
│                           #   producer, remix, songmaker, song_doctor, stems, vocals)
└── packages/
    ├── ai-core/            # Shared AI orchestration primitives (@sargam/ai-core)
    ├── audio-core/         # Web Audio scheduling & graph primitives (@sargam/audio-core)
    ├── audio-processing/   # Signal utilities & audio effects
    ├── midi-core/          # MIDI sequencing & note event structures
    ├── project-core/       # DAW project state serialization
    ├── timeline/           # Multitrack timeline engine
    ├── waveform/           # Canvas waveform rendering
    ├── shared-types/       # Cross-package TypeScript contracts
    └── ui/                 # Shared DAW studio UI primitives
```

---

## Running Locally

### 1. Monorepo Web Studio
```bash
npm install
npm run dev
```

### 2. FastAPI Audio & AI Backend
```bash
cd apps/api
pip install -r requirements.txt
uvicorn main:app --reload --port 8000
```

---

## License

Apache License 2.0 — Copyright 2026 Yogesh Kumar. See [LICENSE](LICENSE).
