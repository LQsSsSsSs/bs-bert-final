param(
  [string]$EnvName = "cvss-bert-peft",
  [string]$Config = "training/configs/experiment_fullfinetune_base.yaml",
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

Write-Host "[base-bert] export merged saved_model..."
conda run --no-capture-output -n $EnvName python -m cvss_bert.training.export_saved_model --config $Config @extraArgs
if ($LASTEXITCODE -ne 0) { throw "[base-bert] export saved_model failed with exit code $LASTEXITCODE" }
Write-Host "[base-bert] export completed."
