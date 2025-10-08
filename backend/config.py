import os
from pathlib import Path
from typing import Dict, List

class Config:
    """Application configuration settings"""
    
    # Base paths
    BASE_DIR = Path(__file__).parent
    DATA_DIR = BASE_DIR / "data"
    MODELS_DIR = BASE_DIR / "saved_models"
    
    # Server settings
    HOST = os.getenv("HOST", "0.0.0.0")
    PORT = int(os.getenv("PORT", 8000))
    DEBUG = os.getenv("DEBUG", "false").lower() == "true"
    
    # Model settings
    DEFAULT_MODEL_NAME = "bert-base-uncased"
    MAX_SEQUENCE_LENGTH = 128
    BATCH_SIZE = 16
    LEARNING_RATE = 2e-5
    NUM_EPOCHS = 3
    
    # GoEmotions dataset configuration
    EMOTIONS: List[str] = [
        "admiration", "amusement", "anger", "annoyance", "approval", "caring",
        "confusion", "curiosity", "desire", "disappointment", "disapproval",
        "disgust", "embarrassment", "excitement", "fear", "gratitude", "grief",
        "joy", "love", "nervousness", "optimism", "pride", "realization",
        "relief", "remorse", "sadness", "surprise", "neutral"
    ]
    
    # Emotion to Ekman category mapping
    EKMAN_MAPPING: Dict[str, List[str]] = {
        "anger": ["anger", "annoyance", "disapproval"],
        "disgust": ["disgust"],
        "fear": ["fear", "nervousness"],
        "joy": ["joy", "amusement", "approval", "excitement", "gratitude", "love", 
                "optimism", "relief", "pride", "admiration", "desire", "caring"],
        "sadness": ["sadness", "disappointment", "embarrassment", "grief", "remorse"],
        "surprise": ["surprise", "realization", "confusion", "curiosity"]
    }
    
    # Sentiment mapping
    SENTIMENT_MAPPING: Dict[str, List[str]] = {
        "positive": ["amusement", "excitement", "joy", "love", "desire", "optimism", 
                    "caring", "pride", "admiration", "gratitude", "relief", "approval"],
        "negative": ["fear", "nervousness", "remorse", "embarrassment", "disappointment", 
                    "sadness", "grief", "disgust", "anger", "annoyance", "disapproval"],
        "ambiguous": ["realization", "surprise", "curiosity", "confusion"]
    }
    
    # Emoji reaction mappings
    EMOTION_EMOJI_MAPPING: Dict[str, Dict[str, List[str]]] = {
        "positive_emotions": {
            "allowed": ["❤️", "👍", "😊", "🎉", "✨", "😍", "🥰", "💕", "🔥", "👏"],
            "emotions": ["joy", "amusement", "excitement", "love", "admiration", 
                        "gratitude", "pride", "optimism", "caring", "approval"]
        },
        "negative_emotions": {
            "allowed": ["❤️", "🫂", "💙", "💪"],
            "blocked": ["😂", "😆", "🎉", "👍"],
            "emotions": ["sadness", "grief", "disappointment", "fear", "nervousness", 
                        "anger", "disgust", "embarrassment", "remorse"]
        },
        "neutral_emotions": {
            "allowed": ["❤️", "👍", "😊", "🎉", "✨", "😂", "🫂", "💙", "🤔", "💭"],
            "emotions": ["neutral", "surprise", "realization", "curiosity", "confusion"]
        }
    }
    
    # File paths
    TRAIN_FILE = DATA_DIR / "train.tsv"
    DEV_FILE = DATA_DIR / "dev.tsv"
    TEST_FILE = DATA_DIR / "test.tsv"
    EMOTIONS_FILE = DATA_DIR / "emotions.txt"
    
    # CORS settings
    ALLOWED_ORIGINS = [
        "http://localhost:3000",
        "http://localhost:5173",
        "http://127.0.0.1:3000",
        "http://127.0.0.1:5173"
    ]
    
    @classmethod
    def ensure_directories(cls):
        """Ensure required directories exist"""
        cls.MODELS_DIR.mkdir(exist_ok=True)
        cls.DATA_DIR.mkdir(exist_ok=True)

config = Config()