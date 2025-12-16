import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Sparkles, Palette, Calendar, TrendingUp } from 'lucide-react';

const LandingPage = () => {
  const navigate = useNavigate();

  const features = [
    {
      icon: Sparkles,
      title: '3D Wardrobe Visualization',
      description: 'View your clothes on a realistic 3D mannequin with 360° rotation'
    },
    {
      icon: Palette,
      title: 'Smart Outfit Creation',
      description: 'Mix and match your wardrobe items to create perfect outfits'
    },
    {
      icon: Calendar,
      title: 'Wear History Tracking',
      description: 'Track what you wear and plan future outfits with calendar view'
    },
    {
      icon: TrendingUp,
      title: 'Smart Recommendations',
      description: 'Get notifications about underutilized items and wear patterns'
    }
  ];

  return (
    <div className="min-h-screen flex items-center justify-center p-4" data-testid="landing-page">
      <div className="max-w-6xl w-full space-y-12 fade-in">
        {/* Hero Section */}
        <div className="text-center space-y-6">
          {/* Logo */}
          <div className="flex justify-center mb-6">
            <div className="w-24 h-24 rounded-full bg-gradient-to-br from-purple-500 to-blue-500 flex items-center justify-center shadow-lg shadow-purple-500/50">
              <svg className="w-14 h-14 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
              </svg>
            </div>
          </div>
          
          <h1 className="text-6xl sm:text-7xl lg:text-8xl font-bold bg-gradient-to-r from-purple-400 via-blue-400 to-indigo-400 bg-clip-text text-transparent">
            LumeCloset
          </h1>
          <p className="text-xl sm:text-2xl text-white/80 font-semibold max-w-2xl mx-auto">
            Your 360° Personal Wardrobe Companion
          </p>
          <p className="text-base sm:text-lg text-white/70 font-medium max-w-xl mx-auto">
            Manage your digital wardrobe with 3D visualization, smart outfit creation, and intelligent recommendations
          </p>

          {/* CTA Buttons */}
          <div className="flex flex-wrap gap-4 justify-center pt-6">
            <button
              onClick={() => navigate('/register')}
              data-testid="landing-get-started-btn"
              className="gradient-button px-8 py-3 text-base"
            >
              Get Started
            </button>
            <button
              onClick={() => navigate('/login')}
              data-testid="landing-login-btn"
              className="px-8 py-3 text-base glass-card-hover font-bold"
            >
              Login
            </button>
          </div>
        </div>

        {/* Features Section */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {features.map((feature, index) => {
            const Icon = feature.icon;
            return (
              <div
                key={index}
                className="glass-card-hover p-6 space-y-4"
                data-testid={`feature-${index}`}
                style={{ animationDelay: `${index * 100}ms` }}
              >
                <div className="w-12 h-12 rounded-lg bg-gradient-to-br from-purple-500 to-blue-500 flex items-center justify-center">
                  <Icon size={24} />
                </div>
                <h3 className="text-lg font-semibold">{feature.title}</h3>
                <p className="text-sm text-white/70">{feature.description}</p>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

export default LandingPage;
