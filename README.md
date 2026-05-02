<h1 align="center">BERT-PEFT</h1>

<div align="center">

<p><strong>🔎 面向漏洞描述文本的 CVSS 多任务预测系统</strong></p>
<p>🧩 数据处理 · 模型训练 · 在线推理 · 训练任务管理</p>

![Python](https://img.shields.io/badge/Python-3.10%2B-3776AB?logo=python&logoColor=white)
![FastAPI](https://img.shields.io/badge/FastAPI-Backend-009688?logo=fastapi&logoColor=white)
![Vue](https://img.shields.io/badge/Vue-3-42B883?logo=vuedotjs&logoColor=white)
![MySQL](https://img.shields.io/badge/MySQL-8.0-4479A1?logo=mysql&logoColor=white)
![LoRA](https://img.shields.io/badge/Training-LoRA-orange)

</div>


## 🧭 项目速览

| 维度 | 内容 |
| --- | --- |
| 研究题目 | 基于 BERT 的漏洞描述自动分类与严重性预测 |
| 默认方案 | 单基底 LoRA 微调（bert-base-uncased-cve） |
| 服务形态 | FastAPI 后端 + Vue 3 前端 + MySQL 日志 |
| 复现范围 | 数据下载、清洗、训练、评估、上线验证 |

## ✨ 项目亮点

- 🏗️ 双层架构：模型层（训练/评估）+ 系统层（服务/前端）解耦
- ⚙️ 训练方案：基于 CVE 专项预训练模型的单基底 LoRA 微调，聚焦漏洞语义理解
- 🎨 UI 优化：系统层前端界面进行了深度优化，提供更直观的数据大盘与训练监控
- 🚀 工程化复现：从 NVD 拉取到重训上线均可按命令复现
- 📊 系统化运营：支持预测历史、训练状态与配置化管理
- 🛡️ 预测稳健性：低质量/异常文本优先回退 `CWE-OTHER`，降低误命中具体 CWE

## 🗂️ 目录导航

- [1. 项目结构](#1-项目结构)
- [2. 技术栈](#2-技术栈)
- [3. 环境要求](#3-环境要求)
- [4. 三分钟快速启动（推理演示）](#4-三分钟快速启动推理演示)
- [5. 完整复现流程（从数据到重训）](#5-完整复现流程从数据到重训)
- [6. 常用 API](#6-常用-api)
- [7. 预测稳健性与回退策略](#7-预测稳健性与回退策略)
- [8. 常见问题（FAQ）](#8-常见问题faq)
- [9. 参考文档](#9-参考文档)

## 1. 📁 项目结构

```text
bs-bert-final/
├─ requirements.txt
├─ docs/                              # 项目全局文档（如进度汇报等）
├─ CVSS-BERT-Model/                   # 模型训练与数据处理
│  ├─ configs/                        # 训练配置文件
│  ├─ data/                           # 处理后的数据集与状态
│  ├─ data_processing/                # 数据清洗与预处理脚本
│  ├─ docs/                           # 模型层专属文档
│  ├─ model_training/                 # 训练工作流（双基座训练、评估）
│  ├─ nvd-datasets/                   # NVD 原始数据下载目录
│  └─ bert-classifier/                # 预训练基座与微调产物
│     ├─ bert-base-multilingual-cased/# 预训练基座：多语言 (已弃用)
│     ├─ bert-base-uncased-cve/       # 预训练基座：CVE 专项 (当前唯一基座)
│     └─ profiles/lora/               # 默认单基底 LoRA 产物目录
└─ CVSS-BERT-System/                  # 系统服务
   ├─ main.py                         # 后端启动入口
   ├─ predictor_service.py            # 推理服务封装
   ├─ .env.example                    # 环境变量模板
   ├─ sql/init_bert_logs.sql          # 数据库初始化脚本
   ├─ docs/                           # 系统层架构与运行规范文档
   ├─ app/                            # FastAPI 后端（路由、服务、数据库模型）
   └─ frontend/                       # Vue 3 前端界面（Vite + Element Plus）
```

## 2. 🛠️ 技术栈

| 层级 | 技术 |
| --- | --- |
| 模型训练 | PyTorch, Transformers, PEFT(LoRA), scikit-learn |
| 数据处理 | pandas, NVD 2.0 JSON ZIP |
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

> 适用于“先跑起来看效果”：直接使用仓库已有 LoRA 产物。

### Step 1. 🔧 配置系统环境变量

```bash
cd CVSS-BERT-System
copy .env.example .env
```

至少确认以下键：

- `DATABASE_URL=mysql+pymysql://username:password@127.0.0.1:3306/bert_system?charset=utf8mb4`
- `DEFAULT_TRAINING_METHOD=lora`
- `ENABLED_TRAINING_METHODS=lora`
- `TRAINING_CONDA_ENV=cvss-bert-peft`
- `NVD_DIR=../CVSS-BERT-Model/nvd-datasets`

与 CWE 预测稳健性相关的关键参数（建议先用默认值）：

- `CWE_MIN_TEXT_TOKENS=8`
- `CWE_MIN_ALPHA_RATIO=0.35`
- `CWE_MIN_UNIQUE_TOKEN_RATIO=0.45`
- `CWE_MIN_CLASSIFIER_SCORE=0.18`
- `CWE_MIN_RETRIEVAL_SIMILARITY=0.10`
- `CWE_MIN_ACCEPTANCE_SCORE=0.33`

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

前端地址: http://127.0.0.1:5173

### Step 5. ✅ 最小验证

```bash
curl http://127.0.0.1:8000/api/health
curl http://127.0.0.1:8000/api/profiles
curl -X POST http://127.0.0.1:8000/api/predict \
  -H "Content-Type: application/json" \
  -d "{\"description\":\"A remote attacker can execute arbitrary code due to input validation failure.\",\"training_method\":\"lora\"}"

# 异常/噪声文本验证（预期更容易回退为 CWE-OTHER）
curl -X POST http://127.0.0.1:8000/api/predict \
  -H "Content-Type: application/json" \
  -d "{\"description\":\"@@@### 12345 qqqq zzzz lorem ipsum ???\",\"training_method\":\"lora\"}"
```

## 5. 🧬 完整复现流程（从数据到重训）

> 适用于“论文/实验复现”与“重新训练新模型”。

### 5.1 📥 下载 NVD 2.0 数据

```bash
cd CVSS-BERT-Model
conda activate cvss-bert-peft
python nvd-datasets/fetch_nvdcve_dataset.py --start-year 2015 --end-year 2025
```

默认输出目录：`CVSS-BERT-Model/nvd-datasets/`

### 5.2 🧹 清洗数据并生成训练集 CSV

```bash
python data_processing/process_data.py \
  --nvd-dir nvd-datasets \
  --start-year 2015 \
  --end-year 2025 \
  --output data/nvd_cvss_data.csv
```

### 5.3 🏋️ 训练单基底 LoRA 模型

```bash
python -m model_training.train_model \
  --config configs/lora.yaml \
  --data-path data/nvd_cvss_data.csv \
  --profile-dir bert-classifier/profiles/lora
```

关键产物：

- `CVSS-BERT-Model/bert-classifier/profiles/lora/metadata.json`
- `CVSS-BERT-Model/bert-classifier/profiles/lora/training_history.json`
- `CVSS-BERT-Model/bert-classifier/profiles/lora/cwe_prototypes.pt`
- `CVSS-BERT-Model/bert-classifier/profiles/lora/model_state.pt`
- `CVSS-BERT-Model/bert-classifier/profiles/lora/tokenizer/`

### 5.4 📈 评估模型

```bash
python -m model_training.evaluate \
  --config configs/lora.yaml \
  --profile-dir bert-classifier/profiles/lora \
  --data-path data/nvd_cvss_data.csv
```

评估结果文件：`CVSS-BERT-Model/bert-classifier/profiles/lora/evaluation.json`

### 5.5 🔄 系统层加载新产物

系统默认读取：

- `training_method = lora`
- `profile_dir = CVSS-BERT-Model/bert-classifier/profiles/lora`

沿用默认目录时，重启后端即可自动预热默认 predictor。

### 5.6 📦 手动下载预训练基座

训练前需要先把 `CVSS-BERT-Model/bert-classifier` 下的基座目录准备好，仓库默认不跟踪这些预训练权重文件。

当前系统仅需下载 CVE 专项基座：
- `CVSS-BERT-Model/bert-classifier/bert-base-uncased-cve/`
  - 来源：<https://huggingface.co/sushanrai/CVE_BERT_DMSV>

建议做法是直接从 Hugging Face 下载对应模型文件后，解压或同步到上述目录中，确保训练脚本能够读取到本地基座模型路径。若目录为空，LoRA 训练和评估流程将无法正常启动。

## 6. 🌐 常用 API

| 方法 | 路径 | 说明 |
| --- | --- | --- |
| GET | `/api/health` | 服务健康状态 |
| GET | `/api/profiles` | 可用训练方案与默认方案 |
| POST | `/api/predict` | 漏洞描述推理 |
| GET | `/api/profile-scores` | 训练指标总览 |
| GET | `/api/training/datasets` | 训练数据列表 |
| POST | `/api/training/datasets/process` | 处理选中数据包 |
| POST | `/api/training/jobs` | 发起训练任务 |
| GET | `/api/training/jobs/current` | 当前训练任务状态 |
| POST | `/api/training/jobs/{job_id}/stop` | 停止训练任务 |

`/api/predict` 返回中与 CWE 相关的关键字段：

- `cwe.label`: 当前主预测 CWE（低置信度时可能回退为 `CWE-OTHER`）
- `cwe_top3`: 候选 CWE 列表
- `cwe_debug`: 调试信息（接受分数、文本质量门控、是否 rejected）

建议：生产环境默认保留 `cwe_debug`，便于排查“为何回退 OTHER”或“为何命中具体类”。

## 7. 🛡️ 预测稳健性与回退策略

系统层预测使用“分类器 + 检索 + 支持度 + 文本质量”联合门控，避免异常文本被误判为具体 CWE。

### 7.1 回退机制

当样本触发以下任意条件时，主标签将回退为 `CWE-OTHER`：

- 文本质量不足（如 token 过少）
- 综合接受分数低于阈值
- 分类与检索信号都偏弱

### 7.2 默认门槛（来自 `CVSS-BERT-System/.env.example`）

- `CWE_MIN_TEXT_TOKENS=8`
- `CWE_MIN_ALPHA_RATIO=0.35`
- `CWE_MIN_UNIQUE_TOKEN_RATIO=0.45`
- `CWE_MIN_CLASSIFIER_SCORE=0.18`
- `CWE_MIN_RETRIEVAL_SIMILARITY=0.10`
- `CWE_MIN_ACCEPTANCE_SCORE=0.33`

### 7.3 调参建议

- 想减少误命中：优先提高 `CWE_MIN_TEXT_TOKENS` 或 `CWE_MIN_ACCEPTANCE_SCORE`
- 想减少过度回退：适度降低 `CWE_MIN_TEXT_TOKENS`，并观察 `cwe_debug.rejected` 占比
- 每次调参后，至少使用“正常漏洞描述 + 噪声文本 + 极短文本”三类样本做回归

## 8. 🧭 常见问题（FAQ）

### Q1. 启动时报 DATABASE_URL 未配置

检查 `CVSS-BERT-System/.env` 是否存在，并确认 `DATABASE_URL` 可连通 MySQL。

### Q2. 前端无法访问后端

- 确认后端在 `8000` 端口正常运行
- 确认前端 Vite 代理为 `/api -> http://localhost:8000`
- 打开 http://127.0.0.1:8000/docs 验证后端

### Q3. 训练显存不足或训练速度慢

优先调整 `CVSS-BERT-Model/configs/lora.yaml`：

- `per_device_train_batch_size`
- `gradient_accumulation_steps`
- `max_length`
- `num_train_epochs`

### Q4. Windows 下量化依赖报错

本仓库默认 LoRA 路径可在 Windows 运行，且 `requirements.txt` 已对 Windows 条件排除 `bitsandbytes`。

## 9. 📚 参考文档

- `CVSS-BERT-Model/docs/模型层训练说明.md`
- `CVSS-BERT-System/docs/系统层运行说明.md`
- `CVSS-BERT-System/docs/系统层架构规范.md`
