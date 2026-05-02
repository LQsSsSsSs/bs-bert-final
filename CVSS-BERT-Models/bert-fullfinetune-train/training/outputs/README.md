# outputs 产物目录说明

本目录用于存放 `bert-fullfinetune-train` 的训练、评估与导出产物。

当前包含三类内容：

- `saved_model/bert-base-uncased-new/`：已导出的可部署模型包（当前 `system` 用的 CWE 模型）
- `checkpoints/`：各实验训练得到的检查点
- `reports/`：各实验对应的评估报告和可视化文件

## 1. 部署模型目录（bert-base-uncased-new）

典型文件及作用：

- `model.safetensors`：BERT 主干权重
- `task_heads.pt`：任务头权重（如 CWE、严重度等）
- `label_map.json`：标签 ID 到标签名映射
- `config.json`：模型结构配置
- `tokenizer.json` / `tokenizer_config.json` / `special_tokens_map.json` / `vocab.txt`：分词器与词表
- `training_meta.json`：训练参数摘要（含推理常用参数，如 `max_length`）
- `export_meta.json`：导出记录与来源信息

主要用途：

- 线上/系统推理
- 作为稳定版本进行发布

## 2. checkpoints 目录

当前可见实验子目录示例：

- `fullft_base_best`

实验目录通常包含：

- `model.safetensors`
- `task_heads.pt`
- `config.json`
- `tokenizer*` 与 `vocab.txt`
- `training_meta.json`

主要用途：

- 继续训练
- 离线评估
- 重新导出模型

## 3. reports 目录

当前可见实验子目录示例：

- `base_bert_fullft_best`

实验目录通常包含：

- `train_history.json` / `train_history.csv`：训练过程日志
- `training_curves.png`：训练曲线图
- `val_metrics.json` / `test_metrics.json`：验证/测试指标
- `val_confusion_matrix_*.png` / `test_confusion_matrix_*.png`：混淆矩阵图
- `training_meta.json`：该实验元信息

主要用途：

- 实验效果对比
- 报告与论文图表输出
- 回溯训练配置与结果
