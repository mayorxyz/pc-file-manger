# DiskPilot Front End

Calm, precise Windows desktop utility UI built with React, TypeScript, Vite, Tailwind CSS, React Router, Zustand, and `@tanstack/react-virtual`.

No backend or real OS operations are executed in this build. All data lives under `src/mock/` and is accessed exclusively through async functions in `src/api/` so you can swap in Tauri 2 `invoke` calls without modifying UI components.

## Keyboard Shortcuts
- `Ctrl+K`: Open command palette
- `Alt+Left`: Navigate back
- `Ctrl+Shift+D`: Toggle dev state panel (Normal / Loading / Empty / Error)
- `/__kit`: Preview design system components

## Swapping Mocks for Tauri 2 `invoke`
Replace each function body in `src/api/<domain>.ts` with an `invoke` call:

```ts
import { invoke } from '@tauri-apps/api/core';

export const storageApi = {
  getDrives: () => invoke<DriveInfo[]>('get_drives'),
  getFolderTree: () => invoke<FolderSummary>('get_folder_tree'),
};
```
