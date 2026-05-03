`bert-fullfinetune-train` 文件夹：

- CWE 标签、漏洞描述、CVSS 分数三任务分类全量微调

`bert-lora-train` 文件夹：

- CVSS v3.* 八向量分类 LoRA 微调

`cwe_descriptions` 文件夹：

- top100的CWE标签以及描述信息

训练、评估和保存模型执行命令：

```powershell
全量最优参数：
# 在 CVSS-BERT-Models\bert-fullfinetune-train 目录下执行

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
LoRA 最优参数：
# 在 CVSS-BERT-Models\bert-lora-train 目录下执行

训练：
powershell -ExecutionPolicy Bypass -File scripts/bert_new_lora/train.ps1 -Config training/configs/experiment_lora_new.yaml -UseRecommendedLossWeights

评估：
powershell -ExecutionPolicy Bypass -File scripts/bert_new_lora/eval.ps1 -Config training/configs/experiment_lora_new.yaml -AllowOverwrite

保存模型：
$env:PYTHONPATH='training/src'
python -m cvss_bert.training.export_saved_model `
  --config training/configs/experiment_lora_new.yaml `
  --output-dir training/outputs/saved_model/bert-lora-cvss-model `
  --allow-overwrite
```

## 权重机制说明与公式（LaTeX）

### 1) FULL 全量微调：`-AutoLossWeights`（自动权重学习）

触发方式：

- `scripts/bert_base/train.ps1` 的 `-AutoLossWeights`
- 会传递到训练入口参数 `--auto-loss-weights`

作用范围：

- 仅训练阶段生效（评估阶段会忽略该参数）
- 任务头：`CWE`、`Severity`、`Score`（若启用 score head）

未开启自动权重时，总损失为：

$$
\mathcal{L}
= w_{\mathrm{cwe}}\mathcal{L}_{\mathrm{cwe}}
+ w_{\mathrm{sev}}\mathcal{L}_{\mathrm{sev}}
+ w_{\mathrm{score}}\mathcal{L}_{\mathrm{score}}
$$

开启自动权重后，采用不确定性加权（Kendall 思路），每个任务 $t$ 的加权项为：

$$
\mathcal{L}^{\mathrm{auto}}_t
= \frac{1}{2}e^{-s_t}\mathcal{L}_t + \frac{1}{2}s_t
$$

其中：

- $s_t$ 为可学习参数（代码中的 `log_var`）
- 等效权重为 $e^{-s_t}$

因此总损失为：

$$
\mathcal{L}_{\mathrm{auto}}
= \sum_{t\in\{\mathrm{cwe},\mathrm{sev},\mathrm{score}\}}
\left(\frac{1}{2}e^{-s_t}\mathcal{L}_t + \frac{1}{2}s_t\right)
$$

代码位置：

- `bert-fullfinetune-train/training/src/cvss_bert/model/multitask_model.py`
- `_uncertainty_weighted_loss()` 和 `forward()` 中的 `auto_loss_weights` 分支

### 2) LoRA 八向量微调：`-UseRecommendedLossWeights`（数据驱动推荐权重）

触发方式：

- `scripts/bert_new_lora/train.ps1` 的 `-UseRecommendedLossWeights`
- 会传递为 `--use-recommended-loss-weights`
- 训练程序加载 `data/processed/recommended_loss_weights.json`

说明：

- 推荐权重在数据处理阶段根据训练集标签分布计算
- 用于覆盖配置文件中的 `training.loss_weights`
- 评估脚本不使用该开关

对每个向量任务 $m\in\{\mathrm{AV,AC,PR,UI,S,C,I,A}\}$：

1. 统计训练集该任务各类别频次，取：

$$
n_{\min}=\max(1,\min\,\mathrm{count}),\quad
n_{\max}=\max\,\mathrm{count}
$$

2. 不均衡比：

$$
r_m=\frac{n_{\max}}{n_{\min}}
$$

3. 原始权重（开方并裁剪到 $[1,3]$）：

$$
w_m^{\mathrm{raw}}=\mathrm{clip}\!\left(\sqrt{r_m},1.0,3.0\right)
$$

4. 全任务归一化（均值约为 1）：

$$
\bar{w}=\frac{1}{8}\sum_j w_j^{\mathrm{raw}},\quad
w_m=\mathrm{round}\!\left(\frac{w_m^{\mathrm{raw}}}{\bar{w}},4\right)
$$

最终 $w_m$ 写入：

- `data/processed/recommended_loss_weights.json`

代码位置：

- 计算：`bert-lora-train/training/src/cvss_bert/data/build_dataset.py` 的 `_recommended_task_weights()`
- 加载：`bert-lora-train/training/src/cvss_bert/training/train.py` 的 `_resolve_loss_weights()`

### 3) LoRA 训练中的损失叠加关系（补充）

LoRA 训练中，每个任务先乘静态权重，再可选进入自动不确定性加权：

$$
\tilde{\mathcal{L}}_m = w_m\mathcal{L}_m
$$

- 若未开启 `--auto-loss-weights`：

$$
\mathcal{L}=\sum_m \tilde{\mathcal{L}}_m
$$

- 若开启 `--auto-loss-weights`：

$$
\mathcal{L}=\sum_m\left(e^{-s_m}\tilde{\mathcal{L}}_m+s_m\right)
$$

即：`-UseRecommendedLossWeights` 决定静态 $w_m$，`--auto-loss-weights` 决定是否再学习动态 $s_m$。
