<h1 align="center">BERT-PEFT</h1>

<div align="center">

<p><strong>🔎 面向漏洞描述的 CVSS 多任务预测系统</strong></p>
<p>🧩 数据处理 · 模型训练 · 在线推理 · 训练任务管理</p>

![Python](https://img.shields.io/badge/Python-3.10%2B-3776AB?logo=python&logoColor=white)
![FastAPI](https://img.shields.io/badge/FastAPI-Backend-009688?logo=fastapi&logoColor=white)
![Vue](https://img.shields.io/badge/Vue-3-42B883?logo=vuedotjs&logoColor=white)
![MySQL](https://img.shields.io/badge/MySQL-8.0-4479A1?logo=mysql&logoColor=white)
![Training](https://img.shields.io/badge/Training-FULL%20%2B%20LoRA-orange)

</div>


## 🧭 项目速览

| 维度 | 内容 |
| --- | --- |
| 研究题目 | 基于 BERT 的漏洞描述分类与严重性预测 |
| 模型层方案 | FULL 全量三任务微调 + LoRA 八向量微调 |
| 预测形态 | 系统层双模型联合预测（FULL + LoRA） |
| 服务形态 | FastAPI 后端 + Vue 3 前端 + MySQL 日志 |

## ✨ 项目亮点

- 🏗️ 双层架构：模型层（训练/评估）与系统层（服务/前端）解耦
- ⚙️ 双方案训练：FULL 与 LoRA 流程严格独立（数据、YAML、训练、评估、保存）
- 🔁 双模型推理：FULL 负责 CWE/严重性/分数头，LoRA 负责 CVSS 八向量
- 📊 可观测性：提供评分总览、训练轨迹、历史记录与训练任务管理
- 🚀 工程化复现：核心流程均可脚本化执行

## 🗂️ 目录导航

- [1. 项目结构](#1-项目结构)
- [2. 技术栈](#2-技术栈)
- [3. 环境要求](#3-环境要求)
- [4. 三分钟快速启动（推理演示）](#4-三分钟快速启动推理演示)
- [5. 完整复现流程（双训练方案）](#5-完整复现流程双训练方案)
- [6. 常用 API](#6-常用-api)
- [7. 系统预测流程](#7-系统预测流程)
- [8. 常见问题（FAQ）](#8-常见问题faq)
- [9. 参考文档](#9-参考文档)

## 1. 📁 项目结构

```text
bs-bert-v4/
├─ requirements.txt
├─ CVSS-BERT-Models/                  # 新模型层
│  ├─ README.md
│  ├─ cwe_descriptions/               # CWE 离线知识库（官方名称/描述/参考链接）
│  │  └─ cwe_official_descriptions.json
│  ├─ bert-fullfinetune-train/        # FULL 三任务训练方案
│  │  ├─ data/
│  │  ├─ scripts/
│  │  └─ training/
│  └─ bert-lora-train/                # LoRA 八向量训练方案
│     ├─ data/
│     ├─ scripts/
│     └─ training/
└─ CVSS-BERT-System/                  # 系统层
   ├─ main.py                         # 后端启动入口
   ├─ predictor_service.py            # 推理服务封装
   ├─ .env                            # 环境变量
   ├─ sql/init_bert_logs.sql          # 数据库初始化脚本
   ├─ app/                            # FastAPI 后端（路由、服务、数据库模型）
   └─ frontend/                       # Vue 3 前端界面（Vite + Element Plus）
```

## 2. 🛠️ 技术栈

| 层级 | 技术 |
| --- | --- |
| 模型训练 | PyTorch, Transformers, PEFT(LoRA), scikit-learn |
| 数据处理 | pandas, NVD/CVE JSON ZIP |
| 后端服务 | FastAPI, SQLAlchemy, Pydantic, Uvicorn |
| 前端界面 | Vue 3, Vite, Element Plus, ECharts |
| 数据存储 | MySQL 8.0 |

## 3. 🧰 环境要求

- OS: Windows / Linux / macOS
- Python: 3.10 或 3.11
- Conda: 推荐使用独立环境 `cvss-bert-peft`
- Node.js: 20.x（用于前端）
- MySQL: 8.0

在仓库根目录执行一次性安装：

```bash
conda create -n cvss-bert-peft python=3.10 -y
conda activate cvss-bert-peft
pip install -r requirements.txt
conda install -n cvss-bert-peft -c conda-forge nodejs=20 -y
```

说明：

- `requirements.txt` 已固定 `numpy==1.26.4`
- Windows 平台条件排除了 `bitsandbytes`
- 前端包通过 `npm` 安装

## 4. ⚡ 三分钟快速启动（推理演示）

> 用于快速验证：直接使用模型层已导出的 `saved_model` 产物。

### Step 1. 🔧 配置系统环境变量

在 `CVSS-BERT-System/.env` 中确认以下配置：

- `DATABASE_URL=mysql+pymysql://username:password@127.0.0.1:3306/bert_system?charset=utf8mb4`
- `DEFAULT_MODEL_VERSION=v4`
- `DEFAULT_TRAINING_METHOD=lora`
- `ENABLED_TRAINING_METHODS=lora,full`
- `TRAINING_CONDA_ENV=cvss-bert-peft`
- `NVD_DIR=../CVSS-BERT-Models/bert-lora-train/data/raw`
- `FULL_SAVED_MODEL_DIR=../CVSS-BERT-Models/bert-fullfinetune-train/training/outputs/saved_model/bert-base-uncased-top100`
- `LORA_SAVED_MODEL_DIR=../CVSS-BERT-Models/bert-lora-train/training/outputs/saved_model/bert-lora-cvss-model`

### Step 2. 🗃️ 初始化数据库

```bash
mysql -u root -p < CVSS-BERT-System/sql/init_bert_logs.sql
```

### Step 3. 🧠 启动后端

```bash
cd CVSS-BERT-System
conda activate cvss-bert-peft
python main.py
```

- 健康检查: http://127.0.0.1:8000/api/health
- OpenAPI: http://127.0.0.1:8000/docs

### Step 4. 🎨 启动前端

新开一个终端：

```bash
cd CVSS-BERT-System/frontend
npm install
npm run dev
```

前端地址：http://127.0.0.1:5173

### Step 5. ✅ 最小验证

```bash
curl http://127.0.0.1:8000/api/health
curl http://127.0.0.1:8000/api/profiles
curl -X POST http://127.0.0.1:8000/api/predict \
  -H "Content-Type: application/json" \
  -d "{\"description\":\"A remote attacker can execute arbitrary code due to input validation failure.\",\"training_method\":\"lora\"}"
```

## 5. 🧬 完整复现流程（双训练方案）

> 适用于论文复现与重新训练。

### 5.1 FULL 全量三任务微调（独立流程）

在 `CVSS-BERT-Models/bert-fullfinetune-train` 目录执行：

```bash
# 1) 数据处理
powershell -ExecutionPolicy Bypass -File scripts/data/run_data_pipeline.ps1

# 2) 修改配置
# training/configs/experiment_fullfinetune_base.yaml

# 3) 训练
powershell -ExecutionPolicy Bypass -File scripts/bert_base/train.ps1 -Config training/configs/experiment_fullfinetune_base.yaml -AutoLossWeights

# 4) 评估
powershell -ExecutionPolicy Bypass -File scripts/bert_base/eval.ps1 -Config training/configs/experiment_fullfinetune_base.yaml -AllowOverwrite

# 5) 保存模型
$env:PYTHONPATH='training/src'
python -m cvss_bert.training.export_saved_model `
  --config training/configs/experiment_fullfinetune_base.yaml `
  --output-dir training/outputs/saved_model/bert-base-uncased-new `
  --allow-overwrite
```

模型产物目录：

- `CVSS-BERT-Models/bert-fullfinetune-train/training/outputs/saved_model/bert-base-uncased-new`

### 5.2 LoRA 八向量微调（独立流程）

在 `CVSS-BERT-Models/bert-lora-train` 目录执行：

```bash
# 1) 数据处理
powershell -ExecutionPolicy Bypass -File scripts/data/run_data_pipeline.ps1

# 2) 修改配置
# training/configs/experiment_lora_new.yaml

# 3) 训练
powershell -ExecutionPolicy Bypass -File scripts/bert_new_lora/train.ps1 -Config training/configs/experiment_lora_new.yaml -UseRecommendedLossWeights

# 4) 评估
powershell -ExecutionPolicy Bypass -File scripts/bert_new_lora/eval.ps1 -Config training/configs/experiment_lora_new.yaml -UseRecommendedLossWeights -AllowOverwrite

# 5) 保存模型
$env:PYTHONPATH='training/src'
python -m cvss_bert.training.export_saved_model `
  --config training/configs/experiment_lora_new.yaml `
  --output-dir training/outputs/saved_model/bert-lora-cvss-model `
  --allow-overwrite
```

模型产物目录：

- `CVSS-BERT-Models/bert-lora-train/training/outputs/saved_model/bert-lora-cvss-model`

### 5.3 当前数据处理默认参数（以脚本为准）

- FULL 默认：`MaxCweLabels=100`、`MinDescLen=5`
- LoRA 默认：`MinDescLen=30`，且默认开启模板描述过滤与向量一致性过滤
- 详细参数以各自 `scripts/data/run_data_pipeline.ps1` 为准

### 5.4 CWE 离线说明文档

`CVSS-BERT-Models/cwe_descriptions/cwe_official_descriptions.json` 提供 CWE 官方离线资料，供系统层在预测结果与历史记录展示时补充可读信息。

- 数据来源：MITRE CWE 官方站点（含版本元信息）
- 核心字段：`cwe_id`、`name`、`official_description`、`source_url`
- 使用位置：系统层预测服务根据 CWE 标签读取对应名称、描述与参考链接
- 典型用途：当预测结果为 `CWE-OTHER` 时，仍可基于候选 CWE 标签补充可解释参考信息

## 6. 🌐 常用 API

| 方法 | 路径 | 说明 |
| --- | --- | --- |
| GET | `/api/health` | 服务健康状态 |
| GET | `/api/profiles` | 可用训练方案与默认方案 |
| POST | `/api/predict` | 漏洞描述推理 |
| POST | `/api/predict/{analysis_id}/stop` | 停止当前分析 |
| GET | `/api/profile-scores` | 两套方案评分总览 |
| GET | `/api/history` | 预测历史 |
| GET | `/api/training/schemes` | 训练方案配置 |
| GET | `/api/training/datasets` | 训练数据列表 |
| POST | `/api/training/datasets/process` | 执行数据处理 |
| POST | `/api/training/jobs` | 发起训练/评估/导出任务 |
| GET | `/api/training/jobs/current` | 当前训练任务状态 |
| POST | `/api/training/jobs/{job_id}/stop` | 停止训练任务 |

## 7. 🔄 系统预测流程

系统层当前采用“双模型联合预测”：

1. 输入漏洞描述后执行文本规范化与可选翻译
2. FULL 预测 CWE TopK、严重性与可选分数头
3. LoRA 预测 CVSS v3.* 八向量（AV/AC/PR/UI/S/C/I/A）
4. 组装 CVSS Vector 并融合输出 `vector/base_score/severity/cwe`
5. 写入历史并返回 `cwe_debug`（含模型路径与时延等信息）
6. 结合 `CVSS-BERT-Models/cwe_descriptions/cwe_official_descriptions.json` 回填 CWE 名称、官方描述与链接

## 8. 🧭 常见问题（FAQ）

### Q1. 启动时报 DATABASE_URL 未配置

确认 `CVSS-BERT-System/.env` 存在，且 `DATABASE_URL` 可连通 MySQL。

### Q2. 前端无法访问后端

- 确认后端在 `8000` 端口正常运行
- 确认前端 Vite 代理为 `/api -> http://localhost:8000`
- 打开 http://127.0.0.1:8000/docs 验证后端

### Q3. 模型层训练启动命令在哪看

- 命令清单：`CVSS-BERT-Models/README.md`
- 训练任务执行逻辑：`CVSS-BERT-System/app/services/training_manager.py`

### Q4. 为什么页面切换后会重复加载总览数据

系统层前端已引入总览缓存（TTL=60s），60 秒内同页不重复请求评分数据。

## 9. 📚 参考文档

- `CVSS-BERT-Models/README.md`
- `CVSS-BERT-Models/cwe_descriptions/cwe_official_descriptions.json`
- `CVSS-BERT-System/app/services/training_manager.py`
- `CVSS-BERT-System/app/services/vulnerability_predictor.py`
- `CVSS-BERT-System/app/api/routes.py`
