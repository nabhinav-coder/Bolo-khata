import React from 'react';
import { useTranslation } from '../contexts/TranslationContext';
import { useAuth } from '../contexts/AuthContext';
import { Moon, Sun, LogOut, Bell, Share2 } from 'lucide-react';

const Settings: React.FC = () => {
  const { updateLanguage, signOut } = useAuth();
  const { t, languages, currentLanguage } = useTranslation();
  const [theme, setTheme] = React.useState<'light' | 'dark'>(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('theme');
      if (saved) return saved as 'light' | 'dark';
      return document.documentElement.classList.contains('dark') ? 'dark' : 'light';
    }
    return 'light';
  });

  React.useEffect(() => {
    localStorage.setItem('theme', theme);
    if (theme === 'dark') {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [theme]);

  const [notificationsEnabled, setNotificationsEnabled] = React.useState(() => {
    if (typeof window !== 'undefined' && 'Notification' in window) {
      return Notification.permission === 'granted';
    }
    return false;
  });

  const toggleNotifications = async () => {
    if (!('Notification' in window)) {
      alert('This browser does not support desktop notifications');
      return;
    }

    if (Notification.permission === 'granted') {
      setNotificationsEnabled(false);
      alert('Notifications are enabled in browser settings. Please disable them in your browser site settings if desired.');
    } else if (Notification.permission === 'denied') {
      alert('Notification permissions were previously denied. Please enable them in your browser settings.');
    } else {
      const permission = await Notification.requestPermission();
      if (permission === 'granted') {
        setNotificationsEnabled(true);
        new Notification('BoloKhata', { body: 'Notifications enabled successfully!' });
      }
    }
  };

  const handleLanguageChange = async (lang: string) => {
    await updateLanguage(lang);
  };

  const toggleTheme = () => {
    setTheme((prev) => (prev === 'light' ? 'dark' : 'light'));
  };

  const handleShare = async () => {
    const shareData = {
      title: 'BoloKhata',
      text: 'Manage your shop ledger with voice in Hindi and English',
      url: window.location.origin,
    };

    if (navigator.share) {
      await navigator.share(shareData);
    } else {
      await navigator.clipboard.writeText(window.location.origin);
      alert('Link copied to clipboard!');
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white">{t('settings')}</h1>
        <p className="text-sm text-gray-600 dark:text-gray-400">{t('app_settings')}</p>
      </div>

      <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm p-6">
        <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">{t('language')}</h3>

        <div className="space-y-3">
          {languages.map((lang) => (
            <div key={lang.code} className="flex items-center justify-between p-3 border border-gray-200 dark:border-gray-700 rounded-lg relative">
              <div>
                <p className="font-medium text-gray-900 dark:text-white">{lang.nativeName}</p>
                <p className="text-sm text-gray-500 dark:text-gray-400">{lang.name}</p>
              </div>
              <button
                onClick={() => handleLanguageChange(lang.code)}
                className="relative w-11 h-6 rounded-full transition-colors bg-gray-200 dark:bg-gray-700"
              >
                <span
                  className={`absolute left-1 top-1 w-4 h-4 rounded-full bg-white transition-transform duration-200 ${
                    currentLanguage === lang.code ? 'translate-x-5' : ''
                  }`}
                ></span>
              </button>
            </div>
          ))}
        </div>
      </div>

      <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm p-6">
        <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">{t('theme')}</h3>

        <button
          onClick={toggleTheme}
          className="flex items-center w-full justify-between p-3 border border-gray-200 dark:border-gray-700 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700"
        >
          <div className="flex items-center">
            {theme === 'dark' ? (
              <Moon className="h-5 w-5 mr-3 text-gray-600 dark:text-gray-400" />
            ) : (
              <Sun className="h-5 w-5 mr-3 text-yellow-500" />
            )}
            <div>
              <p className="font-medium text-gray-900 dark:text-white">
                {theme === 'dark' ? t('dark_mode') : t('light_mode')}
              </p>
              <p className="text-sm text-gray-500 dark:text-gray-400">{t('theme')}</p>
            </div>
          </div>
        </button>
      </div>

      <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm p-6">
        <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">{t('settings')}</h3>

        <div className="space-y-3">
          <div className="flex items-center justify-between p-3 border border-gray-200 dark:border-gray-700 rounded-lg">
            <div className="flex items-center">
              <Bell className="h-5 w-5 mr-3 text-gray-600 dark:text-gray-400" />
              <div>
                <p className="font-medium text-gray-900 dark:text-white">{t('notifications')}</p>
                <p className="text-sm text-gray-500 dark:text-gray-400">{t('notifications_desc')}</p>
              </div>
            </div>
            <button
              onClick={toggleNotifications}
              className={`relative w-11 h-6 rounded-full transition-colors ${notificationsEnabled ? 'bg-primary-600' : 'bg-gray-200 dark:bg-gray-700'}`}
            >
              <span
                className={`absolute left-1 top-1 w-4 h-4 rounded-full bg-white transition-transform duration-200 ${
                  notificationsEnabled ? 'translate-x-5' : ''
                }`}
              ></span>
            </button>
          </div>

          <button
            onClick={handleShare}
            className="flex items-center w-full justify-between p-3 border border-gray-200 dark:border-gray-700 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700"
          >
            <div className="flex items-center">
              <Share2 className="h-5 w-5 mr-3 text-gray-600 dark:text-gray-400" />
              <div>
                <p className="font-medium text-gray-900 dark:text-white">{t('share')}</p>
                <p className="text-sm text-gray-500 dark:text-gray-400">{t('share_desc')}</p>
              </div>
            </div>
          </button>

          <button
            onClick={signOut}
            className="flex items-center w-full justify-between p-3 border border-gray-200 dark:border-gray-700 rounded-lg hover:bg-red-50 dark:hover:bg-red-900/20"
          >
            <div className="flex items-center">
              <LogOut className="h-5 w-5 mr-3 text-red-600 dark:text-red-400" />
              <div>
                <p className="font-medium text-red-600 dark:text-red-400">{t('logout')}</p>
                <p className="text-sm text-red-500 dark:text-red-400">{t('logout_desc')}</p>
              </div>
            </div>
          </button>
        </div>
      </div>
    </div>
  );
};

export default Settings;
