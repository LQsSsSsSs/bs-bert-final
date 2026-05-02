param(
  [string]$EnvName = "cvss-bert-peft",
  [string]$DatasetDir = "data/raw",
  [string]$OutputDir = "data/processed",
  [double]$TrainRatio = 0.8,
  [double]$ValRatio = 0.1,
  [double]$TestRatio = 0.1,
  [int]$SplitSeed = 42,
  [int]$MinDescLen = 30,
  [string]$SplitMode = "time_stratified",
  [string]$TimeValCutoff = "2023-01-01",
  [string]$TimeTestCutoff = "2024-01-01",
  [string]$FallbackMetrics = "AV,AC,PR,UI",
  [int]$MinComboSize = 20,
  [string]$BadCasesFilename = "bad_cases.csv",
  [switch]$KeepTemplateDescriptions,
  [switch]$KeepInconsistentVectors
)

$ErrorActionPreference = "Stop"
$env:PYTHONPATH = "training/src"

if (-not (Test-Path -LiteralPath $DatasetDir)) {
  throw "Dataset directory not found: $DatasetDir"
}

$extraArgs = @(
  "--split-mode", $SplitMode,
  "--time-val-cutoff", $TimeValCutoff,
  "--time-test-cutoff", $TimeTestCutoff,
  "--fallback-metrics", $FallbackMetrics,
  "--min-combo-size", $MinComboSize,
  "--bad-cases-filename", $BadCasesFilename
)

if ($KeepTemplateDescriptions) {
  $extraArgs += "--no-filter-template-descriptions"
}
else {
  $extraArgs += "--filter-template-descriptions"
}

if ($KeepInconsistentVectors) {
  $extraArgs += "--no-drop-inconsistent-vectors"
}
else {
  $extraArgs += "--drop-inconsistent-vectors"
}

Write-Host "[1/1] Building processed CVSS V3 vector dataset..."
conda run --no-capture-output -n $EnvName python -m cvss_bert.data.build_dataset `
  --dataset-dir $DatasetDir `
  --output-dir $OutputDir `
  --train-ratio $TrainRatio `
  --val-ratio $ValRatio `
  --test-ratio $TestRatio `
  --split-seed $SplitSeed `
  --min-desc-len $MinDescLen `
  @extraArgs

if ($LASTEXITCODE -ne 0) { throw "Data pipeline failed with exit code $LASTEXITCODE" }
Write-Host "Done: data pipeline finished. Output=$OutputDir"
