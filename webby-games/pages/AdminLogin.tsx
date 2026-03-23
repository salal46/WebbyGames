import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Lock, Code2, Key } from 'lucide-react';
import { gameService } from '../services/mockService';
import { useLanguage } from '../contexts/LanguageContext';

const AdminLogin: React.FC = () => {
  const [accessCode, setAccessCode] = useState('');
  const [error, setError] = useState('');
  const navigate = useNavigate();
  const { t } = useLanguage();

  useEffect(() => {
    // Check if user is already logged in
    const isAdmin = localStorage.getItem('isAdmin');
    if (isAdmin === 'true') {
      navigate('/admin/dashboard', { replace: true });
    }
  }, [navigate]);

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    
    // Check using the service validation which checks master pass OR generated codes
    if (gameService.validateDeveloperCode(accessCode)) {
      localStorage.setItem('isAdmin', 'true');
      navigate('/admin/dashboard');
    } else {
      setError('Invalid code');
    }
  };

  return (
    <div className="min-h-[80vh] flex items-center justify-center px-4">
      <div className="bg-dark-800 border border-dark-700 p-8 rounded-2xl w-full max-w-md shadow-2xl">
        <div className="text-center mb-8">
          <div className="w-16 h-16 bg-secondary/20 rounded-full flex items-center justify-center mx-auto mb-4">
            <Code2 className="text-secondary" size={32} />
          </div>
          <h1 className="text-2xl font-bold text-white">{t.adminLoginTitle}</h1>
          <p className="text-gray-400 text-sm mt-2">{t.adminLoginDesc}</p>
        </div>

        {error && (
          <div className="bg-red-500/10 text-red-400 p-3 rounded-lg mb-6 text-sm text-center border border-red-500/20">
            {error}
          </div>
        )}

        <form onSubmit={handleLogin} className="space-y-6">
          <div className="relative">
            <label className="block text-gray-400 text-sm mb-2">{t.codeLabel}</label>
            <div className="relative">
                <input
                type="text"
                placeholder="DEV-X9Y2"
                className="w-full bg-dark-900 border border-dark-700 rounded-lg p-3 pl-10 text-white focus:border-primary focus:outline-none font-mono tracking-wider"
                value={accessCode}
                onChange={(e) => setAccessCode(e.target.value)}
                />
                <Key className="absolute left-3 top-3 text-gray-500" size={18} />
            </div>
          </div>
          
          <button
            type="submit"
            className="w-full bg-secondary hover:bg-secondary/80 text-white font-bold py-3 rounded-lg transition-colors"
          >
            {t.loginButton}
          </button>
        </form>
      </div>
    </div>
  );
};

export default AdminLogin;