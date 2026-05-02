# outputs 产物目录说明

本目录用于存放 `bert-lora-train` 的训练、评估与导出产物。

当前包含三类内容：

- `saved_model/bert-lora-cvss-model/`：已导出的可部署模型包（当前 `system` 默认 CVSS 模型）
- `checkpoints/`：各实验训练检查点（多数为 LoRA 适配器形态）
- `reports/`：各实验评估报告与可视化文件

## 1. 部署模型目录（bert-lora-cvss-model）

典型文件及作用：

- `model.safetensors`：导出后的主干权重
- `task_heads.pt`：8个 CVSS 向量任务头权重
- `label_map.json`：各向量标签 ID 到标签名映射
- `config.json`：模型结构配置
- `tokenizer.json` / `tokenizer_config.json` / `special_tokens_map.json` / `vocab.txt`：分词器与词表
- `training_meta.json`：训练参数摘要（如 `max_length`、训练配置）
- `export_meta.json`：导出来源与记录信息

主要用途：

- 系统在线推理
- 模型发布与部署

## 2. checkpoints 目录

当前可见实验子目录示例：

- `lora_new_best`

LoRA 实验目录常见文件：

- `adapter_model.safetensors`：LoRA 适配器权重
- `adapter_config.json`：LoRA 配置
- `task_heads.pt`：任务头权重
- `tokenizer*` 与 `vocab.txt`
- `training_meta.json`

主要用途：

- 继续训练或微调
- 对比不同超参数实验
- 重新导出部署模型

## 3. reports 目录

当前实验目录与 `checkpoints` 基本同名对应。

实验目录通常包含：

- `train_history.json` / `train_history.csv`：训练过程日志
- `training_curves.png`：训练曲线图
- `val_metrics.json` / `test_metrics.json`：验证/测试指标
- `val_confusion_matrix_*.png` / `test_confusion_matrix_*.png`：各向量任务混淆矩阵（AV、AC、PR、UI、S、C、I、A）
- `training_meta.json`：该实验元信息

主要用途：

- 实验效果对比
- 报告图表输出
- 回溯训练配置与结果
