import { useState, useEffect } from 'react';
import { emotionApi } from '../services/api';
import { Brain, Loader2, AlertCircle, TrendingUp, Heart } from 'lucide-react';

const EmotionAnalyzer = ({ onEmotionChange }) => {
  const [text, setText] = useState('');
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [results, setResults] = useState(null);
  const [error, setError] = useState(null);
  const [selectedModel, setSelectedModel] = useState('default');
  const [availableModels, setAvailableModels] = useState([]);

  // Load available models on mount
  useEffect(() => {
    loadAvailableModels();
  }, []);

  const loadAvailableModels = async () => {
    try {
      const response = await emotionApi.listModels();
      setAvailableModels(response.models || []);
    } catch (err) {
      console.error('Failed to load models:', err);
    }
  };

  const analyzeEmotion = async () => {
    if (!text.trim()) {
      setError('Please enter some text to analyze');
      return;
    }

    setIsAnalyzing(true);
    setError(null);

    try {
      const result = await emotionApi.predictEmotion(text, selectedModel);
      setResults(result);

      // Convert emotions to object format for reactions
      const emotionProbs = {};
      result.emotions.forEach(emotion => {
        emotionProbs[emotion.emotion] = emotion.probability;
      });

      // Notify parent component about emotion change
      if (onEmotionChange) {
        onEmotionChange(emotionProbs, result);
      }
    } catch (err) {
      setError(err.message);
      setResults(null);
    } finally {
      setIsAnalyzing(false);
    }
  };

  const getEmotionColor = emotion => {
    const colorMap = {
      joy: 'text-yellow-600 bg-yellow-100 dark:bg-yellow-900/30',
      sadness: 'text-blue-600 bg-blue-100 dark:bg-blue-900/30',
      anger: 'text-red-600 bg-red-100 dark:bg-red-900/30',
      fear: 'text-purple-600 bg-purple-100 dark:bg-purple-900/30',
      surprise: 'text-orange-600 bg-orange-100 dark:bg-orange-900/30',
      love: 'text-pink-600 bg-pink-100 dark:bg-pink-900/30',
      disgust: 'text-green-600 bg-green-100 dark:bg-green-900/30',
      neutral: 'text-gray-600 bg-gray-100 dark:bg-gray-900/30',
    };
    return colorMap[emotion] || 'text-gray-600 bg-gray-100 dark:bg-gray-900/30';
  };

  const getConfidenceIcon = level => {
    switch (level) {
      case 'very_high':
        return '🔥';
      case 'high':
        return '✨';
      case 'medium':
        return '💫';
      case 'low':
        return '💭';
      case 'very_low':
        return '🌫️';
      default:
        return '❓';
    }
  };

  const getSentimentColor = sentiment => {
    switch (sentiment) {
      case 'positive':
        return 'text-green-600 bg-green-100 dark:bg-green-900/30';
      case 'negative':
        return 'text-red-600 bg-red-100 dark:bg-red-900/30';
      case 'neutral':
        return 'text-gray-600 bg-gray-100 dark:bg-gray-900/30';
      case 'ambiguous':
        return 'text-yellow-600 bg-yellow-100 dark:bg-yellow-900/30';
      default:
        return 'text-gray-600 bg-gray-100 dark:bg-gray-900/30';
    }
  };

  return (
    <div className='card p-6 space-y-6'>
      <div className='flex items-center gap-3'>
        <div className='p-2 bg-primary-100 dark:bg-primary-900/30 rounded-lg'>
          <Brain className='w-6 h-6 text-primary-600 dark:text-primary-400' />
        </div>
        <div>
          <h2 className='text-xl font-semibold text-gray-900 dark:text-gray-100'>
            Emotion Analyzer
          </h2>
          <p className='text-sm text-gray-600 dark:text-gray-400'>
            Analyze text to detect emotions and get contextual insights
          </p>
        </div>
      </div>

      {/* Model Selection */}
      {availableModels.length > 0 && (
        <div>
          <label className='block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2'>
            Select Model
          </label>
          <select
            value={selectedModel}
            onChange={e => setSelectedModel(e.target.value)}
            className='input'
          >
            <option value='default'>Default Model</option>
            {availableModels.map(model => (
              <option key={model.name} value={model.name}>
                {model.name} ({model.type})
              </option>
            ))}
          </select>
        </div>
      )}

      {/* Text Input */}
      <div>
        <label className='block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2'>
          Text to Analyze
        </label>
        <textarea
          value={text}
          onChange={e => setText(e.target.value)}
          placeholder='Enter text here to analyze emotions... (e.g., social media post, comment, review)'
          className='textarea'
          rows={4}
        />
        <p className='mt-1 text-xs text-gray-500 dark:text-gray-400'>
          {text.length}/2000 characters
        </p>
      </div>

      {/* Analyze Button */}
      <div className='flex gap-3'>
        <button
          onClick={analyzeEmotion}
          disabled={!text.trim() || isAnalyzing}
          className='btn-primary flex items-center gap-2 flex-1'
        >
          {isAnalyzing ? (
            <Loader2 className='w-4 h-4 animate-spin' />
          ) : (
            <TrendingUp className='w-4 h-4' />
          )}
          {isAnalyzing ? 'Analyzing...' : 'Analyze Emotions'}
        </button>
      </div>

      {/* Error Message */}
      {error && (
        <div className='p-4 bg-red-100 dark:bg-red-900/30 border border-red-200 dark:border-red-800 rounded-lg'>
          <div className='flex items-center gap-2'>
            <AlertCircle className='w-5 h-5 text-red-600 dark:text-red-400' />
            <p className='text-red-800 dark:text-red-200'>{error}</p>
          </div>
        </div>
      )}

      {/* Results */}
      {results && (
        <div className='space-y-6 animate-fade-in'>
          {/* Top Emotion & Sentiment */}
          <div className='grid grid-cols-1 md:grid-cols-2 gap-4'>
            <div className='p-4 bg-gradient-to-r from-primary-50 to-purple-50 dark:from-primary-900/20 dark:to-purple-900/20 rounded-lg border border-primary-200 dark:border-primary-800'>
              <div className='flex items-center gap-2 mb-2'>
                <Heart className='w-5 h-5 text-primary-600 dark:text-primary-400' />
                <h3 className='font-medium text-gray-900 dark:text-gray-100'>
                  Primary Emotion
                </h3>
              </div>
              <div
                className={`emotion-badge ${getEmotionColor(
                  results.top_emotion
                )} text-lg font-semibold`}
              >
                {results.top_emotion.replace('_', ' ').toUpperCase()}
              </div>
            </div>

            <div className='p-4 bg-gradient-to-r from-green-50 to-blue-50 dark:from-green-900/20 dark:to-blue-900/20 rounded-lg border border-green-200 dark:border-green-800'>
              <h3 className='font-medium text-gray-900 dark:text-gray-100 mb-2'>
                Overall Sentiment
              </h3>
              <div
                className={`emotion-badge ${getSentimentColor(
                  results.sentiment
                )} text-lg font-semibold`}
              >
                {results.sentiment.toUpperCase()}
              </div>
            </div>
          </div>

          {/* Emotion Breakdown */}
          <div>
            <h3 className='font-medium text-gray-900 dark:text-gray-100 mb-4 flex items-center gap-2'>
              <TrendingUp className='w-5 h-5' />
              Emotion Breakdown
            </h3>
            <div className='space-y-3'>
              {results.emotions.slice(0, 8).map((emotion, index) => (
                <div key={emotion.emotion} className='flex items-center gap-4'>
                  <div className='w-20 text-sm font-medium text-gray-700 dark:text-gray-300 capitalize'>
                    {emotion.emotion}
                  </div>
                  <div className='flex-1'>
                    <div className='progress-bar'>
                      <div
                        className={`progress-fill ${
                          emotion.probability > 0.6
                            ? 'bg-green-500'
                            : emotion.probability > 0.3
                            ? 'bg-yellow-500'
                            : 'bg-gray-400'
                        }`}
                        style={{ width: `${emotion.probability * 100}%` }}
                      ></div>
                    </div>
                  </div>
                  <div className='flex items-center gap-2 w-16 text-sm'>
                    <span className='text-gray-600 dark:text-gray-400'>
                      {(emotion.probability * 100).toFixed(1)}%
                    </span>
                    <span>{getConfidenceIcon(emotion.confidence_level)}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Processing Info */}
          <div className='text-xs text-gray-500 dark:text-gray-400 flex items-center gap-4'>
            <span>Processing time: {results.processing_time}s</span>
            <span>Model: {selectedModel}</span>
          </div>
        </div>
      )}
    </div>
  );
};

export default EmotionAnalyzer;
