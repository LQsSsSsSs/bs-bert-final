param(
  [string]$EnvName = "cvss-bert-peft",
  [string]$Config = "training/configs/experiment_fullft_new_control.yaml",
  [string]$RunName = "",
  [switch]$AllowOverwrite,
  [switch]$UseRecommendedLossWeights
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
if ($UseRecommendedLossWeights) {
  Write-Host "[cvss-v3-vector][fullft] note: -UseRecommendedLossWeights is ignored in evaluation."
}

Write-Host "[cvss-v3-vector][fullft] evaluate val..."
conda run --no-capture-output -n $EnvName python -m cvss_bert.training.evaluate --config $Config --split val @extraArgs
if ($LASTEXITCODE -ne 0) { throw "[cvss-v3-vector][fullft] val evaluation failed with exit code $LASTEXITCODE" }
Write-Host "[cvss-v3-vector][fullft] evaluate test..."
conda run --no-capture-output -n $EnvName python -m cvss_bert.training.evaluate --config $Config --split test @extraArgs
if ($LASTEXITCODE -ne 0) { throw "[cvss-v3-vector][fullft] test evaluation failed with exit code $LASTEXITCODE" }
Write-Host "[cvss-v3-vector][fullft] evaluation completed."
