from typing import List, Optional
from pydantic import BaseModel, Field
from enum import Enum

class DeviceType(str, Enum):
    CPU = "cpu"
    CUDA = "cuda"

class ModelType(str, Enum):
    BERT = "bert-base-uncased"
    ROBERTA = "roberta-base"

# Request schemas
class PredictRequest(BaseModel):
    text: str = Field(..., min_length=1, max_length=2000, description="Text to analyze for emotions")
    model_name: str = Field(default="default", description="Name of the model to use for prediction")

class TrainRequest(BaseModel):
    model_type: ModelType = Field(default=ModelType.BERT, description="Type of model to train")
    device: DeviceType = Field(default=DeviceType.CPU, description="Device to use for training")
    epochs: int = Field(default=3, ge=1, le=10, description="Number of training epochs")
    batch_size: int = Field(default=16, ge=4, le=64, description="Training batch size")
    learning_rate: float = Field(default=2e-5, ge=1e-6, le=1e-3, description="Learning rate")
    model_name: str = Field(..., min_length=1, description="Name for the trained model")

class LoadModelRequest(BaseModel):
    model_name: str = Field(..., description="Name of the model to load")

class ExplainRequest(BaseModel):
    text: str = Field(..., min_length=1, max_length=2000, description="Text to explain")
    model_name: str = Field(default="default", description="Name of the model to use")
    method: str = Field(default="shap", pattern="^(shap|lime)$", description="Explanation method")

class SuggestReactionsRequest(BaseModel):
    emotions: dict = Field(..., description="Dictionary of emotion probabilities")
    text: str = Field(default="", description="Original text (optional for context)")

# Response schemas
class EmotionPrediction(BaseModel):
    emotion: str
    probability: float
    confidence_level: str

class PredictResponse(BaseModel):
    text: str
    emotions: List[EmotionPrediction]
    top_emotion: str
    sentiment: str
    processing_time: float

class ModelInfo(BaseModel):
    name: str
    type: str
    device: str
    created_at: str
    accuracy: Optional[float] = None
    f1_score: Optional[float] = None
    size_mb: Optional[float] = None

class TrainingProgress(BaseModel):
    model_name: str
    epoch: int
    total_epochs: int
    batch: int
    total_batches: int
    loss: float
    accuracy: Optional[float] = None
    status: str
    eta_seconds: Optional[int] = None

class TrainResponse(BaseModel):
    model_name: str
    status: str
    message: str
    training_id: Optional[str] = None

class ModelStatusResponse(BaseModel):
    current_model: Optional[ModelInfo] = None
    training_in_progress: bool
    training_progress: Optional[TrainingProgress] = None

class EmojiReaction(BaseModel):
    emoji: str
    name: str
    allowed: bool
    reason: Optional[str] = None

class SuggestReactionsResponse(BaseModel):
    reactions: List[EmojiReaction]
    blocked_count: int
    allowed_count: int
    reasoning: str

class ExplanationFeature(BaseModel):
    word: str
    importance: float
    position: int

class ExplainResponse(BaseModel):
    text: str
    method: str
    top_emotion: str
    features: List[ExplanationFeature]
    explanation_summary: str

class ModelsListResponse(BaseModel):
    models: List[ModelInfo]
    current_model: Optional[str] = None

# Error schemas
class ErrorResponse(BaseModel):
    error: str
    message: str
    details: Optional[str] = None