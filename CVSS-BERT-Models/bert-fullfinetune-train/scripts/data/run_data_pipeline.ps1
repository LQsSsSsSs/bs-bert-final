param(
  [string]$EnvName = "cvss-bert-peft",
  [string]$DatasetDir = "data/raw",
  [string]$OutputDir = "data/processed",
  [int]$MaxCweLabels = 100,
  [double]$TrainRatio = 0.8,
  [double]$ValRatio = 0.1,
  [double]$TestRatio = 0.1,
  [int]$SplitSeed = 42,
  [int]$MinDescLen = 5
)

$ErrorActionPreference = "Stop"
$env:PYTHONPATH = "training/src"

if (-not (Test-Path -LiteralPath $DatasetDir)) {
  throw "Dataset directory not found: $DatasetDir"
}

Write-Host "[1/1] Building processed dataset..."
conda run --no-capture-output -n $EnvName python -m cvss_bert.data.build_dataset `
  --dataset-dir $DatasetDir `
  --output-dir $OutputDir `
  --max-cwe-labels $MaxCweLabels `
  --train-ratio $TrainRatio `
  --val-ratio $ValRatio `
  --test-ratio $TestRatio `
  --split-seed $SplitSeed `
  --min-desc-len $MinDescLen

Write-Host "Done: data pipeline finished. Output=$OutputDir"
