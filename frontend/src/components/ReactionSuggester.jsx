import { useState, useEffect } from 'react';
import { emotionApi } from '../services/api';
import { Smile, Shield, AlertTriangle, Info, RefreshCw } from 'lucide-react';

const ReactionSuggester = ({ emotions, text = '' }) => {
  const [reactions, setReactions] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);
  const [reasoning, setReasoning] = useState('');
  const [stats, setStats] = useState({ allowed: 0, blocked: 0 });
  const [showGuidelines, setShowGuidelines] = useState(false);
  const [guidelines, setGuidelines] = useState(null);

  // Auto-suggest reactions when emotions change
  useEffect(() => {
    if (emotions && Object.keys(emotions).length > 0) {
      suggestReactions();
    }
  }, [emotions]);

  const suggestReactions = async () => {
    if (!emotions || Object.keys(emotions).length === 0) {
      return;
    }

    setIsLoading(true);
    setError(null);

    try {
      const result = await emotionApi.suggestReactions(emotions, text);
      setReactions(result.reactions || []);
      setReasoning(result.reasoning || '');
      setStats({
        allowed: result.allowed_count || 0,
        blocked: result.blocked_count || 0,
      });
    } catch (err) {
      setError(err.message);
      setReactions([]);
    } finally {
      setIsLoading(false);
    }
  };

  const loadGuidelines = async () => {
    if (guidelines) {
      setShowGuidelines(!showGuidelines);
      return;
    }

    try {
      const result = await emotionApi.getReactionGuidelines();
      setGuidelines(result);
      setShowGuidelines(true);
    } catch (err) {
      console.error('Failed to load guidelines:', err);
    }
  };

  const getEmojiSize = intensity => {
    switch (intensity) {
      case 'high':
        return 'text-2xl';
      case 'medium':
        return 'text-xl';
      case 'low':
        return 'text-lg';
      default:
        return 'text-xl';
    }
  };

  const getCategoryColor = category => {
    const colorMap = {
      love: 'border-pink-300 bg-pink-50 dark:bg-pink-900/20',
      approval: 'border-green-300 bg-green-50 dark:bg-green-900/20',
      joy: 'border-yellow-300 bg-yellow-50 dark:bg-yellow-900/20',
      celebration: 'border-orange-300 bg-orange-50 dark:bg-orange-900/20',
      excitement: 'border-purple-300 bg-purple-50 dark:bg-purple-900/20',
      support: 'border-blue-300 bg-blue-50 dark:bg-blue-900/20',
      encouragement: 'border-indigo-300 bg-indigo-50 dark:bg-indigo-900/20',
      humor: 'border-red-300 bg-red-50 dark:bg-red-900/20',
      contemplation: 'border-gray-300 bg-gray-50 dark:bg-gray-900/20',
      neutral: 'border-gray-300 bg-gray-50 dark:bg-gray-900/20',
      uncertainty: 'border-gray-400 bg-gray-100 dark:bg-gray-800/20',
      other: 'border-gray-300 bg-gray-50 dark:bg-gray-900/20',
    };
    return colorMap[category] || colorMap.other;
  };

  if (!emotions || Object.keys(emotions).length === 0) {
    return (
      <div className='card p-6'>
        <div className='flex items-center gap-3 mb-4'>
          <div className='p-2 bg-orange-100 dark:bg-orange-900/30 rounded-lg'>
            <Smile className='w-6 h-6 text-orange-600 dark:text-orange-400' />
          </div>
          <div>
            <h2 className='text-xl font-semibold text-gray-900 dark:text-gray-100'>
              Reaction Suggestions
            </h2>
            <p className='text-sm text-gray-600 dark:text-gray-400'>
              Analyze text first to get emoji reaction suggestions
            </p>
          </div>
        </div>

        <div className='text-center py-8'>
          <Smile className='w-16 h-16 text-gray-300 dark:text-gray-600 mx-auto mb-4' />
          <p className='text-gray-500 dark:text-gray-400'>
            No emotions detected yet. Analyze some text to get reaction
            suggestions.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className='card p-6 space-y-6'>
      {/* Header */}
      <div className='flex items-center justify-between'>
        <div className='flex items-center gap-3'>
          <div className='p-2 bg-orange-100 dark:bg-orange-900/30 rounded-lg'>
            <Smile className='w-6 h-6 text-orange-600 dark:text-orange-400' />
          </div>
          <div>
            <h2 className='text-xl font-semibold text-gray-900 dark:text-gray-100'>
              Reaction Suggestions
            </h2>
            <p className='text-sm text-gray-600 dark:text-gray-400'>
              Contextually appropriate emoji reactions
            </p>
          </div>
        </div>

        <div className='flex items-center gap-2'>
          <button
            onClick={suggestReactions}
            disabled={isLoading}
            className='p-2 text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200 transition-colors'
            title='Refresh suggestions'
          >
            <RefreshCw
              className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`}
            />
          </button>
          <button
            onClick={loadGuidelines}
            className='p-2 text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200 transition-colors'
            title='View guidelines'
          >
            <Info className='w-4 h-4' />
          </button>
        </div>
      </div>

      {/* Stats */}
      <div className='grid grid-cols-2 gap-4'>
        <div className='p-4 bg-green-50 dark:bg-green-900/20 rounded-lg border border-green-200 dark:border-green-800'>
          <div className='flex items-center gap-2'>
            <Shield className='w-5 h-5 text-green-600 dark:text-green-400' />
            <span className='text-sm font-medium text-green-800 dark:text-green-200'>
              Allowed Reactions
            </span>
          </div>
          <p className='text-2xl font-bold text-green-700 dark:text-green-300 mt-1'>
            {stats.allowed}
          </p>
        </div>

        <div className='p-4 bg-red-50 dark:bg-red-900/20 rounded-lg border border-red-200 dark:border-red-800'>
          <div className='flex items-center gap-2'>
            <AlertTriangle className='w-5 h-5 text-red-600 dark:text-red-400' />
            <span className='text-sm font-medium text-red-800 dark:text-red-200'>
              Blocked Reactions
            </span>
          </div>
          <p className='text-2xl font-bold text-red-700 dark:text-red-300 mt-1'>
            {stats.blocked}
          </p>
        </div>
      </div>

      {/* Reasoning */}
      {reasoning && (
        <div className='p-4 bg-blue-50 dark:bg-blue-900/20 rounded-lg border border-blue-200 dark:border-blue-800'>
          <h3 className='font-medium text-blue-800 dark:text-blue-200 mb-2'>
            AI Reasoning
          </h3>
          <p className='text-blue-700 dark:text-blue-300 text-sm'>
            {reasoning}
          </p>
        </div>
      )}

      {/* Error */}
      {error && (
        <div className='p-4 bg-red-100 dark:bg-red-900/30 border border-red-200 dark:border-red-800 rounded-lg'>
          <div className='flex items-center gap-2'>
            <AlertTriangle className='w-5 h-5 text-red-600 dark:text-red-400' />
            <p className='text-red-800 dark:text-red-200'>{error}</p>
          </div>
        </div>
      )}

      {/* Reactions Grid */}
      {reactions.length > 0 && (
        <div>
          <h3 className='font-medium text-gray-900 dark:text-gray-100 mb-4'>
            Suggested Reactions
          </h3>

          <div className='grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3'>
            {reactions.map((reaction, index) => (
              <div
                key={index}
                className={`
                  relative p-4 rounded-lg border-2 transition-all duration-200 hover:scale-105
                  ${
                    reaction.allowed
                      ? `${getCategoryColor(
                          reaction.category
                        )} cursor-pointer hover:shadow-md`
                      : 'border-red-200 bg-red-50 dark:bg-red-900/20 opacity-60'
                  }
                `}
                title={`${reaction.name} - ${reaction.reason}`}
              >
                {/* Blocked indicator */}
                {!reaction.allowed && (
                  <div className='absolute -top-1 -right-1 w-5 h-5 bg-red-500 rounded-full flex items-center justify-center'>
                    <span className='text-white text-xs'>✕</span>
                  </div>
                )}

                <div className='text-center'>
                  <div className={`${getEmojiSize(reaction.intensity)} mb-2`}>
                    {reaction.emoji}
                  </div>
                  <p className='text-xs font-medium text-gray-700 dark:text-gray-300 capitalize'>
                    {reaction.name.replace('_', ' ')}
                  </p>
                  <p className='text-xs text-gray-500 dark:text-gray-400 mt-1 leading-tight'>
                    {reaction.reason}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Guidelines */}
      {showGuidelines && guidelines && (
        <div className='space-y-4 border-t border-gray-200 dark:border-gray-700 pt-6'>
          <h3 className='font-medium text-gray-900 dark:text-gray-100 flex items-center gap-2'>
            <Info className='w-5 h-5' />
            Reaction Guidelines
          </h3>

          <div className='grid md:grid-cols-3 gap-4'>
            <div className='p-4 bg-green-50 dark:bg-green-900/20 rounded-lg'>
              <h4 className='font-medium text-green-800 dark:text-green-200 mb-2'>
                Positive Emotions
              </h4>
              <p className='text-sm text-green-700 dark:text-green-300 mb-2'>
                {guidelines.positive_emotions.description}
              </p>
              <div className='flex flex-wrap gap-1'>
                {guidelines.positive_emotions.typical_reactions.map(
                  (emoji, idx) => (
                    <span key={idx} className='text-lg'>
                      {emoji}
                    </span>
                  )
                )}
              </div>
            </div>

            <div className='p-4 bg-red-50 dark:bg-red-900/20 rounded-lg'>
              <h4 className='font-medium text-red-800 dark:text-red-200 mb-2'>
                Negative Emotions
              </h4>
              <p className='text-sm text-red-700 dark:text-red-300 mb-2'>
                {guidelines.negative_emotions.description}
              </p>
              <div className='space-y-2'>
                <div>
                  <p className='text-xs text-red-600 dark:text-red-400'>
                    Allowed:
                  </p>
                  <div className='flex flex-wrap gap-1'>
                    {guidelines.negative_emotions.typical_reactions.map(
                      (emoji, idx) => (
                        <span key={idx} className='text-lg'>
                          {emoji}
                        </span>
                      )
                    )}
                  </div>
                </div>
                <div>
                  <p className='text-xs text-red-600 dark:text-red-400'>
                    Blocked:
                  </p>
                  <div className='flex flex-wrap gap-1'>
                    {guidelines.negative_emotions.blocked_reactions.map(
                      (emoji, idx) => (
                        <span key={idx} className='text-lg opacity-60'>
                          {emoji}
                        </span>
                      )
                    )}
                  </div>
                </div>
              </div>
            </div>

            <div className='p-4 bg-gray-50 dark:bg-gray-900/20 rounded-lg'>
              <h4 className='font-medium text-gray-800 dark:text-gray-200 mb-2'>
                Neutral Emotions
              </h4>
              <p className='text-sm text-gray-700 dark:text-gray-300 mb-2'>
                {guidelines.neutral_emotions.description}
              </p>
              <div className='flex flex-wrap gap-1'>
                {guidelines.neutral_emotions.typical_reactions.map(
                  (emoji, idx) => (
                    <span key={idx} className='text-lg'>
                      {emoji}
                    </span>
                  )
                )}
              </div>
            </div>
          </div>

          <div className='p-4 bg-blue-50 dark:bg-blue-900/20 rounded-lg'>
            <h4 className='font-medium text-blue-800 dark:text-blue-200 mb-3'>
              Key Filtering Rules
            </h4>
            <ul className='space-y-1'>
              {guidelines.filtering_rules.map((rule, idx) => (
                <li
                  key={idx}
                  className='text-sm text-blue-700 dark:text-blue-300 flex items-start gap-2'
                >
                  <span className='text-blue-500 mt-0.5'>•</span>
                  {rule}
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}

      {isLoading && reactions.length === 0 && (
        <div className='text-center py-8'>
          <div className='animate-spin w-8 h-8 border-2 border-primary-600 border-t-transparent rounded-full mx-auto mb-4'></div>
          <p className='text-gray-500 dark:text-gray-400'>
            Analyzing emotions and suggesting reactions...
          </p>
        </div>
      )}
    </div>
  );
};

export default ReactionSuggester;
