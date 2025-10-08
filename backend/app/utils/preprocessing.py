import re
import string
from typing import List, Tuple, Dict, Any
import torch
from transformers import AutoTokenizer
import pandas as pd
import numpy as np
from pathlib import Path
import logging

class TextPreprocessor:
    """Text preprocessing utilities for emotion analysis"""
    
    def __init__(self, model_name: str = "bert-base-uncased", max_length: int = 128):
        self.model_name = model_name
        self.max_length = max_length
        self.tokenizer = None
        self.logger = logging.getLogger(__name__)
        
        # Initialize tokenizer
        self._init_tokenizer()
    
    def _init_tokenizer(self):
        """Initialize the tokenizer"""
        try:
            self.tokenizer = AutoTokenizer.from_pretrained(self.model_name)
            self.logger.info(f"Tokenizer initialized: {self.model_name}")
        except Exception as e:
            self.logger.error(f"Failed to initialize tokenizer: {e}")
            raise
    
    def clean_text(self, text: str) -> str:
        """Clean and normalize text"""
        if not isinstance(text, str):
            text = str(text)
        
        # Remove URLs
        text = re.sub(r'http\S+|www.\S+|https\S+', '[URL]', text, flags=re.MULTILINE)
        
        # Replace mentions with [USER]
        text = re.sub(r'@\w+', '[USER]', text)
        
        # Replace Reddit-style usernames
        text = re.sub(r'u/\w+', '[USER]', text)
        text = re.sub(r'r/\w+', '[SUBREDDIT]', text)
        
        # Replace masked names with [NAME] (common in GoEmotions)
        text = re.sub(r'\[NAME\]', '[NAME]', text)
        
        # Remove excessive whitespace
        text = re.sub(r'\s+', ' ', text)
        
        # Remove leading/trailing whitespace
        text = text.strip()
        
        return text
    
    def tokenize_text(self, text: str, return_tensors: str = "pt") -> Dict[str, torch.Tensor]:
        """Tokenize text using the model's tokenizer"""
        cleaned_text = self.clean_text(text)
        
        encoded = self.tokenizer(
            cleaned_text,
            add_special_tokens=True,
            max_length=self.max_length,
            padding="max_length",
            truncation=True,
            return_attention_mask=True,
            return_tensors=return_tensors
        )
        
        return encoded
    
    def tokenize_batch(self, texts: List[str], return_tensors: str = "pt") -> Dict[str, torch.Tensor]:
        """Tokenize a batch of texts"""
        cleaned_texts = [self.clean_text(text) for text in texts]
        
        encoded = self.tokenizer(
            cleaned_texts,
            add_special_tokens=True,
            max_length=self.max_length,
            padding="max_length",
            truncation=True,
            return_attention_mask=True,
            return_tensors=return_tensors
        )
        
        return encoded

class DatasetLoader:
    """Load and preprocess GoEmotions dataset"""
    
    def __init__(self, data_dir: Path, emotions: List[str]):
        self.data_dir = Path(data_dir)
        self.emotions = emotions
        self.emotion_to_id = {emotion: idx for idx, emotion in enumerate(emotions)}
        self.id_to_emotion = {idx: emotion for idx, emotion in enumerate(emotions)}
        self.logger = logging.getLogger(__name__)
    
    def load_tsv_data(self, file_path: Path) -> Tuple[List[str], List[List[int]]]:
        """Load data from TSV file"""
        texts = []
        labels = []
        
        try:
            with open(file_path, 'r', encoding='utf-8') as f:
                for line in f:
                    parts = line.strip().split('\t')
                    if len(parts) >= 3:
                        text = parts[0]
                        emotion_ids = [int(id_str) for id_str in parts[1].split(',') if id_str.strip()]
                        
                        texts.append(text)
                        labels.append(emotion_ids)
            
            self.logger.info(f"Loaded {len(texts)} examples from {file_path}")
            return texts, labels
        
        except Exception as e:
            self.logger.error(f"Failed to load data from {file_path}: {e}")
            raise
    
    def convert_labels_to_multilabel(self, labels: List[List[int]], num_classes: int) -> np.ndarray:
        """Convert emotion IDs to multi-label binary format"""
        multilabel = np.zeros((len(labels), num_classes), dtype=np.float32)
        
        for i, emotion_ids in enumerate(labels):
            for emotion_id in emotion_ids:
                if 0 <= emotion_id < num_classes:
                    multilabel[i][emotion_id] = 1.0
        
        return multilabel
    
    def load_train_data(self) -> Tuple[List[str], np.ndarray]:
        """Load training data"""
        train_file = self.data_dir / "train.tsv"
        texts, labels = self.load_tsv_data(train_file)
        multilabel = self.convert_labels_to_multilabel(labels, len(self.emotions))
        return texts, multilabel
    
    def load_dev_data(self) -> Tuple[List[str], np.ndarray]:
        """Load development data"""
        dev_file = self.data_dir / "dev.tsv"
        texts, labels = self.load_tsv_data(dev_file)
        multilabel = self.convert_labels_to_multilabel(labels, len(self.emotions))
        return texts, multilabel
    
    def load_test_data(self) -> Tuple[List[str], np.ndarray]:
        """Load test data"""
        test_file = self.data_dir / "test.tsv"
        texts, labels = self.load_tsv_data(test_file)
        multilabel = self.convert_labels_to_multilabel(labels, len(self.emotions))
        return texts, multilabel
    
    def get_class_weights(self, labels: np.ndarray) -> torch.Tensor:
        """Calculate class weights for imbalanced dataset"""
        class_counts = labels.sum(axis=0)
        total_samples = len(labels)
        
        # Avoid division by zero
        class_counts = np.maximum(class_counts, 1)
        
        # Calculate weights (inverse frequency)
        weights = total_samples / (len(self.emotions) * class_counts)
        
        return torch.FloatTensor(weights)

class EmotionMapper:
    """Map emotions to different categorization schemes"""
    
    def __init__(self, emotions: List[str], ekman_mapping: Dict[str, List[str]], 
                 sentiment_mapping: Dict[str, List[str]]):
        self.emotions = emotions
        self.ekman_mapping = ekman_mapping
        self.sentiment_mapping = sentiment_mapping
    
    def get_ekman_emotion(self, emotion_probs: Dict[str, float]) -> str:
        """Map emotion probabilities to Ekman categories"""
        ekman_scores = {}
        
        for ekman_cat, emotions in self.ekman_mapping.items():
            score = sum(emotion_probs.get(emotion, 0) for emotion in emotions)
            ekman_scores[ekman_cat] = score
        
        return max(ekman_scores, key=ekman_scores.get)
    
    def get_sentiment(self, emotion_probs: Dict[str, float]) -> str:
        """Map emotion probabilities to sentiment"""
        sentiment_scores = {}
        
        for sentiment, emotions in self.sentiment_mapping.items():
            score = sum(emotion_probs.get(emotion, 0) for emotion in emotions)
            sentiment_scores[sentiment] = score
        
        # Handle neutral case
        if "neutral" in emotion_probs and emotion_probs["neutral"] > 0.3:
            return "neutral"
        
        max_sentiment = max(sentiment_scores, key=sentiment_scores.get)
        
        # If ambiguous is highest but score is low, default to neutral
        if max_sentiment == "ambiguous" and sentiment_scores[max_sentiment] < 0.2:
            return "neutral"
        
        return max_sentiment