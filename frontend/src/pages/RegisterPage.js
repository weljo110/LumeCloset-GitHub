import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { toast } from 'sonner';
import { User, Mail, Lock, Users, Heart, Briefcase, Palette } from 'lucide-react';

const RegisterPage = () => {
  const [formData, setFormData] = useState({
    full_name: '',
    email: '',
    password: '',
    confirmPassword: '',
    sex: 'male',
    preferred_styles: [],
    preferred_occasions: [],
    favorite_colors: []
  });
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [maleSelected, setMaleSelected] = useState(true);
  const [femaleSelected, setFemaleSelected] = useState(false);
  const [loading, setLoading] = useState(false);
  const [showStylesDropdown, setShowStylesDropdown] = useState(false);
  const [showOccasionsDropdown, setShowOccasionsDropdown] = useState(false);
  const [showColorsDropdown, setShowColorsDropdown] = useState(false);
  const { register } = useAuth();
  const navigate = useNavigate();

  const styleOptions = ['Casual', 'Formal', 'Sporty', 'Party', 'Business', 'Street Style'];
  const occasionOptions = ['Work', 'Date', 'Gym', 'Interview', 'Casual Outing'];
  const colorOptions = ['Black', 'White', 'Blue', 'Red', 'Green', 'Gray', 'Brown', 'Pink', 'Yellow', 'Purple'];

  const handleCheckboxChange = (sex) => {
    if (sex === 'male') {
      setMaleSelected(true);
      setFemaleSelected(false);
      setFormData({ ...formData, sex: 'male' });
    } else {
      setFemaleSelected(true);
      setMaleSelected(false);
      setFormData({ ...formData, sex: 'female' });
    }
  };

  const togglePreference = (category, value) => {
    setFormData(prev => ({
      ...prev,
      [category]: prev[category].includes(value)
        ? prev[category].filter(v => v !== value)
        : [...prev[category], value]
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (formData.password !== formData.confirmPassword) {
      toast.error('Passwords do not match');
      return;
    }

    if (formData.password.length < 6) {
      toast.error('Password must be at least 6 characters');
      return;
    }

    setLoading(true);
    try {
      await register(
        formData.full_name,
        formData.email,
        formData.password,
        formData.sex,
        formData.preferred_styles,
        formData.preferred_occasions,
        formData.favorite_colors
      );
      toast.success('Account created successfully! Welcome to LumeCloset!');
      // User is automatically logged in by register function and will be redirected to Wardobe Recommender
      // The AuthContext sets user state, and ProtectedRoute/PublicRoute will handle navigation
      navigate('/dashboard');
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Registration failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4" data-testid="register-page">
      <div className="glass-card p-8 max-w-2xl w-full space-y-6 fade-in">
        <div className="text-center">
          <h1 className="text-4xl font-bold bg-gradient-to-r from-purple-400 to-blue-400 bg-clip-text text-transparent">
            Join LumeCloset
          </h1>
          <p className="text-white/60 mt-2">Create your digital wardrobe</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6" data-testid="register-form">
          {/* Basic Info */}
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium mb-2.5 text-white/90">Full Name</label>
              <input
                type="text"
                value={formData.full_name}
                onChange={(e) => setFormData({ ...formData, full_name: e.target.value })}
                className="glass-input pr-4 py-1.5 rounded-md"
                placeholder="John Doe"
                required
                data-testid="full-name-input"
              />
            </div>

            <div>
              <label className="block text-sm font-medium mb-2.5 text-white/90">Email</label>
              <input
                type="email"
                value={formData.email}
                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                className="glass-input pr-4 py-1.5 rounded-md"
                placeholder="john@example.com"
                required
                data-testid="email-input"
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium mb-2.5 text-white/90">Password</label>
                <div className="relative">
                  <input
                    type={showPassword ? "text" : "password"}
                    value={formData.password}
                    onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                    className="glass-input pr-14 py-1.5 rounded-md w-full"
                    placeholder="••••••"
                    required
                    data-testid="password-input"
                  />
                  <button
                    type="button"
                    tabIndex={-1}
                    className="absolute right-4 top-1/2 transform -translate-y-1/2 text-white/60 hover:text-white/90 focus:outline-none"
                    onClick={() => setShowPassword((v) => !v)}
                    aria-label={showPassword ? "Hide password" : "Show password"}
                  >
                    {showPassword ? (
                      <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13.875 18.825A10.05 10.05 0 0112 19c-5.523 0-10-4.477-10-10a9.96 9.96 0 012.175-6.125M15 12a3 3 0 11-6 0 3 3 0 016 0zm6.825 6.825L4.22 4.22" /></svg>
                    ) : (
                      <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0zm2.25 2.25A9.96 9.96 0 0022 12c0-5.523-4.477-10-10-10S2 6.477 2 12c0 2.21.895 4.21 2.25 5.75M9.75 9.75l4.5 4.5" /></svg>
                    )}
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium mb-2.5 text-white/90">Confirm Password</label>
                <div className="relative">
                  <input
                    type={showConfirmPassword ? "text" : "password"}
                    value={formData.confirmPassword}
                    onChange={(e) => setFormData({ ...formData, confirmPassword: e.target.value })}
                    className="glass-input pr-14 py-1.5 rounded-md w-full"
                    placeholder="••••••"
                    required
                    data-testid="confirm-password-input"
                  />
                  <button
                    type="button"
                    tabIndex={-1}
                    className="absolute right-4 top-1/2 transform -translate-y-1/2 text-white/60 hover:text-white/90 focus:outline-none"
                    onClick={() => setShowConfirmPassword((v) => !v)}
                    aria-label={showConfirmPassword ? "Hide password" : "Show password"}
                  >
                    {showConfirmPassword ? (
                      <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13.875 18.825A10.05 10.05 0 0112 19c-5.523 0-10-4.477-10-10a9.96 9.96 0 012.175-6.125M15 12a3 3 0 11-6 0 3 3 0 016 0zm6.825 6.825L4.22 4.22" /></svg>
                    ) : (
                      <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0zm2.25 2.25A9.96 9.96 0 0022 12c0-5.523-4.477-10-10-10S2 6.477 2 12c0 2.21.895 4.21 2.25 5.75M9.75 9.75l4.5 4.5" /></svg>
                    )}
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Gender Selection */}
          <div>
            <label className="block text-sm font-medium mb-3">
              <Users className="inline mr-2" size={16} />
              Select Gender (for mannequin)
            </label>
            <div className="flex gap-6 items-center">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={maleSelected}
                  onChange={() => handleCheckboxChange('male')}
                  className="w-4 h-4 accent-blue-500"
                  data-testid="male-checkbox"
                />
                <span className="text-2xl">👨</span>
                <span className="font-semibold text-base">Male</span>
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={femaleSelected}
                  onChange={() => handleCheckboxChange('female')}
                  className="w-4 h-4 accent-pink-500"
                  data-testid="female-checkbox"
                />
                <span className="text-2xl">👩</span>
                <span className="font-semibold text-base">Female</span>
              </label>
            </div>
          </div>

          {/* Style Preferences */}
          <div>
            <button
              type="button"
              onClick={() => setShowStylesDropdown(!showStylesDropdown)}
              className="w-full text-left block text-sm font-medium mb-3 py-2 px-3 rounded bg-white/10 hover:bg-white/20 transition"
            >
              <Heart className="inline mr-2" size={16} />
              Your Style Preferences (Optional)
              <span className="float-right text-white/60">{showStylesDropdown ? '▼' : '▶'}</span>
            </button>
            {showStylesDropdown && (
              <div className="glass-card p-4 space-y-3">
                <p className="text-xs text-white/60">Select styles you love - we'll prioritize them in recommendations</p>
                <div className="grid grid-cols-2 gap-2">
                  {styleOptions.map(style => (
                    <label key={style} className="flex items-center gap-2 cursor-pointer p-2 rounded hover:bg-white/5">
                      <input
                        type="checkbox"
                        checked={formData.preferred_styles.includes(style)}
                        onChange={() => togglePreference('preferred_styles', style)}
                        className="w-4 h-4 accent-purple-500"
                      />
                      <span className="text-sm">{style}</span>
                    </label>
                  ))}
                </div>
                <div className="pt-2 border-t border-white/10">
                  <input
                    type="text"
                    placeholder="Or type custom style..."
                    className="glass-input text-sm"
                    onKeyPress={(e) => {
                      if (e.key === 'Enter' && e.target.value.trim()) {
                        e.preventDefault();
                        const custom = e.target.value.trim();
                        if (!formData.preferred_styles.includes(custom)) {
                          setFormData(prev => ({
                            ...prev,
                            preferred_styles: [...prev.preferred_styles, custom]
                          }));
                        }
                        e.target.value = '';
                      }
                    }}
                  />
                  <p className="text-xs text-white/40 mt-1">Press Enter to add custom style</p>
                </div>
              </div>
            )}
          </div>

          {/* Occasion Preferences */}
          <div>
            <button
              type="button"
              onClick={() => setShowOccasionsDropdown(!showOccasionsDropdown)}
              className="w-full text-left block text-sm font-medium mb-3 py-2 px-3 rounded bg-white/10 hover:bg-white/20 transition"
            >
              <Briefcase className="inline mr-2" size={16} />
              Common Occasions (Optional)
              <span className="float-right text-white/60">{showOccasionsDropdown ? '▼' : '▶'}</span>
            </button>
            {showOccasionsDropdown && (
              <div className="glass-card p-4 space-y-3">
                <p className="text-xs text-white/60">What occasions do you dress for most?</p>
                <div className="grid grid-cols-2 gap-2">
                  {occasionOptions.map(occasion => (
                    <label key={occasion} className="flex items-center gap-2 cursor-pointer p-2 rounded hover:bg-white/5">
                      <input
                        type="checkbox"
                        checked={formData.preferred_occasions.includes(occasion)}
                        onChange={() => togglePreference('preferred_occasions', occasion)}
                        className="w-4 h-4 accent-blue-500"
                      />
                      <span className="text-sm">{occasion}</span>
                    </label>
                  ))}
                </div>
                <div className="pt-2 border-t border-white/10">
                  <input
                    type="text"
                    placeholder="Or type custom occasion..."
                    className="glass-input text-sm"
                    onKeyPress={(e) => {
                      if (e.key === 'Enter' && e.target.value.trim()) {
                        e.preventDefault();
                        const custom = e.target.value.trim();
                        if (!formData.preferred_occasions.includes(custom)) {
                          setFormData(prev => ({
                            ...prev,
                            preferred_occasions: [...prev.preferred_occasions, custom]
                          }));
                        }
                        e.target.value = '';
                      }
                    }}
                  />
                  <p className="text-xs text-white/40 mt-1">Press Enter to add custom occasion</p>
                </div>
              </div>
            )}
          </div>

          {/* Color Preferences */}
          <div>
            <button
              type="button"
              onClick={() => setShowColorsDropdown(!showColorsDropdown)}
              className="w-full text-left block text-sm font-medium mb-3 py-2 px-3 rounded bg-white/10 hover:bg-white/20 transition"
            >
              <Palette className="inline mr-2" size={16} />
              Favorite Colors (Optional)
              <span className="float-right text-white/60">{showColorsDropdown ? '▼' : '▶'}</span>
            </button>
            {showColorsDropdown && (
              <div className="glass-card p-4 space-y-3">
                <p className="text-xs text-white/60">Colors you wear most often</p>
                <div className="grid grid-cols-3 gap-2">
                  {colorOptions.map(color => (
                    <label key={color} className="flex items-center gap-2 cursor-pointer p-2 rounded hover:bg-white/5">
                      <input
                        type="checkbox"
                        checked={formData.favorite_colors.includes(color)}
                        onChange={() => togglePreference('favorite_colors', color)}
                        className="w-4 h-4 accent-purple-500"
                      />
                      <span className="text-sm">{color}</span>
                    </label>
                  ))}
                </div>
                <div className="pt-2 border-t border-white/10">
                  <input
                    type="text"
                    placeholder="Or type custom color..."
                    className="glass-input text-sm"
                    onKeyPress={(e) => {
                      if (e.key === 'Enter' && e.target.value.trim()) {
                        e.preventDefault();
                        const custom = e.target.value.trim();
                        if (!formData.favorite_colors.includes(custom)) {
                          setFormData(prev => ({
                            ...prev,
                            favorite_colors: [...prev.favorite_colors, custom]
                          }));
                        }
                        e.target.value = '';
                      }
                    }}
                  />
                  <p className="text-xs text-white/40 mt-1">Press Enter to add custom color</p>
                </div>
              </div>
            )}
          </div>

          <button
            type="submit"
            disabled={loading}
            className="gradient-button w-full disabled:opacity-50"
            data-testid="register-button"
          >
            {loading ? 'Creating Account...' : 'Create Account'}
          </button>
        </form>

        <p className="text-center text-white/60 text-sm">
          Already have an account?{' '}
          <Link to="/login" className="text-purple-400 hover:text-purple-300">
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
};

export default RegisterPage;
