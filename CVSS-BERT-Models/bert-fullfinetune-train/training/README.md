# training 目录规范

`training/` 只存放模型训练相关代码与资源，不存放系统前后端代码。

## 目录结构

- `src/cvss_bert/data/`：数据清洗与 `Dataset` 封装
- `src/cvss_bert/model/`：模型结构与 LoRA 注入
- `src/cvss_bert/training/`：训练、评估、对比、导出
- `src/cvss_bert/inference/`：离线推理逻辑
- `configs/`：训练配置
- `bert-pre-trained-model/`：预训练模型资源
- `outputs/`：训练输出（checkpoints/reports/saved_model）

## 边界约束

- 系统层代码统一放到 `system/`（`system/frontend`、`system/backend`）。
- 训练脚本中如果需要复制可视化结果，默认输出到 `system/frontend/public/`。

