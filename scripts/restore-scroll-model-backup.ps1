param(
  [string]$Backup = 'marble-table-working'
)

$projectRoot = (Resolve-Path (Join-Path $PSScriptRoot '..')).Path
$backupRoot = Join-Path $projectRoot "3d models\backups\$Backup"
$publicModels = Join-Path $projectRoot 'public\models'
$modelName = 'decent_scroll_animation_working_optimized.glb'
$cameraName = 'decent_camera_animation.json'
$modelSource = Join-Path $backupRoot $modelName
$cameraSource = Join-Path $backupRoot $cameraName

if (-not (Test-Path -LiteralPath $modelSource) -or -not (Test-Path -LiteralPath $cameraSource)) {
  throw "Backup '$Backup' is missing its model or camera driver."
}

Copy-Item -LiteralPath $modelSource -Destination (Join-Path $publicModels $modelName) -Force
Copy-Item -LiteralPath $cameraSource -Destination (Join-Path $publicModels $cameraName) -Force

Write-Output "Restored scroll model backup: $Backup"
