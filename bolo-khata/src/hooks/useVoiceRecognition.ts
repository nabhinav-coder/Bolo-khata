import { useState, useRef, useCallback } from 'react';
import type { VoiceCommand } from '../types';
import { extractAmount, LANGUAGES, parseIndianNumber } from '../utils/languages';

interface UseVoiceRecognitionProps {
  onTransactionDetected: (transaction: {
    type: 'credit' | 'payment';
    customerName: string;
    amount: number;
    description: string;
  }) => void;
  onBalanceInquiry: (customerName: string) => void;
  onCustomerInfoRequested: (customerName: string) => void;
  onSummaryRequested: () => void;
}

declare global {
  interface Window {
    SpeechRecognition: any;
    webkitSpeechRecognition: any;
    SpeechSynthesisUtterance: any;
  }
}

interface SpeechRecognitionInstance {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  start: () => void;
  stop: () => void;
  onresult: (event: SpeechRecognitionEvent) => void;
  onerror: (event: SpeechRecognitionErrorEvent) => void;
  onend: () => void;
}

interface SpeechRecognitionEvent {
  results: SpeechRecognitionResultList;
  resultIndex: number;
}

interface SpeechRecognitionAlternative {
  transcript: string;
  confidence: number;
  isFinal: boolean;
}

interface SpeechRecognitionResultList {
  length: number;
  [index: number]: SpeechRecognitionAlternative;
}

interface SpeechRecognitionErrorEvent {
  error: string;
  message: string;
}

export const useVoiceRecognition = ({
  onTransactionDetected,
  onBalanceInquiry,
  onCustomerInfoRequested,
  onSummaryRequested,
}: UseVoiceRecognitionProps) => {
  const [isListening, setIsListening] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [speaking, setSpeaking] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [permissionDenied, setPermissionDenied] = useState(false);
  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null);

  const speakText = useCallback(async (text: string) => {
    if (!window.speechSynthesis) {
      console.warn('Speech synthesis not available');
      return;
    }

    setSpeaking(true);

    const lang = 'hi';
    const synthLang = LANGUAGES.find(l => l.code === lang)?.speechSynthLanguage || 'hi-IN';

    const SpeechSynthesisUtterance = window.SpeechSynthesisUtterance;
    if (!SpeechSynthesisUtterance) return;

    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = synthLang;

    utterance.onend = () => setSpeaking(false);
    utterance.onerror = () => setSpeaking(false);

    window.speechSynthesis.speak(utterance);
  }, []);

  const getSpeechRecognition = useCallback((): SpeechRecognitionInstance | null => {
    const SpeechRecognitionAPI = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognitionAPI) return null;

    const recognition = new SpeechRecognitionAPI();
    recognition.continuous = false;
    recognition.interimResults = true;
    recognition.lang = 'hi-IN';

    recognition.onresult = (event: SpeechRecognitionEvent) => {
      const last = event.results.length - 1;
      const result = event.results[last];
      const text = (result as SpeechRecognitionAlternative).transcript;
      setTranscript(text);

      if (result.isFinal) {
        processVoiceCommand(text);
      }
    };

    recognition.onerror = (event: SpeechRecognitionErrorEvent) => {
      console.error('Speech recognition error:', event.error);
      if (event.error === 'not-allowed') {
        setPermissionDenied(true);
        setError('Microphone permission denied. Please enable microphone access.');
      } else {
        setError(`Speech recognition error: ${event.error}`);
      }
      setIsListening(false);
    };

    recognition.onend = () => {
      setIsListening(false);
    };

    return recognition;
  }, []);

  const processVoiceCommand = useCallback(async (text: string) => {
    setTranscript('');
    const command = parseVoiceCommand(text);

    if (command.needClarification) {
      await speakText(command.message);
      return;
    }

    switch (command.type) {
      case 'credit':
        if (command.customerName && command.amount) {
          onTransactionDetected({
            type: 'credit',
            customerName: command.customerName,
            amount: command.amount!,
            description: command.message,
          });
        }
        break;

      case 'payment':
        if (command.customerName && command.amount) {
          onTransactionDetected({
            type: 'payment',
            customerName: command.customerName,
            amount: command.amount!,
            description: command.message,
          });
        }
        break;

      case 'balance':
        if (command.customerName) {
          onBalanceInquiry(command.customerName);
        } else {
          await speakText('कृपया ग्राहक का नाम बताएं।');
        }
        break;

      case 'customer-info':
        if (command.customerName) {
          onCustomerInfoRequested(command.customerName);
        } else {
          await speakText('कृपया ग्राहक का नाम बताएं।');
        }
        break;

      case 'summary':
        onSummaryRequested();
        break;

      default:
        await speakText('मैं आपका आदेश समझ नहीं पा रहा हूं। कृपया फिर से कहें।');
    }
  }, [onTransactionDetected, onBalanceInquiry, onCustomerInfoRequested, onSummaryRequested, speakText]);

  const startListening = useCallback(async () => {
    if (isListening) return;

    setError(null);
    setPermissionDenied(false);

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      stream.getTracks().forEach(track => track.stop());
    } catch (err) {
      setPermissionDenied(true);
      setError('Microphone access is required for voice commands.');
      return;
    }

    const recognition = getSpeechRecognition();
    if (!recognition) {
      setError('Speech recognition is not supported by your browser.');
      return;
    }

    recognitionRef.current = recognition;
    setIsListening(true);

    try {
      recognition.start();
    } catch (err) {
      setError('Failed to start speech recognition.');
      setIsListening(false);
    }
  }, [isListening, getSpeechRecognition]);

  const stopListening = useCallback(() => {
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch (e) {
        console.error('Error stopping recognition:', e);
      }
    }
    setIsListening(false);
  }, []);

  const reset = useCallback(() => {
    setError(null);
    setTranscript('');
    setPermissionDenied(false);
  }, []);

  return {
    isListening,
    transcript,
    speaking,
    error,
    permissionDenied,
    startListening,
    stopListening,
    reset,
  };
};

