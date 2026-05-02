param(
  [string]$EnvName = "cvss-bert-peft",
  [string]$Config = "training/configs/experiment_fullfinetune_base.yaml",
  [string]$ProcessedDataDir = "data/processed",
  [string]$RunName = "",
  [switch]$AllowOverwrite,
  [switch]$AutoLossWeights
)

$ErrorActionPreference = "Stop"
$env:PYTHONPATH = "training/src"

$labelMapPath = Join-Path $ProcessedDataDir "label_maps/cwe2id.json"
if (-not (Test-Path -LiteralPath $Config)) {
  throw "[base-bert] config not found: $Config"
}
if (-not (Test-Path -LiteralPath $labelMapPath)) {
  throw "[base-bert] label map not found: $labelMapPath"
}

$alignedConfig = Join-Path ([System.IO.Path]::GetTempPath()) ("cvss_bert_eval_cfg_{0}.yaml" -f ([guid]::NewGuid().ToString("N")))
$alignScriptPath = Join-Path ([System.IO.Path]::GetTempPath()) ("cvss_bert_align_cfg_{0}.py" -f ([guid]::NewGuid().ToString("N")))
$alignScript = @'
import json
import sys
from pathlib import Path
import yaml

cfg_path = Path(sys.argv[1])
label_map_path = Path(sys.argv[2])
out_path = Path(sys.argv[3])
processed_dir = Path(sys.argv[4])

with cfg_path.open("r", encoding="utf-8") as f:
    cfg = yaml.safe_load(f)
with label_map_path.open("r", encoding="utf-8") as f:
    label_map = json.load(f)

num_cwe_labels = len(label_map)
cfg.setdefault("data", {})["num_cwe_labels"] = int(num_cwe_labels)
cfg.setdefault("paths", {})["processed_data_dir"] = str(processed_dir).replace("\\", "/")
cfg["paths"]["label_map_dir"] = str(processed_dir / "label_maps").replace("\\", "/")

out_path.parent.mkdir(parents=True, exist_ok=True)
with out_path.open("w", encoding="utf-8") as f:
    yaml.safe_dump(cfg, f, sort_keys=False, allow_unicode=True)

print(f"[base-bert] aligned config: num_cwe_labels={num_cwe_labels}, processed_data_dir={processed_dir}")
'@
Set-Content -LiteralPath $alignScriptPath -Value $alignScript -Encoding UTF8
conda run --no-capture-output -n $EnvName python $alignScriptPath $Config $labelMapPath $alignedConfig $ProcessedDataDir
if ($LASTEXITCODE -ne 0) { throw "[base-bert] failed to align config with processed label map." }

$extraArgs = @()
if ($RunName) {
  $extraArgs += @("--run-name", $RunName)
}
if ($AllowOverwrite) {
  $extraArgs += "--allow-overwrite"
}
if ($AutoLossWeights) {
  Write-Host "[base-bert] note: -AutoLossWeights is a training-only option; ignored during evaluation."
}

try {
  Write-Host "[base-bert] evaluate val..."
  conda run --no-capture-output -n $EnvName python -m cvss_bert.training.evaluate --config $alignedConfig --split val @extraArgs
  if ($LASTEXITCODE -ne 0) { throw "[base-bert] val evaluation failed with exit code $LASTEXITCODE" }
  Write-Host "[base-bert] evaluate test..."
  conda run --no-capture-output -n $EnvName python -m cvss_bert.training.evaluate --config $alignedConfig --split test @extraArgs
  if ($LASTEXITCODE -ne 0) { throw "[base-bert] test evaluation failed with exit code $LASTEXITCODE" }
  Write-Host "[base-bert] evaluation completed."
}
finally {
  Remove-Item -LiteralPath $alignedConfig -ErrorAction SilentlyContinue
  Remove-Item -LiteralPath $alignScriptPath -ErrorAction SilentlyContinue
}
