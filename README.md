# Emotion-Aware Reaction System

A full-stack emotion detection and reaction suggestion system built with FastAPI backend and React frontend. The system analyzes text for emotions and suggests contextually appropriate emoji reactions using state-of-the-art transformer models.

## Features

### 🧠 Emotion Detection

- **Multi-label emotion classification** using BERT/RoBERTa models
- **28 emotion categories** based on the GoEmotions dataset
- **CPU/GPU support** with automatic device detection
- **Confidence scoring** for each emotion prediction

### 😀 Reaction Suggestions

- **Contextual emoji recommendations** based on detected emotions
- **Intelligent filtering** of inappropriate reactions
- **Customizable reaction sets** for different contexts

### 🔍 Explainable AI

- **SHAP explanations** for model predictions
- **LIME interpretability** for text analysis
- **Visual attention maps** showing important words
- **Feature importance scoring**

### 🚀 Model Management

- **Real-time training** with progress tracking
- **Model versioning** and comparison
- **Performance metrics** and evaluation
- **Easy model switching** between versions

### 💻 User Interface

- **Modern React frontend** with responsive design
- **Dark/light mode** support
- **Real-time predictions** with live feedback
- **Interactive visualizations** for explanations

## Prerequisites

- **Python 3.9+**
- **Node.js 18+**
- **uv package manager** (recommended) or pip
- **CUDA** (optional, for GPU acceleration)

## Quick Start

### 1. Clone and Setup

```bash
git clone <repository-url>
cd emotion
```

### 2. Backend Setup (Python)

Using uv (recommended):

```bash
cd backend
uv sync
```

Or using pip:

```bash
cd backend
pip install -r requirements.txt
```

### 3. Frontend Setup (Node.js)

```bash
cd frontend
npm install
```

### 4. Environment Configuration

Create environment files:

Backend (backend/.env):

```env
PYTHONPATH=.
MODEL_CACHE_DIR=./models
DATA_DIR=../from-kaggle/data
DEVICE=auto
LOG_LEVEL=INFO
API_PORT=8000
```

Frontend (frontend/.env):

```env
VITE_API_URL=http://localhost:8000
```

### 5. Run the Application

Start backend:

```bash
cd backend
uv run uvicorn main:app --reload --port 8000
```

Start frontend:

```bash
cd frontend
npm run dev
```

Visit `http://localhost:5173` to use the application.

## Dataset

This project uses the **GoEmotions dataset** from Google Research, which contains 58,009 Reddit comments labeled with 28 emotion categories.

### Dataset Structure

```
from-kaggle/data/
├── train.tsv          # Training data (43,410 examples)
├── dev.tsv           # Validation data (5,426 examples)
├── test.tsv          # Test data (5,427 examples)
├── emotions.txt      # List of 28 emotion labels
├── ekman_labels.csv  # Ekman emotion mappings
├── sentiment_dict.json # Sentiment classifications
└── full_dataset/     # Original CSV files
```

### Emotion Categories

The system recognizes 28 emotions grouped into categories:

- **Positive**: admiration, amusement, approval, excitement, gratitude, joy, love, optimism, pride, relief
- **Negative**: anger, annoyance, disappointment, disapproval, disgust, embarrassment, fear, grief, sadness
- **Ambiguous**: caring, confusion, curiosity, desire, nervousness, realization, remorse, surprise
- **Neutral**: neutral

## API Documentation

### Emotion Analysis

```http
POST /predict
Content-Type: application/json

{
  "text": "I'm so excited about this new project!",
  "return_explanations": true
}
```

### Model Training

```http
POST /train
Content-Type: application/json

{
  "model_name": "emotion_model_v2",
  "epochs": 3,
  "batch_size": 16,
  "learning_rate": 2e-5
}
```

### Reaction Suggestions

```http
POST /suggest-reactions
Content-Type: application/json

{
  "emotions": {"excitement": 0.9, "joy": 0.7},
  "context": "social_media",
  "max_suggestions": 5
}
```

## Model Architecture

### Base Models

