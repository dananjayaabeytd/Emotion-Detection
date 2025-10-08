import torch
import numpy as np
from typing import Dict, List, Any, Optional, Tuple
import time
import logging
from pathlib import Path

from ..models.emotion_classifier import ModelManager
from ..models.explainer import ModelExplainer
from ..utils.preprocessing import EmotionMapper
from ..utils.device_manager import device_manager

class PredictionService:
    """Handles emotion prediction and model inference"""
    
    def __init__(self, models_dir: Path, emotions: List[str], 
                 ekman_mapping: Dict[str, List[str]], 
                 sentiment_mapping: Dict[str, List[str]]):
        self.models_dir = Path(models_dir)
        self.emotions = emotions
        self.logger = logging.getLogger(__name__)
        
        # Initialize components
        self.model_manager = ModelManager(models_dir, emotions)
        self.emotion_mapper = EmotionMapper(emotions, ekman_mapping, sentiment_mapping)
        self.explainer: Optional[ModelExplainer] = None
        
        # Current device
        self.current_device = device_manager.get_device("auto")
        
    def predict_emotions(self, text: str, model_name: str = "default", 
                        threshold: float = 0.3) -> Dict[str, Any]:
        """Predict emotions for given text"""
        
        start_time = time.time()
        
        try:
            # Ensure model is loaded
            if not self._ensure_model_loaded(model_name):
                raise ValueError(f"Model '{model_name}' could not be loaded")
            
            # Make prediction
            result = self.model_manager.predict_with_current_model(text)
            
            # Process results
            emotion_probs = result['emotion_probabilities']
            
            # Filter emotions above threshold
            significant_emotions = {
                emotion: prob for emotion, prob in emotion_probs.items() 
                if prob >= threshold
            }
            
            # Get top emotion
            top_emotion = max(emotion_probs, key=emotion_probs.get)
            
            # Map to sentiment and Ekman categories
            sentiment = self.emotion_mapper.get_sentiment(emotion_probs)
            ekman_emotion = self.emotion_mapper.get_ekman_emotion(emotion_probs)
            
            # Format emotion predictions
            emotion_predictions = []
            for emotion, probability in sorted(emotion_probs.items(), 
                                            key=lambda x: x[1], reverse=True):
                confidence_level = self._get_confidence_level(probability)
                emotion_predictions.append({
                    'emotion': emotion,
                    'probability': round(probability, 4),
                    'confidence_level': confidence_level
                })
            
            processing_time = time.time() - start_time
            
            return {
                'text': text,
                'emotions': emotion_predictions,
                'significant_emotions': significant_emotions,
                'top_emotion': top_emotion,
                'top_emotion_probability': emotion_probs[top_emotion],
                'sentiment': sentiment,
                'ekman_emotion': ekman_emotion,
                'processing_time': round(processing_time, 4),
                'model_used': self.model_manager.current_model_name or "default",
                'threshold_used': threshold
            }
            
        except Exception as e:
            self.logger.error(f"Prediction failed: {e}")
            raise e
    
    def predict_batch(self, texts: List[str], model_name: str = "default",
                     threshold: float = 0.3) -> List[Dict[str, Any]]:
        """Predict emotions for multiple texts"""
        
        results = []
        for text in texts:
            try:
                result = self.predict_emotions(text, model_name, threshold)
                results.append(result)
            except Exception as e:
                self.logger.warning(f"Failed to predict for text: {text[:50]}... Error: {e}")
                results.append({
                    'text': text,
                    'error': str(e),
                    'emotions': [],
                    'top_emotion': 'neutral',
                    'sentiment': 'neutral'
                })
        
        return results
    
    def explain_prediction(self, text: str, model_name: str = "default",
                          method: str = "shap") -> Dict[str, Any]:
        """Generate explanation for emotion prediction"""
        
        try:
            # Ensure model is loaded
            if not self._ensure_model_loaded(model_name):
                raise ValueError(f"Model '{model_name}' could not be loaded")
            
            # Initialize explainer if needed
            if (self.explainer is None or 
                self.explainer.model != self.model_manager.current_model):
                self.explainer = ModelExplainer(
                    self.model_manager.current_model,
                    self.model_manager.current_tokenizer,
                    self.current_device,
                    self.emotions
                )
            
            # Generate explanation
            explanation = self.explainer.explain_prediction(text, method)
            
            return explanation
            
        except Exception as e:
            self.logger.error(f"Explanation failed: {e}")
            raise e
    
    def get_model_info(self, model_name: str = None) -> Dict[str, Any]:
        """Get information about current or specified model"""
        
        if model_name and model_name != self.model_manager.current_model_name:
            # Get info about specific model without loading it
            available_models = self.model_manager.get_available_models()
            for model in available_models:
                if model['name'] == model_name:
                    return {
                        'model_info': model,
                        'loaded': False
                    }
            return {'error': f'Model {model_name} not found'}
        
        # Get current model info
        current_info = self.model_manager.get_current_model_info()
        if current_info:
            return {
                'model_info': current_info,
                'loaded': True,
                'device': str(self.current_device)
            }
        
        return {'error': 'No model loaded'}
    
    def list_available_models(self) -> Dict[str, Any]:
        """List all available models"""
        
        models = self.model_manager.get_available_models()
        current_model = self.model_manager.current_model_name
        
        return {
            'models': models,
            'current_model': current_model,
            'total_models': len(models)
        }
    
    def load_model(self, model_name: str, device: str = "auto") -> Dict[str, Any]:
        """Load a specific model"""
        
        try:
            # Get device
            torch_device = device_manager.get_device(device)
            
            # Load model
            success = self.model_manager.load_model(model_name, torch_device)
            
            if success:
                self.current_device = torch_device
                # Reset explainer for new model
                self.explainer = None
                
                return {
                    'success': True,
                    'message': f'Model {model_name} loaded successfully',
                    'model_info': self.model_manager.get_current_model_info()
                }
            else:
                return {
                    'success': False,
                    'message': f'Failed to load model {model_name}'
                }
                
        except Exception as e:
            self.logger.error(f"Failed to load model {model_name}: {e}")
            return {
                'success': False,
                'message': f'Error loading model: {str(e)}'
            }
    
    def _ensure_model_loaded(self, model_name: str) -> bool:
        """Ensure a model is loaded"""
        
        # If no model is currently loaded, try to load the requested one
        if self.model_manager.current_model is None:
            if model_name == "default":
                # Try to load the most recent model
                models = self.model_manager.get_available_models()
                if models:
                    model_name = models[0]['name']  # Most recent
                else:
                    return False
            
            success = self.model_manager.load_model(model_name, self.current_device)
            return success
        
        # If requested model is different from current, switch models
        if (model_name != "default" and 
            model_name != self.model_manager.current_model_name):
            success = self.model_manager.load_model(model_name, self.current_device)
            if success:
                self.explainer = None  # Reset explainer
            return success
        
        return True
    
    def _get_confidence_level(self, probability: float) -> str:
        """Get confidence level based on probability"""
        if probability >= 0.8:
            return "very_high"
        elif probability >= 0.6:
            return "high"
        elif probability >= 0.4:
            return "medium"
        elif probability >= 0.2:
            return "low"
        else:
            return "very_low"
    
    def get_emotion_statistics(self, texts: List[str], model_name: str = "default") -> Dict[str, Any]:
        """Get emotion distribution statistics for a list of texts"""
        
        try:
            predictions = self.predict_batch(texts, model_name)
            
            # Count emotions
            emotion_counts = {emotion: 0 for emotion in self.emotions}
            sentiment_counts = {'positive': 0, 'negative': 0, 'neutral': 0, 'ambiguous': 0}
            total_predictions = len([p for p in predictions if 'error' not in p])
            
            for pred in predictions:
                if 'error' not in pred:
                    # Count top emotion
                    top_emotion = pred['top_emotion']
                    emotion_counts[top_emotion] += 1
                    
                    # Count sentiment
                    sentiment = pred['sentiment']
                    sentiment_counts[sentiment] += 1
            
            # Calculate percentages
            emotion_percentages = {
                emotion: (count / total_predictions * 100) if total_predictions > 0 else 0
                for emotion, count in emotion_counts.items()
            }
            
            sentiment_percentages = {
                sentiment: (count / total_predictions * 100) if total_predictions > 0 else 0
                for sentiment, count in sentiment_counts.items()
            }
            
            return {
                'total_texts': len(texts),
                'successful_predictions': total_predictions,
                'emotion_counts': emotion_counts,
                'emotion_percentages': emotion_percentages,
                'sentiment_counts': sentiment_counts,
                'sentiment_percentages': sentiment_percentages,
                'most_common_emotion': max(emotion_counts, key=emotion_counts.get),
                'most_common_sentiment': max(sentiment_counts, key=sentiment_counts.get)
            }
            
        except Exception as e:
            self.logger.error(f"Failed to calculate statistics: {e}")
            raise e