const parseVoiceCommand = (text: string): VoiceCommand => {
  const normalized = text.toLowerCase().trim();

  let customerName = '';

  const namePatterns = [
    /(ravi|rahul|rohit|raj|ram|suresh|manoj|priya|anita|seema|deepa|kumari|ganesh|balram|shyam| hari|sharmila|meet|amit|jay|ajay|vikram|karthikeyan|rajesh|sunil|deepak|puneet|neha|simran|tarun|varun|ashu|rahul|rishabh|sanjay|kishor|balu|dinesh|rajendra|girija|manju|neela|sita|kavita|meera|suman|radha|lakshmi|sudha|geeta|patila|swati|anita|jaya|savitri|parvati|rita|shanti|umesh|ramesh|kishore|baldev|madan|chand|ramu|shamu|chotu|ladoo|babu|bhai|daadi|naani|dhadka|kaka|mama|chachu|tey|daddy)/i,
  ];

  for (const pattern of namePatterns) {
    const match = text.match(pattern);
    if (match) {
      customerName = match[0].toLowerCase();
      break;
    }
  }

  const amount = extractAmount(text) || parseIndianNumber(text);

  const isPayment = /deya|diye|payed|payment|पेमेंट|दिया|दिए|देना|देने|भुगतान|बिकल|बिक्ल/.test(normalized);

  const isCredit = /liya|liye|lena|लेना|लिया|उधार|udhaar|oncredit|on credit|samaan|समान/.test(normalized);

  const isBalanceInquiry = /balance|बैलेंस|bal|baki|बचा हुआ|kitna|कितना/.test(normalized);

  const isCustomerInfo = /khata|khata|kis|कस|ka|का/.test(normalized);

  const isSummary = /summary|सारांश|kitna aaj|कितना आज|aaj ka summary|aajka/.test(normalized);

  if (isBalanceInquiry) {
    return {
      type: 'balance',
      customerName: customerName || undefined,
      message: text,
      needClarification: !customerName,
    };
  }

  if (isSummary) {
    return {
      type: 'summary',
      message: text,
      needClarification: false,
    };
  }

  if (isPayment) {
    if (customerName && amount) {
      return {
        type: 'payment',
        customerName,
        amount,
        message: `${customerName} ne ${amount} rupaye diye.`,
        needClarification: false,
      };
    }
    return {
      type: 'payment',
      message: `कृपया ग्राहक का नाम और राशि बताएं। आपको कहना है "Ravi ne 300 rupaye diye".`,
      needClarification: true,
    };
  }

  if (isCredit) {
    if (customerName && amount) {
      return {
        type: 'credit',
        customerName,
        amount,
        message: `${customerName} ke khate mein ${amount} rupaye udhaar jodne hain.`,
        needClarification: false,
      };
    }
    return {
      type: 'credit',
      message: `कृपया ग्राहक का नाम और राशि बताएं। आपको कहना है "Ravi ne 500 rupaye samaan udhaar liya".`,
      needClarification: true,
    };
  }

  if (isCustomerInfo && customerName) {
    return {
      type: 'customer-info',
      customerName,
      message: text,
      needClarification: false,
    };
  }

  if (!isPayment && !isCredit && !customerName) {
    return {
      type: 'unknown',
      message: 'मैं आपका आदेश समझ नहीं पा रहा हूं।',
      needClarification: true,
    };
  }

  if (customerName && amount) {
    return {
      type: 'unknown',
      message: `क्या आप ${customerName} को ${amount} रुपये दे रहे हैं या उधार ले रहे हैं?`,
      needClarification: true,
    };
  }

  return {
    type: 'unknown',
    message: 'मैं आपका आदेश समझ नहीं पा रहा हूं। कृपया फिर से कहें।',
    needClarification: true,
  };
};