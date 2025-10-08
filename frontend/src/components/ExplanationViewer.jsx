import { useState } from 'react';
import { emotionApi } from '../services/api';
import {
  Eye,
  Loader2,
  AlertCircle,
  TrendingUp,
  TrendingDown,
  Info,
  RefreshCw,
} from 'lucide-react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  Cell,
} from 'recharts';

const ExplanationViewer = ({ text, emotions, modelName = 'default' }) => {
  const [isLoading, setIsLoading] = useState(false);
  const [explanation, setExplanation] = useState(null);
  const [error, setError] = useState(null);
  const [selectedMethod, setSelectedMethod] = useState('shap');

  const generateExplanation = async (method = selectedMethod) => {
    if (!text?.trim()) {
      setError('No text to explain. Analyze some text first.');
      return;
    }

    setIsLoading(true);
    setError(null);

    try {
      const result = await emotionApi.explainPrediction(
        text,
        modelName,
        method
      );
      setExplanation(result);
    } catch (err) {
      setError(err.message);
      setExplanation(null);
    } finally {
      setIsLoading(false);
    }
  };

  const getImportanceColor = importance => {
    const abs = Math.abs(importance);
    if (importance > 0) {
      // Positive importance (supports the emotion)
      if (abs > 0.5) return 'bg-green-600';
      if (abs > 0.3) return 'bg-green-500';
      if (abs > 0.1) return 'bg-green-400';
      return 'bg-green-300';
    } else {
      // Negative importance (opposes the emotion)
      if (abs > 0.5) return 'bg-red-600';
      if (abs > 0.3) return 'bg-red-500';
      if (abs > 0.1) return 'bg-red-400';
      return 'bg-red-300';
    }
  };

  const getImportanceTextColor = importance => {
    const abs = Math.abs(importance);
    if (importance > 0) {
      if (abs > 0.3) return 'text-white';
      return 'text-green-800';
    } else {
      if (abs > 0.3) return 'text-white';
      return 'text-red-800';
    }
  };

  const prepareChartData = () => {
    if (!explanation?.features) return [];

    return explanation.features
      .slice(0, 10) // Top 10 most important features
      .map(feature => ({
        word:
          feature.word.length > 12
            ? feature.word.substring(0, 12) + '...'
            : feature.word,
        importance: Math.abs(feature.importance),
        direction: feature.importance > 0 ? 'Supporting' : 'Opposing',
        originalImportance: feature.importance,
      }))
      .sort((a, b) => b.importance - a.importance);
  };

  const CustomTooltip = ({ active, payload, label }) => {
    if (active && payload && payload.length) {
      const data = payload[0].payload;
      return (
        <div className='bg-white dark:bg-gray-800 p-3 border border-gray-200 dark:border-gray-700 rounded-lg shadow-lg'>
          <p className='font-medium text-gray-900 dark:text-gray-100'>
            {label}
          </p>
          <p
            className={`text-sm ${
              data.direction === 'Supporting'
                ? 'text-green-600'
                : 'text-red-600'
            }`}
          >
            {data.direction}: {data.originalImportance.toFixed(4)}
          </p>
        </div>
      );
    }
    return null;
  };

  if (!text && !emotions) {
    return (
      <div className='card p-6'>
        <div className='flex items-center gap-3 mb-4'>
          <div className='p-2 bg-indigo-100 dark:bg-indigo-900/30 rounded-lg'>
            <Eye className='w-6 h-6 text-indigo-600 dark:text-indigo-400' />
          </div>
          <div>
            <h2 className='text-xl font-semibold text-gray-900 dark:text-gray-100'>
              Explanation Viewer
            </h2>
            <p className='text-sm text-gray-600 dark:text-gray-400'>
              Understand AI predictions with SHAP/LIME explanations
            </p>
          </div>
        </div>

        <div className='text-center py-8'>
          <Eye className='w-16 h-16 text-gray-300 dark:text-gray-600 mx-auto mb-4' />
          <p className='text-gray-500 dark:text-gray-400'>
            Analyze some text first to generate explanations.
          </p>
        </div>
      </div>
    );
  }

  const chartData = prepareChartData();

  return (
    <div className='card p-6 space-y-6'>
      {/* Header */}
      <div className='flex items-center justify-between'>
        <div className='flex items-center gap-3'>
          <div className='p-2 bg-indigo-100 dark:bg-indigo-900/30 rounded-lg'>
            <Eye className='w-6 h-6 text-indigo-600 dark:text-indigo-400' />
          </div>
          <div>
            <h2 className='text-xl font-semibold text-gray-900 dark:text-gray-100'>
              Explanation Viewer
            </h2>
            <p className='text-sm text-gray-600 dark:text-gray-400'>
              AI model interpretability and feature importance
            </p>
          </div>
        </div>

        <button
          onClick={() => generateExplanation()}
          disabled={isLoading || !text?.trim()}
          className='p-2 text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200 transition-colors'
          title='Regenerate explanation'
        >
          <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`} />
        </button>
      </div>

      {/* Method Selection */}
      <div>
        <label className='block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2'>
          Explanation Method
        </label>
        <div className='flex gap-2'>
          <button
            onClick={() => setSelectedMethod('shap')}
            className={`px-4 py-2 rounded-md text-sm font-medium transition-colors ${
              selectedMethod === 'shap'
                ? 'bg-indigo-600 text-white'
                : 'bg-gray-200 dark:bg-gray-700 text-gray-700 dark:text-gray-300 hover:bg-gray-300 dark:hover:bg-gray-600'
            }`}
          >
            SHAP
          </button>
          <button
            onClick={() => setSelectedMethod('lime')}
            className={`px-4 py-2 rounded-md text-sm font-medium transition-colors ${
              selectedMethod === 'lime'
                ? 'bg-indigo-600 text-white'
                : 'bg-gray-200 dark:bg-gray-700 text-gray-700 dark:text-gray-300 hover:bg-gray-300 dark:hover:bg-gray-600'
            }`}
          >
            LIME
          </button>
        </div>
        <p className='mt-1 text-xs text-gray-500 dark:text-gray-400'>
          {selectedMethod === 'shap'
            ? 'SHAP provides unified framework for feature importance'
            : 'LIME explains individual predictions through local approximations'}
        </p>
      </div>

      {/* Generate Button */}
      <button
        onClick={() => generateExplanation()}
        disabled={!text?.trim() || isLoading}
        className='btn-primary flex items-center gap-2 w-full'
      >
        {isLoading ? (
          <Loader2 className='w-4 h-4 animate-spin' />
        ) : (
          <Eye className='w-4 h-4' />
        )}
        {isLoading ? 'Generating Explanation...' : 'Generate Explanation'}
      </button>

      {/* Error */}
      {error && (
        <div className='p-4 bg-red-100 dark:bg-red-900/30 border border-red-200 dark:border-red-800 rounded-lg'>
          <div className='flex items-center gap-2'>
            <AlertCircle className='w-5 h-5 text-red-600 dark:text-red-400' />
            <p className='text-red-800 dark:text-red-200'>{error}</p>
          </div>
        </div>
      )}

      {/* Explanation Results */}
      {explanation && (
        <div className='space-y-6 animate-fade-in'>
          {/* Summary */}
          <div className='p-4 bg-indigo-50 dark:bg-indigo-900/20 rounded-lg border border-indigo-200 dark:border-indigo-800'>
            <div className='flex items-center gap-2 mb-2'>
              <Info className='w-5 h-5 text-indigo-600 dark:text-indigo-400' />
              <h3 className='font-medium text-indigo-800 dark:text-indigo-200'>
                Explanation for "{explanation.top_emotion}" emotion
              </h3>
            </div>
            <p className='text-indigo-700 dark:text-indigo-300 text-sm'>
              {explanation.explanation_summary}
            </p>
            <div className='mt-2 text-xs text-indigo-600 dark:text-indigo-400'>
              Method: {explanation.method.toUpperCase()}
            </div>
          </div>

          {/* Feature Importance Chart */}
          {chartData.length > 0 && (
            <div>
              <h3 className='font-medium text-gray-900 dark:text-gray-100 mb-4 flex items-center gap-2'>
                <TrendingUp className='w-5 h-5' />
                Feature Importance
              </h3>

              <div className='h-64 w-full'>
                <ResponsiveContainer width='100%' height='100%'>
                  <BarChart
                    data={chartData}
                    margin={{ top: 5, right: 30, left: 20, bottom: 5 }}
                  >
                    <XAxis
                      dataKey='word'
                      tick={{ fontSize: 12 }}
                      className='text-gray-600 dark:text-gray-400'
                    />
                    <YAxis
                      tick={{ fontSize: 12 }}
                      className='text-gray-600 dark:text-gray-400'
                    />
                    <Tooltip content={<CustomTooltip />} />
                    <Bar dataKey='importance' radius={4}>
                      {chartData.map((entry, index) => (
                        <Cell
                          key={`cell-${index}`}
                          fill={
                            entry.direction === 'Supporting'
                              ? '#10b981'
                              : '#ef4444'
                          }
                        />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>

              <div className='flex items-center justify-center gap-6 mt-4'>
                <div className='flex items-center gap-2'>
                  <div className='w-4 h-4 bg-green-500 rounded'></div>
                  <span className='text-sm text-gray-600 dark:text-gray-400'>
                    Supporting Emotion
                  </span>
                </div>
                <div className='flex items-center gap-2'>
                  <div className='w-4 h-4 bg-red-500 rounded'></div>
                  <span className='text-sm text-gray-600 dark:text-gray-400'>
                    Opposing Emotion
                  </span>
                </div>
              </div>
            </div>
          )}

          {/* Highlighted Text */}
          <div>
            <h3 className='font-medium text-gray-900 dark:text-gray-100 mb-4'>
              Text with Feature Highlights
            </h3>

            <div className='p-4 bg-gray-50 dark:bg-gray-900/50 rounded-lg border border-gray-200 dark:border-gray-700'>
              <div className='text-gray-800 dark:text-gray-200 leading-relaxed'>
                {explanation.features.length > 0
                  ? // Create highlighted text by replacing words with highlighted versions
                    text.split(/(\s+)/).map((word, index) => {
                      const cleanWord = word.trim().toLowerCase();
                      const feature = explanation.features.find(
                        f =>
                          f.word.toLowerCase() === cleanWord ||
                          cleanWord.includes(f.word.toLowerCase()) ||
                          f.word.toLowerCase().includes(cleanWord)
                      );

                      if (feature && word.trim()) {
                        const importance = feature.importance;
                        return (
                          <span
                            key={index}
                            className={`inline-block px-1 py-0.5 rounded text-sm font-medium ${getImportanceColor(
                              importance
                            )} ${getImportanceTextColor(importance)}`}
                            title={`${feature.word}: ${importance.toFixed(4)}`}
                          >
                            {word}
                          </span>
                        );
                      }
                      return <span key={index}>{word}</span>;
                    })
                  : text}
              </div>
            </div>

            <div className='mt-2 text-xs text-gray-500 dark:text-gray-400'>
              Hover over highlighted words to see importance scores
            </div>
          </div>

          {/* Detailed Features List */}
          <div>
            <h3 className='font-medium text-gray-900 dark:text-gray-100 mb-4'>
              Detailed Feature Analysis
            </h3>

            <div className='space-y-2'>
              {explanation.features.slice(0, 10).map((feature, index) => (
                <div
                  key={index}
                  className='flex items-center gap-4 p-3 bg-gray-50 dark:bg-gray-900/50 rounded-lg'
                >
                  <div className='flex items-center gap-2 min-w-0 flex-1'>
                    <div
                      className={`w-2 h-2 rounded-full ${
                        feature.importance > 0 ? 'bg-green-500' : 'bg-red-500'
                      }`}
                    ></div>
                    <span className='font-mono text-sm text-gray-800 dark:text-gray-200 truncate'>
                      "{feature.word}"
                    </span>
                  </div>

                  <div className='flex items-center gap-3'>
                    <div className='flex items-center gap-1'>
                      {feature.importance > 0 ? (
                        <TrendingUp className='w-4 h-4 text-green-600' />
                      ) : (
                        <TrendingDown className='w-4 h-4 text-red-600' />
                      )}
                      <span
                        className={`text-sm font-medium ${
                          feature.importance > 0
                            ? 'text-green-600'
                            : 'text-red-600'
                        }`}
                      >
                        {feature.importance > 0 ? '+' : ''}
                        {feature.importance.toFixed(4)}
                      </span>
                    </div>

                    <div className='w-20'>
                      <div className='progress-bar h-1'>
                        <div
                          className={`progress-fill ${
                            feature.importance > 0
                              ? 'bg-green-500'
                              : 'bg-red-500'
                          }`}
                          style={{
                            width: `${Math.abs(feature.importance) * 100}%`,
                          }}
                        ></div>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Method Info */}
          <div className='p-4 bg-blue-50 dark:bg-blue-900/20 rounded-lg border border-blue-200 dark:border-blue-800'>
            <h4 className='font-medium text-blue-800 dark:text-blue-200 mb-2'>
              About {explanation.method.toUpperCase()} Explanations
            </h4>
            <p className='text-blue-700 dark:text-blue-300 text-sm'>
              {explanation.method === 'shap'
                ? 'SHAP (SHapley Additive exPlanations) provides a unified measure of feature importance based on cooperative game theory. Positive values support the predicted emotion, negative values oppose it.'
                : 'LIME (Local Interpretable Model-agnostic Explanations) explains individual predictions by learning an interpretable model locally around the prediction.'}
            </p>
          </div>
        </div>
      )}
    </div>
  );
};

export default ExplanationViewer;
