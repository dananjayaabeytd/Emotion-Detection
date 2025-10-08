import torch
import torch.nn as nn
import torch.optim as optim
from torch.utils.data import DataLoader, TensorDataset
from typing import Dict, List, Any, Optional, Callable
import numpy as np
from sklearn.metrics import accuracy_score, precision_recall_fscore_support, classification_report
import time
import asyncio
import logging
from pathlib import Path
import json
from datetime import datetime

from ..models.emotion_classifier import EmotionClassifier, ModelManager
from ..utils.preprocessing import TextPreprocessor, DatasetLoader
from ..utils.device_manager import device_manager

class TrainingProgress:
    """Track training progress and metrics"""
    
    def __init__(self, model_name: str, total_epochs: int, total_batches_per_epoch: int):
        self.model_name = model_name
        self.total_epochs = total_epochs
        self.total_batches_per_epoch = total_batches_per_epoch
        self.current_epoch = 0
        self.current_batch = 0
        self.current_loss = 0.0
        self.current_accuracy = 0.0
        self.start_time = time.time()
        self.epoch_start_time = time.time()
        self.status = "initializing"
        self.history = []
    
    def update(self, epoch: int, batch: int, loss: float, accuracy: float = None):
        """Update training progress"""
        self.current_epoch = epoch
        self.current_batch = batch
        self.current_loss = loss
        self.current_accuracy = accuracy or 0.0
        
        # Calculate ETA
        elapsed_time = time.time() - self.start_time
        total_progress = (epoch * self.total_batches_per_epoch + batch) / (self.total_epochs * self.total_batches_per_epoch)
        if total_progress > 0:
            eta = (elapsed_time / total_progress) * (1 - total_progress)
        else:
            eta = 0
        
        self.eta_seconds = int(eta)
        
        # Update status
        if epoch >= self.total_epochs:
            self.status = "completed"
        else:
            self.status = "training"
    
    def start_epoch(self):
        """Mark start of new epoch"""
        self.epoch_start_time = time.time()
    
    def end_epoch(self, epoch_metrics: Dict[str, float]):
        """Mark end of epoch and save metrics"""
        epoch_time = time.time() - self.epoch_start_time
        
        epoch_data = {
            'epoch': self.current_epoch,
            'loss': self.current_loss,
            'accuracy': self.current_accuracy,
            'time': epoch_time,
            'metrics': epoch_metrics
        }
        self.history.append(epoch_data)
    
    def to_dict(self) -> Dict[str, Any]:
        """Convert to dictionary for API response"""
        return {
            'model_name': self.model_name,
            'epoch': self.current_epoch,
            'total_epochs': self.total_epochs,
            'batch': self.current_batch,
            'total_batches': self.total_batches_per_epoch,
            'loss': self.current_loss,
            'accuracy': self.current_accuracy,
            'status': self.status,
            'eta_seconds': getattr(self, 'eta_seconds', 0)
        }

