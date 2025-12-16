import React, { useState, useEffect } from 'react';
import Sidebar from '../components/Sidebar';
import MainContent from '../components/MainContent';
import api from '../utils/api';
import { toast } from 'sonner';
import { Bell, Check, CheckCheck, AlertCircle, TrendingUp, Package, RefreshCw, ArrowRight, AlertOctagon, AlertTriangle, Zap, Calendar } from 'lucide-react';
import { format } from 'date-fns';
import { useNotifications } from '../context/NotificationContext';
import { useNavigate } from 'react-router-dom';

const NotificationsPage = () => {
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('all'); // all, repetition, underutilized, recommendation, scheduled, daily_recommendation
  const [generating, setGenerating] = useState(false);
  const { refreshCount, generateAndRefresh, recentNotifications } = useNotifications();
  const navigate = useNavigate();

  useEffect(() => {
    fetchNotifications();
  }, []);

  // Merge incoming realtime notifications into the list
  useEffect(() => {
    if (!recentNotifications || recentNotifications.length === 0) return;
    setNotifications(prev => {
      // Prepend new notifications that aren't already in the list
      const existingIds = new Set(prev.map(p => p.id));
      const newOnes = recentNotifications.filter(n => !existingIds.has(n.id));
      if (newOnes.length === 0) return prev;
      return [...newOnes, ...prev];
    });
  }, [recentNotifications]);

  const fetchNotifications = async () => {
    try {
      const data = await api.getNotifications();
      setNotifications(data);
    } catch (error) {
      toast.error('Failed to fetch notifications');
    } finally {
      setLoading(false);
    }
  };

  const markAsRead = async (notifId) => {
    try {
      await api.markNotificationRead(notifId);
      setNotifications(notifications.map(n => 
        n.id === notifId ? { ...n, is_read: true } : n
      ));
      refreshCount(); // Update sidebar badge
    } catch (error) {
      toast.error('Failed to mark as read');
    }
  };

  const handleNotificationClick = async (notification) => {
    // Mark as read
    if (!notification.is_read) {
      await markAsRead(notification.id);
    }

    // Navigate if it has an action
    if (notification.outfit_id && notification.action_url) {
      // Navigate to composer with outfit pre-loaded
      navigate(notification.action_url, {
        state: {
          preloadOutfitId: notification.outfit_id
        }
      });
    }
  };

  const markAllAsRead = async () => {
    try {
      await api.markAllNotificationsRead();
      setNotifications(notifications.map(n => ({ ...n, is_read: true })));
      refreshCount(); // Update sidebar badge
      toast.success('All marked as read');
    } catch (error) {
      toast.error('Failed to mark all as read');
    }
  };

  const handleGenerateNotifications = async () => {
    setGenerating(true);
    try {
      await generateAndRefresh();
      await fetchNotifications();
      toast.success('Notifications refreshed');
    } catch (error) {
      toast.error('Failed to generate notifications');
    } finally {
      setGenerating(false);
    }
  };

  const getIcon = (type, subtype) => {
    if (type === 'repetition') {
      if (subtype === 'day_before_reminder') {
        return Calendar;
      }
      return AlertCircle;
    }
    switch (type) {
      case 'underutilized':
        return Package;
      case 'recommendation':
        return TrendingUp;
      case 'scheduled':
        return RefreshCw;
      case 'daily_recommendation':
        return CheckCheck;
      default:
        return Bell;
    }
  };

  const getColor = (type, subtype) => {
    if (type === 'repetition') {
      if (subtype === 'day_before_reminder') {
        return 'from-indigo-500 to-purple-500';
      }
      return 'from-orange-500 to-red-500';
    }
    switch (type) {
      case 'underutilized':
        return 'from-blue-500 to-cyan-500';
      case 'recommendation':
        return 'from-green-500 to-emerald-500';
      case 'scheduled':
        return 'from-purple-500 to-pink-500';
      case 'daily_recommendation':
        return 'from-emerald-500 to-green-500';
      default:
        return 'from-purple-500 to-blue-500';
    }
  };

  const getRepetitionLabel = (message, subtype) => {
    if (subtype === 'day_before_reminder') {
      return '📅 Day-Before Reminder';
    }
    if (message.includes('Quick repeat')) {
      return '⚠️ Quick Repeat';
    }
    if (message.includes('Heavy repetition')) {
      return '🔄 Heavy Repetition';
    }
    if (message.includes('Excessive wear')) {
      return '🚨 Excessive Wear';
    }
    return '⚠️ Repetition Alert';
  };

  const groupNotificationsByDate = () => {
    const today = new Date();
    const todayStart = new Date(today.getFullYear(), today.getMonth(), today.getDate());
    const weekStart = new Date(todayStart.getTime() - 7 * 24 * 60 * 60 * 1000);

    const groups = {
      today: [],
      thisWeek: [],
      older: []
    };

    notifications.forEach(notif => {
      const notifDate = new Date(notif.created_at);
      if (notifDate >= todayStart) {
        groups.today.push(notif);
      } else if (notifDate >= weekStart) {
        groups.thisWeek.push(notif);
      } else {
        groups.older.push(notif);
      }
    });

    return groups;
  };

  const filteredNotifications = filter === 'all' 
    ? notifications 
    : notifications.filter(n => n.type === filter);

  const unreadCount = notifications.filter(n => !n.is_read).length;

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="loading-spinner"></div>
      </div>
    );
  }

  const groupedNotifs = groupNotificationsByDate();

  return (
    <div className="min-h-screen flex" data-testid="notifications-page">
      <Sidebar />
      
      <MainContent className="p-6">
        <div className="max-w-4xl mx-auto space-y-4 fade-in">
          {/* Header */}
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold bg-gradient-to-r from-purple-400 to-blue-400 bg-clip-text text-transparent">
                Notifications
              </h1>
              <p className="text-white/60 text-sm mt-1">
                {unreadCount} unread
              </p>
            </div>
            <div className="flex gap-2">
              <button
                onClick={handleGenerateNotifications}
                disabled={generating}
                data-testid="refresh-notifications-btn"
                className="glass-input px-3 py-2 flex items-center gap-2 text-sm hover:bg-white/10 disabled:opacity-50"
              >
                <RefreshCw size={16} className={generating ? 'animate-spin' : ''} />
                Refresh
              </button>
              {unreadCount > 0 && (
                <button
                  onClick={markAllAsRead}
                  data-testid="mark-all-read-btn"
                  className="gradient-button px-3 py-2 flex items-center gap-2 text-sm"
                >
                  <CheckCheck size={16} />
                  Mark All Read
                </button>
              )}
            </div>
          </div>

          {/* Filters */}
          <div className="glass-card p-3">
            <div className="flex gap-2 overflow-x-auto">
              {[
                { value: 'all', label: 'All' },
                { value: 'repetition', label: 'Repetition' }
              ].map(f => (
                <button
                  key={f.value}
                  onClick={() => setFilter(f.value)}
                  data-testid={`filter-${f.value}-btn`}
                  className={`px-3 py-1.5 rounded-lg transition-all whitespace-nowrap text-sm ${
                    filter === f.value
                      ? 'bg-gradient-to-r from-purple-600 to-blue-600'
                      : 'glass-input hover:bg-white/10'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>
          </div>

          {/* Notifications List */}
          {filteredNotifications.length === 0 ? (
            <div className="glass-card p-12 text-center">
              <Bell size={48} className="mx-auto mb-4 text-white/40" />
              <p className="text-white/60">No notifications to show</p>
            </div>
          ) : (
            <div className="space-y-6">
              {/* Today */}
              {groupedNotifs.today.filter(n => filter === 'all' || n.type === filter).length > 0 && (
                <div className="space-y-3">
                  <h2 className="text-lg font-semibold text-white/80">Today</h2>
                  {groupedNotifs.today
                    .filter(n => filter === 'all' || n.type === filter)
                    .map(notif => {
                      const Icon = getIcon(notif.type, notif.subtype);
                      return (
                        <div
                          key={notif.id}
                          data-testid={`notification-${notif.id}`}
                          className={`glass-card-hover p-4 flex items-start gap-4 ${
                            !notif.is_read ? 'border-l-4 border-orange-500 bg-orange-500/5' : ''
                          } ${notif.outfit_id ? 'cursor-pointer' : ''}`}
                          onClick={() => notif.outfit_id && handleNotificationClick(notif)}
                        >
                          <div className="flex-1">
                            <div className="flex items-center gap-3 mb-2">
                              <div className={`w-10 h-10 rounded-lg bg-gradient-to-br ${getColor(notif.type, notif.subtype)} flex items-center justify-center flex-shrink-0`}>
                                <Icon size={20} />
                              </div>
                              {!notif.is_read && (
                                <div className="flex items-center gap-2 px-2 py-1 rounded-full bg-orange-500/20 border border-orange-500/30">
                                  <AlertOctagon size={14} className="text-orange-400" />
                                  <span className="text-xs font-medium text-orange-400">Unread</span>
                                </div>
                              )}
                              {notif.type === 'repetition' && notif.repetition_count && (
                                <div className="flex items-center gap-1 px-2 py-1 rounded-full bg-red-500/20 border border-red-500/30">
                                  <Zap size={14} className="text-red-400" />
                                  <span className="text-xs font-medium text-red-400">{notif.repetition_count}x Today</span>
                                </div>
                              )}
                            </div>
                            <p className="font-medium capitalize">
                              {notif.type === 'repetition' ? (
                                <span>{getRepetitionLabel(notif.message, notif.subtype)}</span>
                              ) : notif.type === 'underutilized' ? (
                                <span>Underutilized</span>
                              ) : notif.type === 'recommendation' ? (
                                <span>Suggestion</span>
                              ) : notif.type === 'scheduled' ? (
                                <span>Scheduled Reminder</span>
                              ) : notif.type === 'daily_recommendation' ? (
                                <span>Daily Recommendation</span>
                              ) : (
                                <span>{notif.type.replace('_', ' ')}</span>
                              )}
                            </p>
                            <p className="text-sm text-white/80 mt-1">
                              {notif.type === 'repetition' ? (
                                <span>{notif.message}</span>
                              ) : (
                                <span>{notif.message}</span>
                              )}
                            </p>
                            <p className="text-xs text-white/50 mt-2">
                              {format(new Date(notif.created_at), 'hh:mm a')}
                            </p>
                            {notif.outfit_id && (
                              <button 
                                className="text-xs text-blue-400 hover:text-blue-300 mt-2 flex items-center gap-1"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleNotificationClick(notif);
                                }}
                              >
                                View in Composer <ArrowRight size={12} />
                              </button>
                            )}
                          </div>
                          {!notif.is_read && (
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                markAsRead(notif.id);
                              }}
                              data-testid={`mark-read-${notif.id}`}
                              className="text-purple-400 hover:text-purple-300 p-2"
                            >
                              <Check size={18} />
                            </button>
                          )}
                        </div>
                      );
                    })}
                </div>
              )}

              {/* This Week */}
              {groupedNotifs.thisWeek.filter(n => filter === 'all' || n.type === filter).length > 0 && (
                <div className="space-y-3">
                  <h2 className="text-lg font-semibold text-white/80">This Week</h2>
                  {groupedNotifs.thisWeek
                    .filter(n => filter === 'all' || n.type === filter)
                    .map(notif => {
                      const Icon = getIcon(notif.type, notif.subtype);
                      return (
                        <div
                          key={notif.id}
                          data-testid={`notification-${notif.id}`}
                          className={`glass-card-hover p-4 flex items-start gap-4 ${
                            !notif.is_read ? 'border-l-4 border-orange-500 bg-orange-500/5' : ''
                          } ${notif.outfit_id ? 'cursor-pointer' : ''}`}
                          onClick={() => notif.outfit_id && handleNotificationClick(notif)}
                        >
                          <div className="flex-1">
                            <div className="flex items-center gap-3 mb-2">
                              <div className={`w-10 h-10 rounded-lg bg-gradient-to-br ${getColor(notif.type, notif.subtype)} flex items-center justify-center flex-shrink-0`}>
                                <Icon size={20} />
                              </div>
                              {!notif.is_read && (
                                <div className="flex items-center gap-2 px-2 py-1 rounded-full bg-orange-500/20 border border-orange-500/30">
                                  <AlertOctagon size={14} className="text-orange-400" />
                                  <span className="text-xs font-medium text-orange-400">Unread</span>
                                </div>
                              )}
                              {notif.type === 'repetition' && notif.repetition_count && (
                                <div className="flex items-center gap-1 px-2 py-1 rounded-full bg-red-500/20 border border-red-500/30">
                                  <Zap size={14} className="text-red-400" />
                                  <span className="text-xs font-medium text-red-400">{notif.repetition_count}x</span>
                                </div>
                              )}
                            </div>
                            <p className="font-medium capitalize">
                              {notif.type === 'repetition' ? (
                                <span>{getRepetitionLabel(notif.message, notif.subtype)}</span>
                              ) : (
                                <span>{notif.type.replace('_', ' ')}</span>
                              )}
                            </p>
                            <p className="text-sm text-white/80 mt-1">{notif.message}</p>
                            <p className="text-xs text-white/50 mt-2">
                              {format(new Date(notif.created_at), 'MMM dd, hh:mm a')}
                            </p>
                            {notif.outfit_id && (
                              <button 
                                className="text-xs text-blue-400 hover:text-blue-300 mt-2 flex items-center gap-1"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleNotificationClick(notif);
                                }}
                              >
                                View in Composer <ArrowRight size={12} />
                              </button>
                            )}
                          </div>
                          {!notif.is_read && (
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                markAsRead(notif.id);
                              }}
                              data-testid={`mark-read-${notif.id}`}
                              className="text-purple-400 hover:text-purple-300 p-2"
                            >
                              <Check size={18} />
                            </button>
                          )}
                        </div>
                      );
                    })}
                </div>
              )}

              {/* Older */}
              {groupedNotifs.older.filter(n => filter === 'all' || n.type === filter).length > 0 && (
                <div className="space-y-3">
                  <h2 className="text-lg font-semibold text-white/80">Older</h2>
                  {groupedNotifs.older
                    .filter(n => filter === 'all' || n.type === filter)
                    .map(notif => {
                      const Icon = getIcon(notif.type);
                      return (
                        <div
                          key={notif.id}
                          data-testid={`notification-${notif.id}`}
                          className={`glass-card-hover p-4 flex items-start gap-4 ${
                            !notif.is_read ? 'border-l-4 border-orange-500 bg-orange-500/5' : ''
                          } ${notif.outfit_id ? 'cursor-pointer' : ''}`}
                          onClick={() => notif.outfit_id && handleNotificationClick(notif)}
                        >
                          <div className="flex-1">
                            <div className="flex items-center gap-3 mb-2">
                              <div className={`w-10 h-10 rounded-lg bg-gradient-to-br ${getColor(notif.type)} flex items-center justify-center flex-shrink-0`}>
                                <Icon size={20} />
                              </div>
                              {!notif.is_read && (
                                <div className="flex items-center gap-2 px-2 py-1 rounded-full bg-orange-500/20 border border-orange-500/30">
                                  <AlertOctagon size={14} className="text-orange-400" />
                                  <span className="text-xs font-medium text-orange-400">Unread</span>
                                </div>
                              )}
                            </div>
                            <p className="font-medium capitalize">{notif.type.replace('_', ' ')}</p>
                            <p className="text-sm text-white/80 mt-1">{notif.message}</p>
                            <p className="text-xs text-white/50 mt-2">
                              {format(new Date(notif.created_at), 'MMM dd, yyyy hh:mm a')}
                            </p>
                            {notif.outfit_id && (
                              <button 
                                className="text-xs text-blue-400 hover:text-blue-300 mt-2 flex items-center gap-1"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleNotificationClick(notif);
                                }}
                              >
                                View in Composer <ArrowRight size={12} />
                              </button>
                            )}
                          </div>
                          {!notif.is_read && (
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                markAsRead(notif.id);
                              }}
                              data-testid={`mark-read-${notif.id}`}
                              className="text-purple-400 hover:text-purple-300 p-2"
                            >
                              <Check size={18} />
                            </button>
                          )}
                        </div>
                      );
                    })}
                </div>
              )}
            </div>
          )}
        </div>
      </MainContent>
    </div>
  );
};

export default NotificationsPage;