- **BERT-base-uncased**: Default transformer model
- **RoBERTa-base**: Alternative model option
- **Custom classification head**: Multi-label emotion classification

### Training Process

1. **Data preprocessing**: Text cleaning and tokenization
2. **Model fine-tuning**: On GoEmotions dataset
3. **Multi-label classification**: Binary classification per emotion
4. **Validation**: Performance monitoring during training

### Explainability

- **SHAP (SHapley Additive exPlanations)**: Feature importance
- **LIME (Local Interpretable Model-agnostic Explanations)**: Local explanations
- **Attention visualization**: Transformer attention weights

## Development

### Project Structure

```
emotion/
├── backend/                 # FastAPI backend
│   ├── main.py             # FastAPI application
│   ├── routes.py           # API endpoints
│   ├── models/             # ML models
│   │   └── emotion_classifier.py
│   ├── services/           # Business logic
│   │   ├── training_service.py
│   │   ├── prediction_service.py
│   │   └── reaction_service.py
│   └── utils/              # Utilities
├── frontend/               # React frontend
│   ├── src/
│   │   ├── components/     # React components
│   │   ├── services/       # API services
│   │   └── styles/         # CSS styles
│   └── public/
└── from-kaggle/           # Dataset and analysis
    ├── data/              # GoEmotions data
    └── plots/             # Visualizations
```

### Running Tests

Backend tests:

```bash
cd backend
uv run pytest
```

Frontend tests:

```bash
cd frontend
npm test
```

### Adding Custom Emotions

1. Update `emotions.txt` with new emotion labels
2. Retrain the model with new data
3. Update emoji mappings in `reaction_service.py`
4. Refresh the frontend emotion lists

## Performance

### Model Metrics

- **Accuracy**: ~65% (multi-label)
- **F1-Score**: ~0.46 (macro average)
- **Inference Speed**: ~50ms per prediction (CPU)
- **Memory Usage**: ~1.2GB (BERT-base model)

### Optimization

- **Model quantization**: Reduce memory usage
- **Batch processing**: Handle multiple texts
- **Caching**: Store frequent predictions
- **GPU acceleration**: 10x faster training/inference

## Deployment

### Production Setup

1. **Environment variables**:

```bash
export PYTHONPATH=/app/backend
export MODEL_CACHE_DIR=/app/models
export DEVICE=cuda  # or cpu
```

2. **Process management**:

```bash
# Using uvicorn with workers
uvicorn main:app --workers 4 --port 8000

# Using gunicorn
gunicorn main:app -w 4 -k uvicorn.workers.UvicornWorker
```

3. **Frontend build**:

```bash
npm run build
serve -s dist
```

### Docker (Optional)

```dockerfile
# Backend Dockerfile
FROM python:3.9-slim
WORKDIR /app
COPY requirements.txt .
RUN pip install -r requirements.txt
COPY . .
CMD ["uvicorn", "main:app", "--host", "0.0.0.0", "--port", "8000"]
```

## Troubleshooting

### Common Issues

**Model not loading**:

- Check CUDA availability: `torch.cuda.is_available()`
- Verify model files in cache directory
- Ensure sufficient memory (>2GB)

**API connection errors**:

- Confirm backend is running on port 8000
- Check CORS settings for frontend requests
- Verify environment variables

**Slow predictions**:

- Enable GPU acceleration if available
- Reduce batch size for memory constraints
- Consider model quantization

**Training failures**:

- Check dataset file paths
- Verify sufficient disk space
- Monitor memory usage during training

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests for new functionality
5. Submit a pull request

## License

This project is licensed under the MIT License - see the LICENSE file for details.

## Acknowledgments

- **GoEmotions Dataset**: Google Research
- **Transformers Library**: Hugging Face
- **SHAP**: Scott Lundberg and team
- **LIME**: Marco Tulio Ribeiro and team

## Support

For questions and support:

- Open an issue on GitHub
- Check the documentation
- Review the troubleshooting guide

---

Built with ❤️ using FastAPI, React, and PyTorch
