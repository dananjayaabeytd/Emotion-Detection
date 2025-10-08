import { useState, useEffect } from 'react';
import { emotionApi } from '../services/api';
import {
  Database,
  Download,
  Trash2,
  CheckCircle,
  AlertCircle,
  RefreshCw,
  Calendar,
  HardDrive,
  Cpu,
  TrendingUp,
  Star,
} from 'lucide-react';

const ModelManager = ({ onModelChange }) => {
  const [models, setModels] = useState([]);
  const [currentModel, setCurrentModel] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);
  const [selectedModel, setSelectedModel] = useState(null);
  const [isLoadingModel, setIsLoadingModel] = useState(false);

  useEffect(() => {
    loadModels();
  }, []);

  const loadModels = async () => {
    setIsLoading(true);
    setError(null);

    try {
      const [modelsResult, statusResult] = await Promise.all([
        emotionApi.listModels(),
        emotionApi.getModelStatus(),
      ]);

      setModels(modelsResult.models || []);
      setCurrentModel(modelsResult.current_model || null);
    } catch (err) {
      setError(err.message);
    } finally {
      setIsLoading(false);
    }
  };

  const loadModel = async modelName => {
    setIsLoadingModel(true);
    setError(null);

    try {
      const result = await emotionApi.loadModel(modelName);

      if (result.message) {
        setCurrentModel(modelName);
        await loadModels(); // Refresh the list

        if (onModelChange) {
          onModelChange(modelName);
        }
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setIsLoadingModel(false);
    }
  };

  const formatDate = timestamp => {
    return new Date(timestamp * 1000).toLocaleString();
  };

  const formatFileSize = sizeMB => {
    if (sizeMB < 1) {
      return `${(sizeMB * 1024).toFixed(1)} KB`;
    } else if (sizeMB > 1024) {
      return `${(sizeMB / 1024).toFixed(1)} GB`;
    }
    return `${sizeMB.toFixed(1)} MB`;
  };

  const getModelTypeIcon = type => {
    if (type.includes('roberta')) {
      return '🤖';
    } else if (type.includes('bert')) {
      return '🧠';
    }
    return '⚡';
  };

  const getAccuracyColor = accuracy => {
    if (!accuracy) return 'text-gray-500';

    if (accuracy >= 0.8) return 'text-green-600';
    if (accuracy >= 0.7) return 'text-yellow-600';
    return 'text-red-600';
  };

  const getDeviceColor = device => {
    if (device?.includes('cuda')) {
      return 'text-green-600 bg-green-100 dark:bg-green-900/30';
    }
    return 'text-blue-600 bg-blue-100 dark:bg-blue-900/30';
  };

  return (
    <div className='card p-6 space-y-6'>
      {/* Header */}
      <div className='flex items-center justify-between'>
        <div className='flex items-center gap-3'>
          <div className='p-2 bg-green-100 dark:bg-green-900/30 rounded-lg'>
            <Database className='w-6 h-6 text-green-600 dark:text-green-400' />
          </div>
          <div>
            <h2 className='text-xl font-semibold text-gray-900 dark:text-gray-100'>
              Model Manager
            </h2>
            <p className='text-sm text-gray-600 dark:text-gray-400'>
              Manage and switch between trained models
            </p>
          </div>
        </div>

        <button
          onClick={loadModels}
          disabled={isLoading}
          className='p-2 text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200 transition-colors'
          title='Refresh models'
        >
          <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`} />
        </button>
      </div>

      {/* Current Model Info */}
      {currentModel && (
        <div className='p-4 bg-primary-50 dark:bg-primary-900/20 rounded-lg border border-primary-200 dark:border-primary-800'>
          <div className='flex items-center gap-2 mb-2'>
            <Star className='w-5 h-5 text-primary-600 dark:text-primary-400' />
            <h3 className='font-medium text-primary-800 dark:text-primary-200'>
              Currently Active Model
            </h3>
          </div>
          <p className='text-primary-700 dark:text-primary-300 font-mono text-sm'>
            {currentModel}
          </p>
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

      {/* Models List */}
      {models.length === 0 && !isLoading ? (
        <div className='text-center py-8'>
          <Database className='w-16 h-16 text-gray-300 dark:text-gray-600 mx-auto mb-4' />
          <p className='text-gray-500 dark:text-gray-400 mb-2'>
            No trained models found
          </p>
          <p className='text-sm text-gray-400 dark:text-gray-500'>
            Train your first model to get started
          </p>
        </div>
      ) : (
        <div className='space-y-4'>
          <h3 className='font-medium text-gray-900 dark:text-gray-100 flex items-center gap-2'>
            <Database className='w-5 h-5' />
            Available Models ({models.length})
          </h3>

          <div className='space-y-3'>
            {models.map((model, index) => (
              <div
                key={model.name}
                className={`p-4 border rounded-lg transition-all duration-200 hover:shadow-md ${
                  model.name === currentModel
                    ? 'border-primary-300 bg-primary-50 dark:bg-primary-900/20 dark:border-primary-700'
                    : 'border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800'
                }`}
              >
                <div className='flex items-start justify-between'>
                  <div className='flex-1 space-y-3'>
                    {/* Model Header */}
                    <div className='flex items-center gap-3'>
                      <div className='text-2xl'>
                        {getModelTypeIcon(model.type)}
                      </div>
                      <div className='flex-1 min-w-0'>
                        <h4 className='font-medium text-gray-900 dark:text-gray-100 truncate'>
                          {model.name}
                        </h4>
                        <p className='text-sm text-gray-600 dark:text-gray-400'>
                          {model.type}
                        </p>
                      </div>

                      {model.name === currentModel && (
                        <div className='flex items-center gap-1 px-2 py-1 bg-green-100 dark:bg-green-900/30 text-green-800 dark:text-green-200 text-xs font-medium rounded'>
                          <CheckCircle className='w-3 h-3' />
                          Active
                        </div>
                      )}
                    </div>

                    {/* Model Metrics */}
                    <div className='grid grid-cols-2 md:grid-cols-4 gap-4'>
                      <div className='space-y-1'>
                        <div className='flex items-center gap-1'>
                          <TrendingUp className='w-4 h-4 text-gray-500' />
                          <span className='text-xs text-gray-500 dark:text-gray-400'>
                            Accuracy
                          </span>
                        </div>
                        <p
                          className={`font-medium ${getAccuracyColor(
                            model.accuracy
                          )}`}
                        >
                          {model.accuracy
                            ? `${(model.accuracy * 100).toFixed(1)}%`
                            : 'N/A'}
                        </p>
                      </div>

                      <div className='space-y-1'>
                        <div className='flex items-center gap-1'>
                          <TrendingUp className='w-4 h-4 text-gray-500' />
                          <span className='text-xs text-gray-500 dark:text-gray-400'>
                            F1 Score
                          </span>
                        </div>
                        <p
                          className={`font-medium ${getAccuracyColor(
                            model.f1_score
                          )}`}
                        >
                          {model.f1_score ? model.f1_score.toFixed(3) : 'N/A'}
                        </p>
                      </div>

                      <div className='space-y-1'>
                        <div className='flex items-center gap-1'>
                          <HardDrive className='w-4 h-4 text-gray-500' />
                          <span className='text-xs text-gray-500 dark:text-gray-400'>
                            Size
                          </span>
                        </div>
                        <p className='font-medium text-gray-700 dark:text-gray-300'>
                          {formatFileSize(model.size_mb)}
                        </p>
                      </div>

                      <div className='space-y-1'>
                        <div className='flex items-center gap-1'>
                          <Calendar className='w-4 h-4 text-gray-500' />
                          <span className='text-xs text-gray-500 dark:text-gray-400'>
                            Created
                          </span>
                        </div>
                        <p className='font-medium text-gray-700 dark:text-gray-300 text-sm'>
                          {formatDate(model.created_at)}
                        </p>
                      </div>
                    </div>

                    {/* Device Info */}
                    <div className='flex items-center gap-2'>
                      <Cpu className='w-4 h-4 text-gray-500' />
                      <span className='text-xs text-gray-500 dark:text-gray-400'>
                        Trained on:
                      </span>
                      <span
                        className={`emotion-badge ${getDeviceColor(
                          model.device
                        )}`}
                      >
                        {model.device?.toUpperCase() || 'Unknown'}
                      </span>
                    </div>
                  </div>

                  {/* Actions */}
                  <div className='flex flex-col gap-2 ml-4'>
                    {model.name !== currentModel && (
                      <button
                        onClick={() => loadModel(model.name)}
                        disabled={isLoadingModel}
                        className='btn-primary flex items-center gap-1 text-sm px-3 py-1'
                      >
                        <Download className='w-3 h-3' />
                        Load
                      </button>
                    )}

                    <button
                      onClick={() =>
                        setSelectedModel(
                          model.name === selectedModel ? null : model.name
                        )
                      }
                      className='btn-secondary flex items-center gap-1 text-sm px-3 py-1'
                    >
                      <AlertCircle className='w-3 h-3' />
                      Details
                    </button>
                  </div>
                </div>

                {/* Expanded Details */}
                {selectedModel === model.name && (
                  <div className='mt-4 pt-4 border-t border-gray-200 dark:border-gray-700 space-y-3'>
                    <h5 className='font-medium text-gray-900 dark:text-gray-100'>
                      Model Details
                    </h5>

                    <div className='grid md:grid-cols-2 gap-4 text-sm'>
                      <div>
                        <h6 className='font-medium text-gray-700 dark:text-gray-300 mb-2'>
                          Performance Metrics
                        </h6>
                        <div className='space-y-1 text-gray-600 dark:text-gray-400'>
                          <div className='flex justify-between'>
                            <span>Accuracy:</span>
                            <span>
                              {model.accuracy
                                ? `${(model.accuracy * 100).toFixed(2)}%`
                                : 'N/A'}
                            </span>
                          </div>
                          <div className='flex justify-between'>
                            <span>F1 Score:</span>
                            <span>
                              {model.f1_score
                                ? model.f1_score.toFixed(4)
                                : 'N/A'}
                            </span>
                          </div>
                          <div className='flex justify-between'>
                            <span>Model Size:</span>
                            <span>{formatFileSize(model.size_mb)}</span>
                          </div>
                        </div>
                      </div>

                      <div>
                        <h6 className='font-medium text-gray-700 dark:text-gray-300 mb-2'>
                          Training Info
                        </h6>
                        <div className='space-y-1 text-gray-600 dark:text-gray-400'>
                          <div className='flex justify-between'>
                            <span>Base Model:</span>
                            <span className='font-mono text-xs'>
                              {model.type}
                            </span>
                          </div>
                          <div className='flex justify-between'>
                            <span>Device:</span>
                            <span className='uppercase'>{model.device}</span>
                          </div>
                          <div className='flex justify-between'>
                            <span>Created:</span>
                            <span>
                              {new Date(
                                model.created_at * 1000
                              ).toLocaleDateString()}
                            </span>
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Actions for expanded model */}
                    <div className='flex gap-2 pt-2'>
                      {model.name !== currentModel && (
                        <button
                          onClick={() => loadModel(model.name)}
                          disabled={isLoadingModel}
                          className='btn-primary flex items-center gap-2'
                        >
                          {isLoadingModel ? (
                            <RefreshCw className='w-4 h-4 animate-spin' />
                          ) : (
                            <Download className='w-4 h-4' />
                          )}
                          {isLoadingModel ? 'Loading...' : 'Load Model'}
                        </button>
                      )}
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {isLoading && (
        <div className='text-center py-8'>
          <div className='animate-spin w-8 h-8 border-2 border-primary-600 border-t-transparent rounded-full mx-auto mb-4'></div>
          <p className='text-gray-500 dark:text-gray-400'>Loading models...</p>
        </div>
      )}
    </div>
  );
};

export default ModelManager;
