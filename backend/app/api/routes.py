from fastapi import APIRouter, HTTPException, BackgroundTasks
from typing import Dict, Any, List
import logging

from ..schemas.requests import (
    PredictRequest, TrainRequest, LoadModelRequest, ExplainRequest, 
    SuggestReactionsRequest, PredictResponse, TrainResponse, 
    ModelStatusResponse, ExplainResponse, SuggestReactionsResponse,
    ModelsListResponse, ErrorResponse
)
from ..services.prediction_service import PredictionService
from ..services.training_service import TrainingService  
from ..services.reaction_service import ReactionService
from ..utils.device_manager import device_manager
from config import config

# Initialize router
router = APIRouter(prefix="/api", tags=["emotion-analysis"])
logger = logging.getLogger(__name__)

# Initialize services (these will be set in main.py)
prediction_service: PredictionService = None
training_service: TrainingService = None
reaction_service: ReactionService = None

def set_services(pred_service: PredictionService, train_service: TrainingService, 
                react_service: ReactionService):
    """Set service instances"""
    global prediction_service, training_service, reaction_service
    prediction_service = pred_service
    training_service = train_service
    reaction_service = react_service

@router.post("/predict", response_model=PredictResponse)
async def predict_emotions(request: PredictRequest):
    """Analyze text and return detected emotions with probabilities"""
    try:
        if not prediction_service:
            raise HTTPException(status_code=500, detail="Prediction service not initialized")
        
        result = prediction_service.predict_emotions(
            text=request.text,
            model_name=request.model_name,
            threshold=0.3
        )
        
        return PredictResponse(
            text=result['text'],
            emotions=[
                {
                    "emotion": e['emotion'],
                    "probability": e['probability'],
                    "confidence_level": e['confidence_level']
                } for e in result['emotions'][:10]  # Top 10 emotions
            ],
            top_emotion=result['top_emotion'],
            sentiment=result['sentiment'],
            processing_time=result['processing_time']
        )
        
    except Exception as e:
        logger.error(f"Prediction failed: {e}")
        raise HTTPException(status_code=500, detail=f"Prediction failed: {str(e)}")

@router.post("/train", response_model=TrainResponse)
async def train_model(request: TrainRequest, background_tasks: BackgroundTasks):
    """Train model with user-selected device (CPU/GPU)"""
    try:
        if not training_service:
            raise HTTPException(status_code=500, detail="Training service not initialized")
        
        # Check if training is already in progress
        if training_service.is_training_active():
            raise HTTPException(
                status_code=409, 
                detail="Training already in progress"
            )
        
        # Validate device
        if not device_manager.is_device_available(request.device.value):
            raise HTTPException(
                status_code=400,
                detail=f"Device {request.device.value} is not available"
            )
        
        # Start training
        result = await training_service.start_training(
            model_name=request.model_name,
            model_type=request.model_type.value,
            device=request.device.value,
            epochs=request.epochs,
            batch_size=request.batch_size,
            learning_rate=request.learning_rate
        )
        
        return TrainResponse(
            model_name=request.model_name,
            status="started" if result['success'] else "failed",
            message=result['message'],
            training_id=result.get('training_id')
        )
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Training failed to start: {e}")
        raise HTTPException(status_code=500, detail=f"Training failed to start: {str(e)}")

@router.get("/model-status", response_model=ModelStatusResponse)
async def get_model_status():
    """Check current model info and training status"""
    try:
        current_model = None
        if prediction_service:
            model_info = prediction_service.get_model_info()
            if 'model_info' in model_info and model_info.get('loaded', False):
                current_model = {
                    "name": model_info['model_info'].get('name', 'unknown'),
                    "type": model_info['model_info'].get('base_model', 'unknown'),
                    "device": model_info.get('device', 'unknown'),
                    "created_at": "unknown"
                }
        
        training_progress = None
        training_in_progress = False
        
        if training_service:
            training_in_progress = training_service.is_training_active()
            if training_in_progress:
                progress = training_service.get_training_progress()
                if progress:
                    training_progress = {
                        "model_name": progress['model_name'],
                        "epoch": progress['epoch'],
                        "total_epochs": progress['total_epochs'],
                        "batch": progress['batch'],
                        "total_batches": progress['total_batches'],
                        "loss": progress['loss'],
                        "accuracy": progress.get('accuracy', 0.0),
                        "status": progress['status'],
                        "eta_seconds": progress.get('eta_seconds', 0)
                    }
        
        return ModelStatusResponse(
            current_model=current_model,
            training_in_progress=training_in_progress,
            training_progress=training_progress
        )
        
    except Exception as e:
        logger.error(f"Failed to get model status: {e}")
        raise HTTPException(status_code=500, detail=f"Failed to get model status: {str(e)}")

