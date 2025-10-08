import { useState, useEffect, useRef } from 'react';
import { emotionApi } from '../services/api';
import {
  Zap,
  Cpu,
  Settings,
  Play,
  Square,
  AlertCircle,
  CheckCircle,
  Info,
  TrendingUp,
  Clock,
  BarChart3,
} from 'lucide-react';

const ModelTrainer = ({ onModelTrained }) => {
  const [isTraining, setIsTraining] = useState(false);
  const [trainingProgress, setTrainingProgress] = useState(null);
  const [availableDevices, setAvailableDevices] = useState({});
  const [trainingConfig, setTrainingConfig] = useState({
    modelName: '',
    modelType: 'bert-base-uncased',
    device: 'cpu',
    epochs: 3,
    batchSize: 16,
    learningRate: 2e-5,
  });
  const [error, setError] = useState(null);
  const [trainingHistory, setTrainingHistory] = useState([]);
  const progressInterval = useRef(null);

  useEffect(() => {
    loadAvailableDevices();
    checkTrainingStatus();

    return () => {
      if (progressInterval.current) {
        clearInterval(progressInterval.current);
      }
    };
  }, []);

  const loadAvailableDevices = async () => {
    try {
      const result = await emotionApi.getAvailableDevices();
      setAvailableDevices(result.devices || {});
    } catch (err) {
      console.error('Failed to load devices:', err);
    }
  };

  const checkTrainingStatus = async () => {
    try {
      const status = await emotionApi.getModelStatus();
      setIsTraining(status.training_in_progress || false);
      setTrainingProgress(status.training_progress || null);

      if (status.training_in_progress) {
        startProgressPolling();
      }
    } catch (err) {
      console.error('Failed to check training status:', err);
    }
  };

  const startProgressPolling = () => {
    if (progressInterval.current) {
      clearInterval(progressInterval.current);
    }

    progressInterval.current = setInterval(async () => {
      try {
        const progress = await emotionApi.getTrainingProgress();

        if (progress && progress.model_name) {
          setTrainingProgress(progress);

          if (progress.status === 'completed' || progress.status === 'failed') {
            setIsTraining(false);
            clearInterval(progressInterval.current);

            if (progress.status === 'completed' && onModelTrained) {
              onModelTrained(progress.model_name);
            }
          }
        } else {
          setIsTraining(false);
          setTrainingProgress(null);
          clearInterval(progressInterval.current);
        }
      } catch (err) {
        console.error('Failed to get training progress:', err);
      }
    }, 2000);
  };

  const startTraining = async () => {
    if (!trainingConfig.modelName.trim()) {
      setError('Please enter a model name');
      return;
    }

    setError(null);

    try {
      const result = await emotionApi.startTraining(trainingConfig);

      if (result.status === 'started') {
        setIsTraining(true);
        setTrainingProgress({
          model_name: trainingConfig.modelName,
          epoch: 0,
          total_epochs: trainingConfig.epochs,
          batch: 0,
          total_batches: 0,
          loss: 0,
          accuracy: 0,
          status: 'starting',
          eta_seconds: 0,
        });

        startProgressPolling();
      } else {
        setError(result.message || 'Failed to start training');
      }
    } catch (err) {
      setError(err.message);
    }
  };

  const stopTraining = async () => {
    try {
      await emotionApi.stopTraining();
      setIsTraining(false);
      setTrainingProgress(null);

      if (progressInterval.current) {
        clearInterval(progressInterval.current);
      }
    } catch (err) {
      setError(err.message);
    }
  };

  const getDeviceIcon = deviceName => {
    if (deviceName.includes('cuda')) {
      return <Zap className='w-4 h-4 text-green-600' />;
    }
    return <Cpu className='w-4 h-4 text-blue-600' />;
  };

  const getDeviceRecommendation = device => {
    if (!device.available) {
      return { color: 'text-gray-500', text: 'Not Available' };
    }
    if (device.recommended) {
      return { color: 'text-green-600', text: 'Recommended' };
    }
    if (device.memory && device.memory < 4) {
      return { color: 'text-yellow-600', text: 'Limited Memory' };
    }
    return { color: 'text-blue-600', text: 'Available' };
  };

  const formatTime = seconds => {
    if (!seconds || seconds < 0) return '--:--';

    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    const secs = Math.floor(seconds % 60);

    if (hours > 0) {
      return `${hours}:${minutes.toString().padStart(2, '0')}:${secs
        .toString()
        .padStart(2, '0')}`;
    }
    return `${minutes}:${secs.toString().padStart(2, '0')}`;
  };

  const getProgressPercentage = () => {
    if (!trainingProgress) return 0;

    const epochProgress =
      trainingProgress.epoch / trainingProgress.total_epochs;
    const batchProgress =
      trainingProgress.batch / Math.max(trainingProgress.total_batches, 1);
    const currentEpochProgress = batchProgress / trainingProgress.total_epochs;

    return Math.min(100, (epochProgress + currentEpochProgress) * 100);
  };

  return (
    <div className='card p-6 space-y-6'>
      {/* Header */}
      <div className='flex items-center gap-3'>
        <div className='p-2 bg-purple-100 dark:bg-purple-900/30 rounded-lg'>
          <Settings className='w-6 h-6 text-purple-600 dark:text-purple-400' />
        </div>
        <div>
          <h2 className='text-xl font-semibold text-gray-900 dark:text-gray-100'>
            Model Training
          </h2>
          <p className='text-sm text-gray-600 dark:text-gray-400'>
            Train custom emotion classification models
          </p>
        </div>
      </div>

      {/* Training Configuration */}
      {!isTraining && (
        <div className='space-y-4'>
          <h3 className='font-medium text-gray-900 dark:text-gray-100 flex items-center gap-2'>
            <Settings className='w-5 h-5' />
            Training Configuration
          </h3>

          <div className='grid md:grid-cols-2 gap-4'>
            {/* Model Name */}
            <div>
              <label className='block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2'>
                Model Name *
              </label>
              <input
                type='text'
                value={trainingConfig.modelName}
                onChange={e =>
                  setTrainingConfig({
                    ...trainingConfig,
                    modelName: e.target.value,
                  })
                }
                placeholder='my-emotion-model'
                className='input'
              />
            </div>

            {/* Model Type */}
            <div>
              <label className='block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2'>
                Base Model
              </label>
              <select
                value={trainingConfig.modelType}
                onChange={e =>
                  setTrainingConfig({
                    ...trainingConfig,
                    modelType: e.target.value,
                  })
                }
                className='input'
              >
                <option value='bert-base-uncased'>BERT Base (Uncased)</option>
                <option value='roberta-base'>RoBERTa Base</option>
              </select>
            </div>

            {/* Device Selection */}
            <div>
              <label className='block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2'>
                Training Device
              </label>
              <select
                value={trainingConfig.device}
                onChange={e =>
                  setTrainingConfig({
                    ...trainingConfig,
                    device: e.target.value,
                  })
                }
                className='input'
              >
                {Object.entries(availableDevices).map(
                  ([deviceName, device]) => (
                    <option
                      key={deviceName}
                      value={deviceName}
                      disabled={!device.available}
                    >
                      {device.name}{' '}
                      {device.memory ? `(${device.memory}GB)` : ''}
                      {!device.available ? ' - Not Available' : ''}
                    </option>
                  )
                )}
              </select>
            </div>

            {/* Epochs */}
            <div>
              <label className='block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2'>
                Epochs
              </label>
              <input
                type='number'
                min='1'
                max='10'
                value={trainingConfig.epochs}
                onChange={e =>
                  setTrainingConfig({
                    ...trainingConfig,
                    epochs: parseInt(e.target.value),
                  })
                }
                className='input'
              />
            </div>

            {/* Batch Size */}
            <div>
              <label className='block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2'>
                Batch Size
              </label>
              <select
                value={trainingConfig.batchSize}
                onChange={e =>
                  setTrainingConfig({
                    ...trainingConfig,
                    batchSize: parseInt(e.target.value),
                  })
                }
                className='input'
              >
                <option value={4}>4 (Low memory)</option>
                <option value={8}>8</option>
                <option value={16}>16 (Default)</option>
                <option value={32}>32 (High memory)</option>
              </select>
            </div>

            {/* Learning Rate */}
            <div>
              <label className='block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2'>
                Learning Rate
              </label>
              <select
                value={trainingConfig.learningRate}
                onChange={e =>
                  setTrainingConfig({
                    ...trainingConfig,
                    learningRate: parseFloat(e.target.value),
                  })
                }
                className='input'
              >
                <option value={1e-5}>1e-5 (Conservative)</option>
                <option value={2e-5}>2e-5 (Default)</option>
                <option value={3e-5}>3e-5</option>
                <option value={5e-5}>5e-5 (Aggressive)</option>
              </select>
            </div>
          </div>

          {/* Device Information */}
          {trainingConfig.device && availableDevices[trainingConfig.device] && (
            <div className='p-4 bg-blue-50 dark:bg-blue-900/20 rounded-lg border border-blue-200 dark:border-blue-800'>
              <div className='flex items-center gap-2 mb-2'>
                {getDeviceIcon(trainingConfig.device)}
                <h4 className='font-medium text-blue-800 dark:text-blue-200'>
                  Selected Device:{' '}
                  {availableDevices[trainingConfig.device].name}
                </h4>
              </div>
              <div className='text-sm text-blue-700 dark:text-blue-300 space-y-1'>
                {availableDevices[trainingConfig.device].memory && (
                  <p>
                    Memory: {availableDevices[trainingConfig.device].memory} GB
                  </p>
                )}
                <p
                  className={
                    getDeviceRecommendation(
                      availableDevices[trainingConfig.device]
                    ).color
                  }
                >
                  Status:{' '}
                  {
                    getDeviceRecommendation(
                      availableDevices[trainingConfig.device]
                    ).text
                  }
                </p>
              </div>
            </div>
          )}

          {/* Start Training Button */}
          <button
            onClick={startTraining}
            disabled={!trainingConfig.modelName.trim()}
            className='btn-primary flex items-center gap-2 w-full'
          >
            <Play className='w-4 h-4' />
            Start Training
          </button>
        </div>
      )}

      {/* Training Progress */}
      {isTraining && trainingProgress && (
        <div className='space-y-6'>
          <div className='flex items-center justify-between'>
            <h3 className='font-medium text-gray-900 dark:text-gray-100 flex items-center gap-2'>
              <TrendingUp className='w-5 h-5' />
              Training Progress: {trainingProgress.model_name}
            </h3>
            <button
              onClick={stopTraining}
              className='btn-secondary flex items-center gap-2'
            >
              <Square className='w-4 h-4' />
              Stop Training
            </button>
          </div>

          {/* Progress Bar */}
          <div>
            <div className='flex justify-between text-sm text-gray-600 dark:text-gray-400 mb-2'>
              <span>
                Epoch {trainingProgress.epoch} of{' '}
                {trainingProgress.total_epochs}
              </span>
              <span>{getProgressPercentage().toFixed(1)}% Complete</span>
            </div>
            <div className='progress-bar'>
              <div
                className='progress-fill bg-purple-600'
                style={{ width: `${getProgressPercentage()}%` }}
              ></div>
            </div>
          </div>

          {/* Training Stats */}
          <div className='grid grid-cols-2 md:grid-cols-4 gap-4'>
            <div className='p-4 bg-purple-50 dark:bg-purple-900/20 rounded-lg'>
              <div className='flex items-center gap-2 mb-1'>
                <BarChart3 className='w-4 h-4 text-purple-600 dark:text-purple-400' />
                <span className='text-sm font-medium text-purple-700 dark:text-purple-300'>
                  Current Loss
                </span>
              </div>
              <p className='text-lg font-bold text-purple-800 dark:text-purple-200'>
                {trainingProgress.loss.toFixed(4)}
              </p>
            </div>

            <div className='p-4 bg-green-50 dark:bg-green-900/20 rounded-lg'>
              <div className='flex items-center gap-2 mb-1'>
                <CheckCircle className='w-4 h-4 text-green-600 dark:text-green-400' />
                <span className='text-sm font-medium text-green-700 dark:text-green-300'>
                  Accuracy
                </span>
              </div>
              <p className='text-lg font-bold text-green-800 dark:text-green-200'>
                {(trainingProgress.accuracy * 100).toFixed(1)}%
              </p>
            </div>

            <div className='p-4 bg-blue-50 dark:bg-blue-900/20 rounded-lg'>
              <div className='flex items-center gap-2 mb-1'>
                <TrendingUp className='w-4 h-4 text-blue-600 dark:text-blue-400' />
                <span className='text-sm font-medium text-blue-700 dark:text-blue-300'>
                  Batch Progress
                </span>
              </div>
              <p className='text-lg font-bold text-blue-800 dark:text-blue-200'>
                {trainingProgress.batch}/{trainingProgress.total_batches}
              </p>
            </div>

            <div className='p-4 bg-yellow-50 dark:bg-yellow-900/20 rounded-lg'>
              <div className='flex items-center gap-2 mb-1'>
                <Clock className='w-4 h-4 text-yellow-600 dark:text-yellow-400' />
                <span className='text-sm font-medium text-yellow-700 dark:text-yellow-300'>
                  ETA
                </span>
              </div>
              <p className='text-lg font-bold text-yellow-800 dark:text-yellow-200'>
                {formatTime(trainingProgress.eta_seconds)}
              </p>
            </div>
          </div>

          {/* Status */}
          <div className='p-4 bg-gray-50 dark:bg-gray-900/20 rounded-lg'>
            <div className='flex items-center gap-2 mb-2'>
              <Info className='w-4 h-4 text-gray-600 dark:text-gray-400' />
              <span className='font-medium text-gray-700 dark:text-gray-300'>
                Training Status
              </span>
            </div>
            <p className='text-gray-600 dark:text-gray-400 capitalize'>
              {trainingProgress.status.replace('_', ' ')}
            </p>
          </div>
        </div>
      )}

      {/* Error Message */}
      {error && (
        <div className='p-4 bg-red-100 dark:bg-red-900/30 border border-red-200 dark:border-red-800 rounded-lg'>
          <div className='flex items-center gap-2'>
            <AlertCircle className='w-5 h-5 text-red-600 dark:text-red-400' />
            <p className='text-red-800 dark:text-red-200'>{error}</p>
          </div>
        </div>
      )}

      {/* Training Info */}
      <div className='p-4 bg-blue-50 dark:bg-blue-900/20 rounded-lg border border-blue-200 dark:border-blue-800'>
        <div className='flex items-center gap-2 mb-2'>
          <Info className='w-4 h-4 text-blue-600 dark:text-blue-400' />
          <h4 className='font-medium text-blue-800 dark:text-blue-200'>
            Training Information
          </h4>
        </div>
        <ul className='text-sm text-blue-700 dark:text-blue-300 space-y-1'>
          <li>
            • Training uses the GoEmotions dataset with 28 emotion categories
          </li>
          <li>• GPU training is recommended for faster performance</li>
          <li>
            • Training time varies from 10 minutes (GPU) to 2+ hours (CPU)
          </li>
          <li>• Models are automatically saved and versioned</li>
          <li>• You can stop training at any time</li>
        </ul>
      </div>
    </div>
  );
};

export default ModelTrainer;
