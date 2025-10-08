import { useState, useEffect } from 'react';
import {
  Brain,
  Moon,
  Sun,
  Settings,
  Heart,
  Zap,
  Database,
  Eye,
  Menu,
  X,
} from 'lucide-react';

import EmotionAnalyzer from './components/EmotionAnalyzer';
import ReactionSuggester from './components/ReactionSuggester';
import ModelTrainer from './components/ModelTrainer';
import ExplanationViewer from './components/ExplanationViewer';
import ModelManager from './components/ModelManager';
import { emotionApi } from './services/api';

function App() {
  const [darkMode, setDarkMode] = useState(false);
  const [currentEmotions, setCurrentEmotions] = useState(null);
  const [currentText, setCurrentText] = useState('');
  const [activeTab, setActiveTab] = useState('analyze');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [apiStatus, setApiStatus] = useState('checking');

  useEffect(() => {
    // Check for saved theme preference or default to light mode
    const savedTheme = localStorage.getItem('theme');
    const prefersDark = window.matchMedia(
      '(prefers-color-scheme: dark)'
    ).matches;

    if (savedTheme === 'dark' || (!savedTheme && prefersDark)) {
      setDarkMode(true);
      document.documentElement.classList.add('dark');
    }

    // Check API health
    checkApiHealth();
  }, []);

  const checkApiHealth = async () => {
    try {
      await emotionApi.healthCheck();
      setApiStatus('connected');
    } catch (error) {
      setApiStatus('error');
      console.error('API health check failed:', error);
    }
  };

  const toggleDarkMode = () => {
    const newDarkMode = !darkMode;
    setDarkMode(newDarkMode);

    if (newDarkMode) {
      document.documentElement.classList.add('dark');
      localStorage.setItem('theme', 'dark');
    } else {
      document.documentElement.classList.remove('dark');
      localStorage.setItem('theme', 'light');
    }
  };

  const handleEmotionChange = (emotions, analysisResult) => {
    setCurrentEmotions(emotions);
    setCurrentText(analysisResult?.text || '');
  };

  const handleModelTrained = modelName => {
    console.log('Model trained:', modelName);
    // Optionally switch to model manager or show success message
  };

  const handleModelChange = modelName => {
    console.log('Model changed:', modelName);
    // Optionally refresh current analysis
  };

  const tabs = [
    {
      id: 'analyze',
      label: 'Analyze',
      icon: Brain,
      component: EmotionAnalyzer,
    },
    {
      id: 'reactions',
      label: 'Reactions',
      icon: Heart,
      component: ReactionSuggester,
    },
    {
      id: 'explain',
      label: 'Explain',
      icon: Eye,
      component: ExplanationViewer,
    },
    { id: 'train', label: 'Train', icon: Zap, component: ModelTrainer },
    { id: 'models', label: 'Models', icon: Database, component: ModelManager },
  ];

  const getStatusColor = () => {
    switch (apiStatus) {
      case 'connected':
        return 'bg-green-500';
      case 'error':
        return 'bg-red-500';
      default:
        return 'bg-yellow-500';
    }
  };

  const getStatusText = () => {
    switch (apiStatus) {
      case 'connected':
        return 'API Connected';
      case 'error':
        return 'API Error';
      default:
        return 'Connecting...';
    }
  };

  const renderActiveComponent = () => {
    const activeTabData = tabs.find(tab => tab.id === activeTab);
    const Component = activeTabData?.component;

    if (!Component) return null;

    const props = {};

    // Pass appropriate props to each component
    switch (activeTab) {
      case 'analyze':
        props.onEmotionChange = handleEmotionChange;
        break;
      case 'reactions':
        props.emotions = currentEmotions;
        props.text = currentText;
        break;
      case 'explain':
        props.text = currentText;
        props.emotions = currentEmotions;
        break;
      case 'train':
        props.onModelTrained = handleModelTrained;
        break;
      case 'models':
        props.onModelChange = handleModelChange;
        break;
    }

    return <Component {...props} />;
  };

  return (
    <div className='min-h-screen bg-gray-50 dark:bg-gray-900 transition-colors duration-200'>
      {/* Header */}
      <header className='bg-white dark:bg-gray-800 shadow-sm border-b border-gray-200 dark:border-gray-700'>
        <div className='max-w-7xl mx-auto px-4 sm:px-6 lg:px-8'>
          <div className='flex items-center justify-between h-16'>
            {/* Logo */}
            <div className='flex items-center gap-3'>
              <div className='p-2 bg-primary-100 dark:bg-primary-900/30 rounded-lg'>
                <Brain className='w-8 h-8 text-primary-600 dark:text-primary-400' />
              </div>
              <div>
                <h1 className='text-xl font-bold text-gray-900 dark:text-gray-100'>
                  Emotion-Aware Reactions
                </h1>
                <p className='text-sm text-gray-600 dark:text-gray-400 hidden sm:block'>
                  AI-powered emotion detection and reaction system
                </p>
              </div>
            </div>

            {/* Desktop Navigation */}
            <nav className='hidden md:flex space-x-1'>
              {tabs.map(tab => (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`flex items-center gap-2 px-3 py-2 rounded-md text-sm font-medium transition-colors ${
                    activeTab === tab.id
                      ? 'bg-primary-100 dark:bg-primary-900/30 text-primary-700 dark:text-primary-300'
                      : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-100 hover:bg-gray-100 dark:hover:bg-gray-700'
                  }`}
                >
                  <tab.icon className='w-4 h-4' />
                  {tab.label}
                </button>
              ))}
            </nav>

            {/* Right side controls */}
            <div className='flex items-center gap-4'>
              {/* API Status */}
              <div className='hidden sm:flex items-center gap-2'>
                <div
                  className={`w-2 h-2 rounded-full ${getStatusColor()}`}
                ></div>
                <span className='text-xs text-gray-600 dark:text-gray-400'>
                  {getStatusText()}
                </span>
              </div>

              {/* Dark mode toggle */}
              <button
                onClick={toggleDarkMode}
                className='p-2 text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-100 transition-colors'
                title={`Switch to ${darkMode ? 'light' : 'dark'} mode`}
              >
                {darkMode ? (
                  <Sun className='w-5 h-5' />
                ) : (
                  <Moon className='w-5 h-5' />
                )}
              </button>

              {/* Mobile menu button */}
              <button
                onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
                className='md:hidden p-2 text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-100 transition-colors'
              >
                {mobileMenuOpen ? (
                  <X className='w-5 h-5' />
                ) : (
                  <Menu className='w-5 h-5' />
                )}
              </button>
            </div>
          </div>

          {/* Mobile Navigation */}
          {mobileMenuOpen && (
            <div className='md:hidden py-4 border-t border-gray-200 dark:border-gray-700'>
              <nav className='space-y-2'>
                {tabs.map(tab => (
                  <button
                    key={tab.id}
                    onClick={() => {
                      setActiveTab(tab.id);
                      setMobileMenuOpen(false);
                    }}
                    className={`flex items-center gap-3 w-full px-3 py-2 rounded-md text-sm font-medium transition-colors ${
                      activeTab === tab.id
                        ? 'bg-primary-100 dark:bg-primary-900/30 text-primary-700 dark:text-primary-300'
                        : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-100 hover:bg-gray-100 dark:hover:bg-gray-700'
                    }`}
                  >
                    <tab.icon className='w-5 h-5' />
                    {tab.label}
                  </button>
                ))}

                {/* API Status in mobile menu */}
                <div className='flex items-center gap-2 px-3 py-2'>
                  <div
                    className={`w-2 h-2 rounded-full ${getStatusColor()}`}
                  ></div>
                  <span className='text-xs text-gray-600 dark:text-gray-400'>
                    {getStatusText()}
                  </span>
                </div>
              </nav>
            </div>
          )}
        </div>
      </header>

      {/* Main Content */}
      <main className='max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8'>
        {/* API Error Banner */}
        {apiStatus === 'error' && (
          <div className='mb-6 p-4 bg-red-100 dark:bg-red-900/30 border border-red-200 dark:border-red-800 rounded-lg'>
            <div className='flex items-center justify-between'>
              <div className='flex items-center gap-2'>
                <Settings className='w-5 h-5 text-red-600 dark:text-red-400' />
                <div>
                  <p className='text-red-800 dark:text-red-200 font-medium'>
                    Backend API Connection Failed
                  </p>
                  <p className='text-red-700 dark:text-red-300 text-sm'>
                    Make sure the FastAPI backend is running on
                    http://localhost:8000
                  </p>
                </div>
              </div>
              <button
                onClick={checkApiHealth}
                className='btn-secondary text-sm'
              >
                Retry
              </button>
            </div>
          </div>
        )}

        {/* Active Component */}
        <div className='animate-fade-in'>{renderActiveComponent()}</div>

        {/* Footer */}
        <footer className='mt-16 py-8 border-t border-gray-200 dark:border-gray-700'>
          <div className='text-center text-gray-600 dark:text-gray-400'>
            <p className='text-sm'>
              Built with React, FastAPI, PyTorch, and Transformers
            </p>
            <p className='text-xs mt-1'>
              Emotion detection powered by GoEmotions dataset
            </p>
          </div>
        </footer>
      </main>
    </div>
  );
}

export default App;
