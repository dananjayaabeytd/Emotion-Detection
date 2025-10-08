# Quick Setup Guide

## Prerequisites

1. Install uv: `pip install uv` or `curl -LsSf https://astral.sh/uv/install.sh | sh`
2. Install Node.js 18+ from https://nodejs.org
3. (Optional) Install CUDA for GPU acceleration

## Setup Steps

### 1. Backend Setup

```bash
cd backend
cp .env.example .env
uv sync
```

### 2. Frontend Setup

```bash
cd frontend
cp .env.example .env
npm install
```

### 3. Run Application

Terminal 1 (Backend):

```bash
cd backend
uv run uvicorn main:app --reload --port 8000
```

Terminal 2 (Frontend):

```bash
cd frontend
npm run dev
```

### 4. Access Application

Open http://localhost:5173 in your browser

## First Time Usage

1. Go to "Model Management" tab
2. Click "Train New Model" to train on GoEmotions data
3. Wait for training to complete (~10-30 minutes)
4. Use "Emotion Analyzer" tab to analyze text
5. Check "Explanation" tab for model insights

## Troubleshooting

- If backend fails to start, check Python version (3.9+ required)
- If training is slow, ensure GPU is available or reduce batch size
- If frontend won't load, check if backend is running on port 8000
