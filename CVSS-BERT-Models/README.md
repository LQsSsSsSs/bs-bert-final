`bert-fullfinetune-train`文件夹:

- CWE标签、漏洞描述、CVSS分数三任务分类全量微调



`bert-lora-train`文件夹:

- CVSS v3.* 八向量分类Lora微调



训练和保存模型的执行命令：

```
全量最优参数：
# CVSS-BERT-Models\bert-fullfinetune-train目录下

训练：
powershell -ExecutionPolicy Bypass -File scripts/bert_base/train.ps1 -Config training/configs/experiment_fullfinetune_base.yaml -AutoLossWeights

评估：
powershell -ExecutionPolicy Bypass -File scripts/bert_base/eval.ps1 -Config training/configs/experiment_fullfinetune_base.yaml -AllowOverwrite

保存模型：
$env:PYTHONPATH='training/src'
python -m cvss_bert.training.export_saved_model `
  --config training/configs/experiment_fullfinetune_base.yaml `
  --output-dir training/outputs/saved_model/bert-base-uncased-new `
  --allow-overwrite

-----------------------------------------------------------------------------------------
Lora最优参数：
# CVSS-BERT-Models\bert-lora-train目录下

训练：
powershell -ExecutionPolicy Bypass -File scripts/bert_new_lora/train.ps1 -Config training/configs/experiment_lora_new.yaml -UseRecommendedLossWeights

评估：
powershell -ExecutionPolicy Bypass -File scripts/bert_new_lora/eval.ps1 -Config training/configs/experiment_lora_new.yaml -UseRecommendedLossWeights -AllowOverwrite

保存模型：
$env:PYTHONPATH='training/src'
python -m cvss_bert.training.export_saved_model `
  --config training/configs/experiment_lora_new.yaml `
  --output-dir training/outputs/saved_model/bert-lora-cvss-model `
  --allow-overwrite

```

