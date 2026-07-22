Marble Table Working Backup

This is the known-good scrolling scene restored on 2026-07-17.

Files

`decent_scroll_animation_working_optimized.glb` - optimized visible scene with the marble table and background.
`decent_camera_animation.json` - the matching 391-keyframe camera path and tooltip anchor positions.
`../../Decent scroll animation camera source.glb` - unoptimized source used to regenerate this backup.

Active Runtime Paths

`/models/decent_scroll_animation_working_optimized.glb`
`/models/decent_camera_animation.json`

Restore it with:

```powershell
powershell -ExecutionPolicy Bypass -File scripts/restore-scroll-model-backup.ps1
```

The script copies the GLB and camera JSON into `public/models/` using the active filenames. `MachineExplorer3D.tsx` already points to those runtime paths.
