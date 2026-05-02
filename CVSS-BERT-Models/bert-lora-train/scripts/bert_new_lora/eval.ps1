param(
  [string]$EnvName = "cvss-bert-peft",
  [string]$Config = "training/configs/experiment_lora_new.yaml",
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

Write-Host "[cvss-v3-vector] evaluate val..."
conda run --no-capture-output -n $EnvName python -m cvss_bert.training.evaluate --config $Config --split val @extraArgs
if ($LASTEXITCODE -ne 0) { throw "[cvss-v3-vector] val evaluation failed with exit code $LASTEXITCODE" }
Write-Host "[cvss-v3-vector] evaluate test..."
conda run --no-capture-output -n $EnvName python -m cvss_bert.training.evaluate --config $Config --split test @extraArgs
if ($LASTEXITCODE -ne 0) { throw "[cvss-v3-vector] test evaluation failed with exit code $LASTEXITCODE" }
Write-Host "[cvss-v3-vector] evaluation completed."
