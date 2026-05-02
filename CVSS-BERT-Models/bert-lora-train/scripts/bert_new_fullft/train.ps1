param(
  [string]$EnvName = "cvss-bert-peft",
  [string]$Config = "training/configs/experiment_fullft_new_control.yaml",
  [string]$RunName = "",
  [switch]$AllowOverwrite,
  [switch]$AutoLossWeights,
  [switch]$UseRecommendedLossWeights,
  [string]$RecommendedLossWeightsFile = ""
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
if ($AutoLossWeights) {
  $extraArgs += "--auto-loss-weights"
}
if ($UseRecommendedLossWeights) {
  $extraArgs += "--use-recommended-loss-weights"
}
if ($RecommendedLossWeightsFile) {
  $extraArgs += @("--recommended-loss-weights-file", $RecommendedLossWeightsFile)
}

Write-Host "[cvss-v3-vector][fullft] train..."
conda run --no-capture-output -n $EnvName python -m cvss_bert.training.train --config $Config @extraArgs
if ($LASTEXITCODE -ne 0) { throw "[cvss-v3-vector][fullft] training failed with exit code $LASTEXITCODE" }
Write-Host "[cvss-v3-vector][fullft] training completed."
