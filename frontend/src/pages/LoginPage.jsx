import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { apiFetch, toApiDate } from '@/api/dashboardApi';
import { Eye, EyeOff } from 'lucide-react';

const LoginPage = () => {
  const navigate = useNavigate();
  const { login, isAuthenticated, setLiveAgents } = useAuth();

  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const [validationErrors, setValidationErrors] = useState({});
  const [shake, setShake] = useState(false);

  useEffect(() => {
    if (isAuthenticated) {
      navigate('/dashboard');
    }
  }, [isAuthenticated, navigate]);

  useEffect(() => {
    const today = toApiDate(new Date());
    apiFetch('get_agent_events', { start_date: today, end_date: today, limit: 500 })
      .then((res) => {
        const data = res.data ?? [];
        const seen = new Set();
        const agents = [];
        data.forEach((e) => {
          const un = (e.agent_username || e.agent_name || '').trim();
          if (!un || seen.has(un)) return;
          seen.add(un);
          agents.push({ username: un, name: (e.agent_name || e.agent_username || un).trim() });
        });
        setLiveAgents(agents);
      })
      .catch(() => setLiveAgents([]));
  }, [setLiveAgents]);

  const validateForm = () => {
    const errors = {};
    
    if (!username.trim()) {
      errors.username = 'This field is required';
    } else if (username.length < 3) {
      errors.username = 'Username must be at least 3 characters';
    }
    
    if (!password) {
      errors.password = 'This field is required';
    } else if (password.length < 6) {
      errors.password = 'Password must be at least 6 characters';
    }
    
    return errors;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    // Reset states
    setError('');
    setValidationErrors({});
    
    // Validate form
    const errors = validateForm();
    if (Object.keys(errors).length > 0) {
      setValidationErrors(errors);
      return;
    }
    
    setIsLoading(true);
    
    // Simulate network delay
    setTimeout(() => {
      const result = login(username, password);
      
      if (result.success) {
        navigate('/dashboard');
      } else {
        setError(result.error);
        setShake(true);
        setTimeout(() => setShake(false), 400);
      }
      
      setIsLoading(false);
    }, 800);
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-[#1E3A5F] to-[#0F1F33] p-4">
      <div className={`bg-white rounded-2xl shadow-2xl max-w-md w-full ${shake ? 'animate-shake' : ''}`}>
        {/* Card Header Bar */}
        <div className="bg-[#1E3A5F] rounded-t-2xl px-6 py-4">
          <div className="flex items-center justify-center space-x-2 mb-2">
            <span className="text-white font-bold text-xl">PAM Health</span>
            <div className="w-px h-6 bg-white/30"></div>
            <span className="text-[#E8732A] font-bold text-xl">RTS</span>
          </div>
          <div className="text-center">
            <p className="text-gray-300 text-sm">IT Service Desk Dashboard</p>
            <p className="text-gray-400 text-xs mt-1">Call Center Operations - Amazon Connect Analytics</p>
          </div>
        </div>

        {/* Login Form */}
        <div className="p-8">
          <h2 className="text-2xl font-bold text-[#1A202C] text-center mb-6">Sign In</h2>
          
          {/* Error Banner */}
          {error && (
            <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg mb-4 text-sm" data-testid="error-banner">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-5">
            {/* Username Field */}
            <div>
              <label htmlFor="username" className="block text-gray-700 text-sm font-medium mb-2">
                Username
              </label>
              <input
                id="username"
                data-testid="username-input"
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="Enter your username"
                className={`w-full h-11 px-4 border rounded-lg focus:outline-none focus:ring-2 transition-colors ${
                  validationErrors.username
                    ? 'border-red-300 focus:ring-red-500'
                    : 'border-gray-300 focus:ring-[#1E3A5F]'
                }`}
              />
              {validationErrors.username && (
                <p className="text-red-500 text-xs mt-1">{validationErrors.username}</p>
              )}
            </div>

            {/* Password Field */}
            <div>
              <label htmlFor="password" className="block text-gray-700 text-sm font-medium mb-2">
                Password
              </label>
              <div className="relative">
                <input
                  id="password"
                  data-testid="password-input"
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  className={`w-full h-11 px-4 pr-12 border rounded-lg focus:outline-none focus:ring-2 transition-colors ${
                    validationErrors.password
                      ? 'border-red-300 focus:ring-red-500'
                      : 'border-gray-300 focus:ring-[#1E3A5F]'
                  }`}
                />
                <button
                  type="button"
                  data-testid="toggle-password-visibility"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-700"
                >
                  {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                </button>
              </div>
              {validationErrors.password && (
                <p className="text-red-500 text-xs mt-1">{validationErrors.password}</p>
              )}
            </div>

            {/* Forgot Password Link */}
            <div className="text-right">
              <button
                type="button"
                className="text-[#1E3A5F] text-xs hover:underline"
              >
                Forgot password?
              </button>
            </div>

            {/* Sign In Button */}
            <button
              type="submit"
              data-testid="signin-button"
              disabled={isLoading}
              className="w-full h-11 bg-[#1E3A5F] text-white font-bold rounded-lg hover:bg-[#152B47] transition-colors disabled:opacity-70 disabled:cursor-not-allowed flex items-center justify-center"
            >
              {isLoading ? (
                <>
                  <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                  </svg>
                  Signing in...
                </>
              ) : (
                'Sign In'
              )}
            </button>
          </form>

          {/* Demo Credentials Box */}
          <div className="mt-6 bg-gray-50 border border-gray-200 rounded-lg p-4" data-testid="demo-credentials">
            <p className="text-gray-700 font-bold text-xs mb-3">Demo Accounts</p>
            <div className="space-y-2 font-mono text-xs text-gray-600">
              <div className="flex justify-between items-center">
                <span>admin / admin123</span>
                <span className="text-[#E8732A] text-[10px] font-sans">→ Admin Dashboard</span>
              </div>
              <div className="flex justify-between items-center">
                <span>manager / mgr123</span>
                <span className="text-[#E8732A] text-[10px] font-sans">→ Manager Dashboard</span>
              </div>
              <div className="flex justify-between items-center">
                <span>agent1 / agent123</span>
                <span className="text-[#E8732A] text-[10px] font-sans">→ Agent Dashboard</span>
              </div>
            </div>
            <p className="text-gray-600 text-xs mt-3 mb-1 font-medium">Live agents (from API)</p>
            <p className="text-gray-500 text-[10px]">Use agent username or name + password <code className="bg-gray-200 px-1 rounded">agent123</code></p>
          </div>
        </div>
      </div>

      {/* Footer */}
      <div className="absolute bottom-4 left-0 right-0 text-center">
        <p className="text-white text-xs opacity-40">© 2026 PAM Healthcare - IT Service Desk</p>
      </div>

      {/* Shake Animation CSS */}
      <style>{`
        @keyframes shake {
          0%, 100% { transform: translateX(0); }
          10%, 30%, 50%, 70%, 90% { transform: translateX(-10px); }
          20%, 40%, 60%, 80% { transform: translateX(10px); }
        }
        .animate-shake {
          animation: shake 0.4s;
        }
      `}</style>
    </div>
  );
};

export default LoginPage;