@router.post("/suggest-reactions", response_model=SuggestReactionsResponse)
async def suggest_reactions(request: SuggestReactionsRequest):
    """Return appropriate emoji reactions based on emotion"""
    try:
        if not reaction_service:
            raise HTTPException(status_code=500, detail="Reaction service not initialized")
        
        result = reaction_service.suggest_reactions(
            emotion_probabilities=request.emotions,
            text=request.text
        )
        
        return SuggestReactionsResponse(
            reactions=[
                {
                    "emoji": r['emoji'],
                    "name": r['name'],
                    "allowed": r['allowed'],
                    "reason": r.get('reason', '')
                } for r in result['reactions']
            ],
            blocked_count=result['blocked_count'],
            allowed_count=result['allowed_count'],
            reasoning=result['reasoning']
        )
        
    except Exception as e:
        logger.error(f"Reaction suggestion failed: {e}")
        raise HTTPException(status_code=500, detail=f"Reaction suggestion failed: {str(e)}")

@router.post("/explain", response_model=ExplainResponse)
async def explain_prediction(request: ExplainRequest):
    """Provide SHAP/LIME explanations for predictions"""
    try:
        if not prediction_service:
            raise HTTPException(status_code=500, detail="Prediction service not initialized")
        
        result = prediction_service.explain_prediction(
            text=request.text,
            model_name=request.model_name,
            method=request.method
        )
        
        return ExplainResponse(
            text=request.text,
            method=result['method'],
            top_emotion=result['emotion'],
            features=[
                {
                    "word": f['word'],
                    "importance": f['importance'],
                    "position": f['position']
                } for f in result['features']
            ],
            explanation_summary=result['explanation_summary']
        )
        
    except Exception as e:
        logger.error(f"Explanation failed: {e}")
        raise HTTPException(status_code=500, detail=f"Explanation failed: {str(e)}")

@router.get("/models", response_model=ModelsListResponse)
async def list_models():
    """List available trained models"""
    try:
        if not prediction_service:
            raise HTTPException(status_code=500, detail="Prediction service not initialized")
        
        result = prediction_service.list_available_models()
        
        models = []
        for model in result['models']:
            models.append({
                "name": model['name'],
                "type": model['base_model'],
                "device": model['device'],
                "created_at": str(model['created_at']),
                "accuracy": model['metrics'].get('accuracy'),
                "f1_score": model['metrics'].get('f1_score'),
                "size_mb": model['size_mb']
            })
        
        return ModelsListResponse(
            models=models,
            current_model=result.get('current_model')
        )
        
    except Exception as e:
        logger.error(f"Failed to list models: {e}")
        raise HTTPException(status_code=500, detail=f"Failed to list models: {str(e)}")

@router.post("/load-model")
async def load_model(request: LoadModelRequest):
    """Load specific model version"""
    try:
        if not prediction_service:
            raise HTTPException(status_code=500, detail="Prediction service not initialized")
        
        result = prediction_service.load_model(
            model_name=request.model_name,
            device="auto"
        )
        
        if result['success']:
            return {"message": result['message'], "model_info": result.get('model_info')}
        else:
            raise HTTPException(status_code=404, detail=result['message'])
            
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Failed to load model: {e}")
        raise HTTPException(status_code=500, detail=f"Failed to load model: {str(e)}")

@router.get("/devices")
async def get_available_devices():
    """Get available computing devices"""
    try:
        devices = device_manager.get_available_devices()
        
        return {
            "devices": devices,
            "current_device": str(device_manager.get_device("auto"))
        }
        
    except Exception as e:
        logger.error(f"Failed to get devices: {e}")
        raise HTTPException(status_code=500, detail=f"Failed to get devices: {str(e)}")

@router.get("/training-progress")
async def get_training_progress():
    """Get current training progress"""
    try:
        if not training_service:
            raise HTTPException(status_code=500, detail="Training service not initialized")
        
        progress = training_service.get_training_progress()
        
        if progress:
            return progress
        else:
            return {"message": "No training in progress"}
            
    except Exception as e:
        logger.error(f"Failed to get training progress: {e}")
        raise HTTPException(status_code=500, detail=f"Failed to get training progress: {str(e)}")

@router.post("/stop-training")
async def stop_training():
    """Stop current training"""
    try:
        if not training_service:
            raise HTTPException(status_code=500, detail="Training service not initialized")
        
        stopped = await training_service.stop_training()
        
        if stopped:
            return {"message": "Training stopped successfully"}
        else:
            return {"message": "No training to stop"}
            
    except Exception as e:
        logger.error(f"Failed to stop training: {e}")
        raise HTTPException(status_code=500, detail=f"Failed to stop training: {str(e)}")

@router.get("/emotions")
async def get_emotions():
    """Get list of all supported emotions"""
    return {
        "emotions": config.EMOTIONS,
        "total": len(config.EMOTIONS),
        "ekman_mapping": config.EKMAN_MAPPING,
        "sentiment_mapping": config.SENTIMENT_MAPPING
    }

@router.get("/reaction-guidelines")
async def get_reaction_guidelines():
    """Get emoji reaction filtering guidelines"""
    try:
        if not reaction_service:
            raise HTTPException(status_code=500, detail="Reaction service not initialized")
        
        return reaction_service.get_reaction_guidelines()
        
    except Exception as e:
        logger.error(f"Failed to get reaction guidelines: {e}")
        raise HTTPException(status_code=500, detail=f"Failed to get reaction guidelines: {str(e)}")