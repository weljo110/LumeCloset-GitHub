import React, { useEffect, useState, useRef } from 'react';
import Sidebar from '../components/Sidebar';
import MainContent from '../components/MainContent';
import api from '../utils/api';
import { toast } from 'sonner';
import { 
  Shirt, 
  TrendingUp, 
  Calendar, 
  Bell,
  Sparkles,
  ArrowRight,
  X,
  ChevronLeft,
  ChevronRight
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';

const Dashboard = () => {
  const [stats, setStats] = useState(null);
  const [recommendations, setRecommendations] = useState(null);
  const [loading, setLoading] = useState(true);
  const [selectedOutfit, setSelectedOutfit] = useState(null);
  const navigate = useNavigate();

  // Carousel refs for recommendation sections
  const genreCarouselRef = useRef(null);
  const eventCarouselRef = useRef(null);
  const recommendedCarouselRef = useRef(null);

  const scrollCarousel = (ref, direction = 'right', amount = 360) => {
    const el = ref?.current;
    if (!el) return;
    const delta = direction === 'left' ? -amount : amount;
    el.scrollBy({ left: delta, behavior: 'smooth' });
  };

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const [statsData, recsData] = await Promise.all([
        api.getDashboardStats(),
        api.getDailyRecommendations()
      ]);
      setStats(statsData);
      setRecommendations(recsData);
      
      // Show real-time alerts for generated recommendations
      if (recsData?.genre_based?.length > 0) {
        toast.success(`🎨 ${recsData.genre_based.length} Style Suggestions loaded!`);
      }
      if (recsData?.event_based?.length > 0) {
        toast.success(`📅 ${recsData.event_based.length} Occasion Suggestions loaded!`);
      }
      if (recsData?.underutilized?.length > 0) {
        toast.info(`💡 ${recsData.underutilized.length} items to try!`);
      }
      if (recsData?.recommended_items?.length > 0) {
        toast.success(`💎 ${recsData.recommended_items.length} items you might love!`);
      }
      
      // Generate notifications in background
      api.generateNotifications().catch(console.error);
      
      // Create recommendation notifications
      api.createRecommendationNotifications().catch(console.error);
    } catch (error) {
      toast.error('Failed to fetch dashboard data');
    } finally {
      setLoading(false);
    }
  };

  const handleUseOutfit = (outfit) => {
    // Navigate to composer with outfit pre-loaded
    navigate('/composer', { 
      state: { 
        preloadOutfit: outfit 
      } 
    });
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="loading-spinner"></div>
      </div>
    );
  }

  const statCards = [
    {
      icon: Shirt,
      label: 'Total Items',
      value: stats?.total_items || 0,
      color: 'from-purple-500 to-blue-500',
      testId: 'stat-total-items'
    },
    {
      icon: TrendingUp,
      label: 'Saved Outfits',
      value: stats?.total_outfits || 0,
      color: 'from-teal-500 to-green-500',
      testId: 'stat-saved-outfits'
    },
    {
      icon: Calendar,
      label: 'Worn This Month',
      value: stats?.this_month_wears || 0,
      color: 'from-green-500 to-emerald-500',
      testId: 'stat-month-wears'
    },
    {
      icon: Bell,
      label: 'Notifications',
      value: stats?.unread_notifications || 0,
      color: 'from-orange-500 to-red-500',
      testId: 'stat-unread-notifications'
    }
  ];

  return (
    <div className="min-h-screen flex" data-testid="dashboard-page">
      <Sidebar />
      
      <MainContent className="p-6">
        <div className="max-w-7xl mx-auto space-y-6 fade-in">
          {/* Header */}
          <div className="space-y-1">
            <h1 className="text-3xl font-bold bg-gradient-to-r from-purple-400 to-blue-400 bg-clip-text text-transparent">
              Wardobe Recommender
            </h1>
            <p className="text-white/60 text-sm">Your wardrobe insights & recommendations</p>
          </div>

          {/* Stats Grid - Compact (Removed upper/lower items) */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            {statCards.map((stat, index) => {
              const Icon = stat.icon;
              return (
                <div
                  key={index}
                  data-testid={stat.testId}
                  className="glass-card-hover p-4 space-y-2"
                  style={{ animationDelay: `${index * 50}ms` }}
                >
                  <div className={`w-10 h-10 rounded-lg bg-gradient-to-br ${stat.color} flex items-center justify-center`}>
                    <Icon size={18} />
                  </div>
                  <div>
                    <p className="text-2xl font-bold">{stat.value}</p>
                    <p className="text-xs text-white/60">{stat.label}</p>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Recommendations Section */}
          <div className="glass-card p-5 space-y-5">
            <div className="flex items-center gap-2">
              <Sparkles className="text-yellow-400" size={20} />
              <h2 className="text-xl font-semibold">Today&apos;s Recommendations</h2>
            </div>

            {/* Genre-Based Recommendations (carousel) */}
            {recommendations?.genre_based?.length > 0 && (
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-base font-medium text-white/80">🎨 Style Suggestions ({recommendations.genre_based.length})</h3>
                  <span className="text-xs text-white/50">Scroll for more →</span>
                </div>
                <div className="relative">
                  <button
                    type="button"
                    onClick={() => scrollCarousel(genreCarouselRef, 'left', 400)}
                    className="absolute left-0 top-1/2 -translate-y-1/2 z-10 p-1 bg-white/10 rounded-full hover:bg-white/20"
                    aria-label="Scroll left"
                  >
                    <ChevronLeft size={18} />
                  </button>

                  <div ref={genreCarouselRef} className="flex gap-3 overflow-x-auto pb-2 pl-10 pr-10" style={{ scrollBehavior: 'smooth' }}>
                    {recommendations.genre_based.map((rec, idx) => (
                      <div
                        key={idx}
                        className="glass-card-hover p-2 w-40 flex-shrink-0 space-y-2 cursor-pointer hover:shadow-lg transition-all"
                        onClick={() => setSelectedOutfit(rec.outfit)}
                      >
                        <div className="aspect-[3/4] rounded-lg overflow-hidden bg-transparent">
                          <div className="w-full h-full bg-white rounded-md p-1.5 flex items-center justify-center">
                            <img
                              src={rec.outfit.thumbnailUrl || (rec.outfit.upper_item?.thumbnailUrl || rec.outfit.lower_item?.thumbnailUrl) || '/models/default-thumbnail.png'}
                              alt={rec.outfit.name}
                              className="w-full h-full object-contain bg-white"
                              onError={e => { e.target.style.display = 'none'; }}
                            />
                          </div>
                        </div>
                        <div className="mt-2 space-y-1">
                          <div className="flex items-center justify-between mb-1 gap-1">
                            <span className="text-xs px-2 py-1 rounded-full bg-purple-500/20 text-purple-300 inline-block whitespace-nowrap">{rec.genre}</span>
                            {rec.is_preferred && <span className="text-xs text-yellow-400" title="Matches your preference">⭐</span>}
                          </div>
                          <p className="text-sm font-medium truncate">{rec.outfit.name}</p>
                          {rec.outfit.upper_item && <p className="text-xs text-white/60 truncate">👕 {rec.outfit.upper_item.name}</p>}
                          {rec.outfit.lower_item && <p className="text-xs text-white/60 truncate">Lower: {rec.outfit.lower_item.name}</p>}
                          <p className="text-xs text-white/50">Worn {rec.outfit.wear_count || 0}x</p>
                          <button className="text-xs text-blue-400 hover:text-blue-300 flex items-center gap-1">View Details <ArrowRight size={12} /></button>
                        </div>
                      </div>
                    ))}
                  </div>

                  <button
                    type="button"
                    onClick={() => scrollCarousel(genreCarouselRef, 'right', 400)}
                    className="absolute right-0 top-1/2 -translate-y-1/2 z-10 p-1 bg-white/10 rounded-full hover:bg-white/20"
                    aria-label="Scroll right"
                  >
                    <ChevronRight size={18} />
                  </button>
                </div>
              </div>
            )}

            {/* Event-Based Recommendations (carousel) */}
            {recommendations?.event_based?.length > 0 && (
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-base font-medium text-white/80">📅 Occasion Suggestions ({recommendations.event_based.length})</h3>
                  <span className="text-xs text-white/50">Scroll for more →</span>
                </div>
                <div className="relative">
                  <button
                    type="button"
                    onClick={() => scrollCarousel(eventCarouselRef, 'left', 400)}
                    className="absolute left-0 top-1/2 -translate-y-1/2 z-10 p-1 bg-white/10 rounded-full hover:bg-white/20"
                    aria-label="Scroll left"
                  >
                    <ChevronLeft size={18} />
                  </button>

                  <div ref={eventCarouselRef} className="flex gap-3 overflow-x-auto pb-2 pl-10 pr-10" style={{ scrollBehavior: 'smooth' }}>
                    {recommendations.event_based.map((rec, idx) => (
                      <div
                        key={idx}
                        className="glass-card-hover p-2 w-40 flex-shrink-0 space-y-2 cursor-pointer hover:shadow-lg transition-all"
                        onClick={() => setSelectedOutfit(rec.outfit)}
                      >
                        <div className="aspect-[3/4] rounded-lg overflow-hidden bg-transparent">
                          <div className="w-full h-full bg-white rounded-md p-1.5 flex items-center justify-center">
                            <img
                              src={rec.outfit.thumbnailUrl || (rec.outfit.upper_item?.thumbnailUrl || rec.outfit.lower_item?.thumbnailUrl) || '/models/default-thumbnail.png'}
                              alt={rec.outfit.name}
                              className="w-full h-full object-contain bg-white"
                              onError={e => { e.target.style.display = 'none'; }}
                            />
                          </div>
                        </div>
                        <div className="mt-2 space-y-1">
                          <span className="text-xs px-2 py-1 rounded-full bg-blue-500/20 text-blue-300 inline-block whitespace-nowrap">{rec.event}</span>
                          <p className="text-sm font-medium truncate">{rec.outfit.name}</p>
                          <p className="text-xs text-white/50">Worn {rec.outfit.wear_count || 0}x</p>
                          <button className="text-xs text-blue-400 hover:text-blue-300 flex items-center gap-1">View Details <ArrowRight size={12} /></button>
                        </div>
                      </div>
                    ))}
                  </div>

                  <button
                    type="button"
                    onClick={() => scrollCarousel(eventCarouselRef, 'right', 400)}
                    className="absolute right-0 top-1/2 -translate-y-1/2 z-10 p-1 bg-white/10 rounded-full hover:bg-white/20"
                    aria-label="Scroll right"
                  >
                    <ChevronRight size={18} />
                  </button>
                </div>
              </div>
            )}

            {/* Underutilized Outfits */}
            {recommendations?.underutilized?.length > 0 && (
              <div className="space-y-3">
                <h3 className="text-base font-medium text-white/80">💡 Give These a Try ({recommendations.underutilized.length})</h3>
                <div className="flex gap-3 overflow-x-auto pb-2 pl-10 pr-10" style={{ scrollBehavior: 'smooth' }}>
                  {recommendations.underutilized.map((outfit, idx) => (
                    <div
                      key={idx}
                      className="glass-card-hover p-2 w-40 flex-shrink-0 space-y-2 cursor-pointer hover:shadow-lg transition-all"
                      onClick={() => setSelectedOutfit(outfit)}
                    >
                      <div className="aspect-[3/4] rounded-lg overflow-hidden bg-transparent">
                        <div className="w-full h-full bg-white rounded-md p-1.5 flex items-center justify-center">
                          <img
                            src={outfit.thumbnailUrl || (outfit.upper_item?.thumbnailUrl || outfit.lower_item?.thumbnailUrl) || '/models/default-thumbnail.png'}
                            alt={outfit.name}
                            className="w-full h-full object-contain bg-white"
                            onError={e => { e.target.style.display = 'none'; }}
                          />
                        </div>
                      </div>
                      <div className="mt-2 space-y-1">
                        <span className="text-xs px-2 py-1 rounded-full bg-orange-500/20 text-orange-300 inline-block">Underutilized</span>
                        <p className="text-sm font-medium">{outfit.name}</p>
                        <p className="text-xs text-white/50">Not worn in {outfit.days_since_worn || 0} days</p>
                        <button className="text-xs text-blue-400 hover:text-blue-300 flex items-center gap-1">View Details <ArrowRight size={12} /></button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Recommended Items (carousel, smaller frames, responsive, with navigation) */}
            {recommendations?.recommended_items?.length > 0 && (
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-base font-medium text-white/80">💎 Items You Might Love ({recommendations.recommended_items.length})</h3>
                  <span className="text-xs text-white/50">Scroll for more →</span>
                </div>
                <div className="relative">
                  <button
                    type="button"
                    onClick={() => scrollCarousel(recommendedCarouselRef, 'left', 400)}
                    className="absolute left-0 top-1/2 -translate-y-1/2 z-10 p-1 bg-white/10 rounded-full hover:bg-white/20"
                    aria-label="Scroll left"
                  >
                    <ChevronLeft size={18} />
                  </button>
                  <div
                    ref={recommendedCarouselRef}
                    className="flex gap-4 overflow-x-auto pb-2 pl-10 pr-10"
                    style={{ scrollBehavior: 'smooth' }}
                  >
                    {recommendations.recommended_items.map((rec, idx) => (
                      <div
                        key={idx}
                        className="glass-card-hover p-2 w-40 flex-shrink-0 space-y-2 hover:shadow-lg transition-all cursor-pointer"
                        onClick={() => setSelectedOutfit(rec.item)}
                      >
                        <div className="aspect-[3/4] rounded-lg overflow-hidden bg-transparent">
                          <div className="w-full h-full bg-white rounded-md p-1.5 flex items-center justify-center">
                            <img
                              src={rec.item.thumbnailUrl || '/models/default-thumbnail.png'}
                              alt={rec.item.name}
                              className="w-full h-full object-contain bg-white"
                              onError={e => { e.target.style.display = 'none'; }}
                            />
                          </div>
                        </div>
                        <div className="mt-2 space-y-1">
                          <div className="flex items-center justify-between mb-1">
                            <span className="text-xs px-2 py-0.5 rounded-full bg-green-500/20 text-green-300">
                              {rec.item.category}
                            </span>
                            {rec.is_library && (
                              <span className="text-xs text-blue-400" title="From Library">📚</span>
                            )}
                          </div>
                          <p className="text-sm font-medium truncate">{rec.item.name}</p>
                          <p className="text-xs text-white/50 truncate">{rec.match_reason.join(', ')}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                  <button
                    type="button"
                    onClick={() => scrollCarousel(recommendedCarouselRef, 'right', 400)}
                    className="absolute right-0 top-1/2 -translate-y-1/2 z-10 p-1 bg-white/10 rounded-full hover:bg-white/20"
                    aria-label="Scroll right"
                  >
                    <ChevronRight size={18} />
                  </button>
                </div>
              </div>
            )}

            {!recommendations?.genre_based?.length && 
             !recommendations?.event_based?.length && 
             !recommendations?.underutilized?.length && 
             !recommendations?.recommended_items?.length && (
              <div className="text-center py-8 text-white/50">
                <Sparkles className="mx-auto mb-2" size={32} />
                <p>Add more outfits to get personalized recommendations!</p>
              </div>
            )}
          </div>

        </div>
      </MainContent>

      {/* Outfit Preview Modal */}
      {selectedOutfit && (
        <div 
          className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4"
          onClick={() => setSelectedOutfit(null)}
        >
          <div 
            className="glass-card p-6 max-w-md w-full space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h3 className="text-xl font-semibold">{selectedOutfit.name}</h3>
              <button
                onClick={() => setSelectedOutfit(null)}
                className="text-white/60 hover:text-white"
              >
                <X size={20} />
              </button>
            </div>

            <div className="space-y-3">
              {selectedOutfit.upper_item && (
                <div className="space-y-1">
                  <p className="text-xs text-white/60">Upper Item</p>
                  <p className="text-sm">{selectedOutfit.upper_item.name}</p>
                </div>
              )}
              
              {selectedOutfit.lower_item && (
                <div className="space-y-1">
                  <p className="text-xs text-white/60">Lower Item</p>
                  <p className="text-sm">{selectedOutfit.lower_item.name}</p>
                </div>
              )}

              <div className="space-y-1">
                <p className="text-xs text-white/60">Times Worn</p>
                <p className="text-sm">{selectedOutfit.wear_count || 0}x</p>
              </div>
            </div>

            <button
              onClick={() => handleUseOutfit(selectedOutfit)}
              className="gradient-button w-full py-3 flex items-center justify-center gap-2"
            >
              <Sparkles size={16} />
              Use This Outfit
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default Dashboard;
