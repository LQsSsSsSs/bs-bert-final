param(
  [string]$EnvName = "cvss-bert-peft",
  [string]$Config = "training/configs/experiment_fullft_new_control.yaml",
  [string]$RunName = "",
  [switch]$AllowOverwrite
)

$ErrorActionPreference = "Stop"
$env:PYTHONPATH = "training/src"

$extraArgs = @()
if ($RunName) {
  $extraArgs += @("--run-name", $RunName)
}
if ($AllowOverwrite) {
  $extraArgs += "--allow-overwrite"
}

Write-Host "[cvss-v3-vector][fullft] export saved_model..."
conda run --no-capture-output -n $EnvName python -m cvss_bert.training.export_saved_model --config $Config @extraArgs
if ($LASTEXITCODE -ne 0) { throw "[cvss-v3-vector][fullft] export saved_model failed with exit code $LASTEXITCODE" }
Write-Host "[cvss-v3-vector][fullft] export completed."