class TrainingService:
    """Handles model training operations"""
    
    def __init__(self, data_dir: Path, models_dir: Path, emotions: List[str]):
        self.data_dir = Path(data_dir)
        self.models_dir = Path(models_dir)
        self.emotions = emotions
        self.logger = logging.getLogger(__name__)
        
        # Training state
        self.is_training = False
        self.current_progress: Optional[TrainingProgress] = None
        self.training_task: Optional[asyncio.Task] = None
        
        # Initialize components
        self.dataset_loader = DatasetLoader(data_dir, emotions)
        self.model_manager = ModelManager(models_dir, emotions)
    
    async def start_training(self, model_name: str, model_type: str = "bert-base-uncased",
                           device: str = "auto", epochs: int = 3, batch_size: int = 16,
                           learning_rate: float = 2e-5) -> Dict[str, Any]:
        """Start model training asynchronously"""
        
        if self.is_training:
            return {
                'success': False,
                'message': 'Training already in progress',
                'training_id': None
            }
        
        try:
            # Validate parameters
            if epochs < 1 or epochs > 10:
                raise ValueError("Epochs must be between 1 and 10")
            
            if batch_size < 4 or batch_size > 64:
                raise ValueError("Batch size must be between 4 and 64")
            
            # Get device
            torch_device = device_manager.get_device(device)
            
            # Start training task
            training_id = f"{model_name}_{int(time.time())}"
            self.training_task = asyncio.create_task(
                self._train_model(
                    model_name, model_type, torch_device, epochs, 
                    batch_size, learning_rate, training_id
                )
            )
            
            self.is_training = True
            
            return {
                'success': True,
                'message': f'Training started for model: {model_name}',
                'training_id': training_id
            }
            
        except Exception as e:
            self.logger.error(f"Failed to start training: {e}")
            return {
                'success': False,
                'message': f'Failed to start training: {str(e)}',
                'training_id': None
            }
    
    async def _train_model(self, model_name: str, model_type: str, device: torch.device,
                          epochs: int, batch_size: int, learning_rate: float,
                          training_id: str) -> Dict[str, Any]:
        """Main training loop"""
        
        try:
            self.logger.info(f"Starting training: {model_name}")
            
            # Load data
            train_texts, train_labels = self.dataset_loader.load_train_data()
            dev_texts, dev_labels = self.dataset_loader.load_dev_data()
            
            # Initialize preprocessor
            preprocessor = TextPreprocessor(model_type)
            
            # Create datasets
            train_dataset = self._create_dataset(train_texts, train_labels, preprocessor)
            dev_dataset = self._create_dataset(dev_texts, dev_labels, preprocessor)
            
            # Create data loaders
            train_loader = DataLoader(train_dataset, batch_size=batch_size, shuffle=True)
            dev_loader = DataLoader(dev_dataset, batch_size=batch_size, shuffle=False)
            
            # Initialize model
            model = EmotionClassifier(model_type, len(self.emotions))
            model.to(device)
            
            # Initialize training components
            optimizer = optim.AdamW(model.parameters(), lr=learning_rate, weight_decay=0.01)
            criterion = nn.BCEWithLogitsLoss()
            
            # Initialize progress tracker
            self.current_progress = TrainingProgress(
                model_name, epochs, len(train_loader)
            )
            
            # Training loop
            best_f1 = 0.0
            best_model_state = None
            
            for epoch in range(epochs):
                self.current_progress.start_epoch()
                
                # Train epoch
                train_metrics = await self._train_epoch(
                    model, train_loader, optimizer, criterion, device, epoch
                )
                
                # Validate epoch
                val_metrics = await self._validate_epoch(
                    model, dev_loader, criterion, device
                )
                
                # Update progress
                epoch_metrics = {**train_metrics, **val_metrics}
                self.current_progress.end_epoch(epoch_metrics)
                
                # Save best model
                if val_metrics['val_f1'] > best_f1:
                    best_f1 = val_metrics['val_f1']
                    best_model_state = model.state_dict().copy()
                
                self.logger.info(
                    f"Epoch {epoch+1}/{epochs} - "
                    f"Loss: {train_metrics['train_loss']:.4f} - "
                    f"Val F1: {val_metrics['val_f1']:.4f}"
                )
            
            # Load best model and save
            if best_model_state:
                model.load_state_dict(best_model_state)
            
            # Save final model
            final_metrics = {
                'accuracy': val_metrics.get('val_accuracy', 0.0),
                'f1_score': best_f1,
                'precision': val_metrics.get('val_precision', 0.0),
                'recall': val_metrics.get('val_recall', 0.0),
                'training_history': self.current_progress.history
            }
            
            self.model_manager.save_model(
                model, preprocessor.tokenizer, model_name, 
                final_metrics, device
            )
            
            # Mark training complete
            self.current_progress.status = "completed"
            
            return {
                'success': True,
                'model_name': model_name,
                'metrics': final_metrics,
                'training_id': training_id
            }
            
        except Exception as e:
            self.logger.error(f"Training failed: {e}")
            if self.current_progress:
                self.current_progress.status = "failed"
            raise e
        
        finally:
            self.is_training = False
    
    async def _train_epoch(self, model: nn.Module, train_loader: DataLoader,
                          optimizer: optim.Optimizer, criterion: nn.Module,
                          device: torch.device, epoch: int) -> Dict[str, float]:
        """Train one epoch"""
        
        model.train()
        total_loss = 0.0
        all_predictions = []
        all_labels = []
        
        for batch_idx, (input_ids, attention_mask, labels) in enumerate(train_loader):
            # Move to device
            input_ids = input_ids.to(device)
            attention_mask = attention_mask.to(device)
            labels = labels.to(device)
            
            # Forward pass
            optimizer.zero_grad()
            logits = model(input_ids, attention_mask)
            loss = criterion(logits, labels)
            
            # Backward pass
            loss.backward()
            optimizer.step()
            
            # Metrics
            total_loss += loss.item()
            predictions = torch.sigmoid(logits) > 0.5
            
            all_predictions.append(predictions.cpu().numpy())
            all_labels.append(labels.cpu().numpy())
            
            # Update progress
            accuracy = (predictions == labels).float().mean().item()
            self.current_progress.update(epoch + 1, batch_idx + 1, loss.item(), accuracy)
            
            # Allow other tasks to run
            await asyncio.sleep(0)
        
        # Calculate epoch metrics
        all_predictions = np.vstack(all_predictions)
        all_labels = np.vstack(all_labels)
        
        # Calculate metrics per emotion and average
        precision, recall, f1, _ = precision_recall_fscore_support(
            all_labels, all_predictions, average='macro', zero_division=0
        )
        
        return {
            'train_loss': total_loss / len(train_loader),
            'train_accuracy': accuracy_score(all_labels, all_predictions),
            'train_precision': precision,
            'train_recall': recall,
            'train_f1': f1
        }
    
    async def _validate_epoch(self, model: nn.Module, val_loader: DataLoader,
                             criterion: nn.Module, device: torch.device) -> Dict[str, float]:
        """Validate one epoch"""
        
        model.eval()
        total_loss = 0.0
        all_predictions = []
        all_labels = []
        
        with torch.no_grad():
            for input_ids, attention_mask, labels in val_loader:
                # Move to device
                input_ids = input_ids.to(device)
                attention_mask = attention_mask.to(device)
                labels = labels.to(device)
                
                # Forward pass
                logits = model(input_ids, attention_mask)
                loss = criterion(logits, labels)
                
                # Metrics
                total_loss += loss.item()
                predictions = torch.sigmoid(logits) > 0.5
                
                all_predictions.append(predictions.cpu().numpy())
                all_labels.append(labels.cpu().numpy())
        
        # Calculate metrics
        all_predictions = np.vstack(all_predictions)
        all_labels = np.vstack(all_labels)
        
        precision, recall, f1, _ = precision_recall_fscore_support(
            all_labels, all_predictions, average='macro', zero_division=0
        )
        
        return {
            'val_loss': total_loss / len(val_loader),
            'val_accuracy': accuracy_score(all_labels, all_predictions),
            'val_precision': precision,
            'val_recall': recall,
            'val_f1': f1
        }
    
    def _create_dataset(self, texts: List[str], labels: np.ndarray, 
                       preprocessor: TextPreprocessor) -> TensorDataset:
        """Create PyTorch dataset from texts and labels"""
        
        # Tokenize all texts
        all_input_ids = []
        all_attention_masks = []
        
        for text in texts:
            encoded = preprocessor.tokenize_text(text)
            all_input_ids.append(encoded['input_ids'].squeeze())
            all_attention_masks.append(encoded['attention_mask'].squeeze())
        
        # Convert to tensors
        input_ids = torch.stack(all_input_ids)
        attention_masks = torch.stack(all_attention_masks)
        labels_tensor = torch.FloatTensor(labels)
        
        return TensorDataset(input_ids, attention_masks, labels_tensor)
    
    def get_training_progress(self) -> Optional[Dict[str, Any]]:
        """Get current training progress"""
        if self.current_progress:
            return self.current_progress.to_dict()
        return None
    
    def is_training_active(self) -> bool:
        """Check if training is currently active"""
        return self.is_training
    
    async def stop_training(self) -> bool:
        """Stop current training"""
        if self.training_task and not self.training_task.done():
            self.training_task.cancel()
            self.is_training = False
            if self.current_progress:
                self.current_progress.status = "stopped"
            return True
        return False