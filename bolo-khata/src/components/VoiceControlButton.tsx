import React, { useState } from 'react';
import { Mic, MicOff, VolumeX } from 'lucide-react';
import { useTranslation } from '../contexts/TranslationContext';

interface VoiceControlButtonProps {
  isListening: boolean;
  isSpeaking: boolean;
  onStartListening: () => void;
  onStopListening: () => void;
  transcript: string;
  error?: string;
  permissionDenied?: boolean;
  onReset?: () => void;
}

const VoiceControlButton: React.FC<VoiceControlButtonProps> = ({
  isListening,
  isSpeaking,
  onStartListening,
  onStopListening,
  transcript,
  error,
  permissionDenied,
  onReset,
}) => {
  const [showTranscript, setShowTranscript] = useState(false);
  const { t } = useTranslation();

  const handleClick = () => {
    if (isListening) {
      onStopListening();
      setShowTranscript(false);
    } else {
      if (transcript && onReset) {
        onReset();
      }
      onStartListening();
      setShowTranscript(true);
    }
  };

  const getStatusText = () => {
    if (isSpeaking) return t('voice_speaking');
    if (isListening) return t('voice_listening');
    return '';
  };

  return (
    <div className="flex flex-col items-center">
      <button
        onClick={handleClick}
        className={`relative group flex-shrink-0 rounded-full p-4 transition-all duration-200 ${
          isListening
            ? 'bg-red-500 hover:bg-red-600 animate-pulse'
            : 'bg-primary-500 hover:bg-primary-600'
        } shadow-lg focus:outline-none focus:ring-2 focus:ring-primary-500 focus:ring-offset-2`}
        aria-label={isListening ? 'Stop listening' : 'Start voice command'}
      >
        {isSpeaking ? (
          <VolumeX className="h-8 w-8 text-white animate-pulse" />
        ) : isListening ? (
          <MicOff className="h-8 w-8 text-white" />
        ) : (
          <Mic className="h-8 w-8 text-white" />
        )}

        {isListening && (
          <div className="absolute -top-1 -right-1 bg-blue-500 text-white text-xs rounded-full w-5 h-5 flex items-center justify-center animate-pulse">
            ●
          </div>
        )}
      </button>

      <div className="mt-4 text-center">
        <button
          onClick={handleClick}
          className="text-primary-600 font-medium hover:underline text-sm"
        >
          {isListening ? t('stop_voice') : t('enter_voice')}
        </button>
        <p className="text-xs text-gray-500 mt-1">
          {getStatusText() || t('voice_tap_to_stop')}
        </p>
      </div>

      {showTranscript && transcript && (
        <div className="mt-3 w-full max-w-md">
          <div className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg p-3 shadow-sm">
            <p className="text-sm text-gray-600 dark:text-gray-400 mb-1">{t('transcript')}</p>
            <p className="text-base text-gray-800 dark:text-gray200 font-medium">{transcript}</p>
          </div>
        </div>
      )}

      {permissionDenied && (
        <div className="mt-3 p-3 bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-700 rounded-lg max-w-md">
          <p className="text-sm text-yellow-800 dark:text-yellow-300">
            {t('permission_denied')}
          </p>
        </div>
      )}

      {error && !permissionDenied && (
        <div className="mt-3 p-3 bg-red-50 border border-red-200 rounded-lg max-w-md">
          <p className="text-sm text-red-800">{error}</p>
        </div>
      )}
    </div>
  );
};

export default VoiceControlButton;