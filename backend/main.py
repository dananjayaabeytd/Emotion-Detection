from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
import logging
import asyncio
from pathlib import Path
import sys
import os

# Add the backend directory to the Python path
sys.path.append(os.path.dirname(os.path.abspath(__file__)))

from config import config
from app.api.routes import router, set_services
from app.services.prediction_service import PredictionService
from app.services.training_service import TrainingService
from app.services.reaction_service import ReactionService

# Configure logging
logging.basicConfig(
    level=logging.INFO if not config.DEBUG else logging.DEBUG,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

def create_app() -> FastAPI:
    """Create and configure the FastAPI application"""
    
    # Ensure directories exist
    config.ensure_directories()
    
    # Create FastAPI app
    app = FastAPI(
        title="Emotion-Aware Reaction System",
        description="AI-powered emotion detection and emoji reaction suggestion system",
        version="1.0.0",
        docs_url="/docs" if config.DEBUG else None,
        redoc_url="/redoc" if config.DEBUG else None
    )
    
    # Add CORS middleware
    app.add_middleware(
        CORSMiddleware,
        allow_origins=config.ALLOWED_ORIGINS,
        allow_credentials=True,
        allow_methods=["GET", "POST", "PUT", "DELETE", "OPTIONS"],
        allow_headers=["*"],
    )
    
    # Initialize services
    @app.on_event("startup")
    async def startup_event():
        """Initialize services on startup"""
        try:
            logger.info("Initializing Emotion-Aware Reaction System...")
            
            # Initialize prediction service
            prediction_service = PredictionService(
                models_dir=config.MODELS_DIR,
                emotions=config.EMOTIONS,
                ekman_mapping=config.EKMAN_MAPPING,
                sentiment_mapping=config.SENTIMENT_MAPPING
            )
            
            # Initialize training service
            training_service = TrainingService(
                data_dir=config.DATA_DIR,
                models_dir=config.MODELS_DIR,
                emotions=config.EMOTIONS
            )
            
            # Initialize reaction service
            reaction_service = ReactionService(
                emotion_emoji_mapping=config.EMOTION_EMOJI_MAPPING
            )
            
            # Set services in routes
            set_services(prediction_service, training_service, reaction_service)
            
            logger.info("✅ All services initialized successfully!")
            logger.info(f"📊 Supported emotions: {len(config.EMOTIONS)}")
            logger.info(f"📁 Models directory: {config.MODELS_DIR}")
            logger.info(f"📈 Data directory: {config.DATA_DIR}")
            
        except Exception as e:
            logger.error(f"❌ Failed to initialize services: {e}")
            raise e
    
    @app.on_event("shutdown")
    async def shutdown_event():
        """Cleanup on shutdown"""
        logger.info("Shutting down Emotion-Aware Reaction System...")
    
    # Include API routes
    app.include_router(router)
    
    # Health check endpoint
    @app.get("/health")
    async def health_check():
        """Health check endpoint"""
        return {
            "status": "healthy",
            "service": "Emotion-Aware Reaction System",
            "version": "1.0.0"
        }
    
    # Root endpoint
    @app.get("/")
    async def root():
        """Root endpoint"""
        return {
            "message": "Emotion-Aware Reaction System API",
            "version": "1.0.0",
            "docs": "/docs" if config.DEBUG else "Documentation disabled in production",
            "endpoints": {
                "predict": "/api/predict - Analyze text emotions",
                "train": "/api/train - Train new model",
                "suggest_reactions": "/api/suggest-reactions - Get emoji suggestions",
                "explain": "/api/explain - Get prediction explanations",
                "models": "/api/models - List available models"
            }
        }
    
    return app

# Create the app instance
app = create_app()

# Main function for development
if __name__ == "__main__":
    import uvicorn
    
    logger.info("🚀 Starting Emotion-Aware Reaction System...")
    logger.info(f"🌐 Server will be available at http://{config.HOST}:{config.PORT}")
    logger.info(f"📚 API documentation at http://{config.HOST}:{config.PORT}/docs")
    
    uvicorn.run(
        "main:app",
        host=config.HOST,
        port=config.PORT,
        reload=config.DEBUG,
        log_level="info" if not config.DEBUG else "debug"
    )