import React, { useState, useEffect } from 'react';
import Sidebar from '../components/Sidebar';
import MainContent from '../components/MainContent';
import api from '../utils/api';
import { toast } from 'sonner';
import { Calendar as CalendarIcon, Edit2, Trash2, Plus } from 'lucide-react';
import { Calendar } from '../components/ui/calendar';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '../components/ui/dialog';
import { Label } from '../components/ui/label';
import { format } from 'date-fns';
import { useNotifications } from '../context/NotificationContext';

const OutfitHistory = () => {
  const [wearHistory, setWearHistory] = useState([]);
  const [outfits, setOutfits] = useState([]);
  const [loading, setLoading] = useState(true);
  const [logModalOpen, setLogModalOpen] = useState(false);
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [selectedLog, setSelectedLog] = useState(null);
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [viewMode, setViewMode] = useState('list'); // 'list' or 'calendar'
  const { addIncomingNotification } = useNotifications();

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const [historyData, outfitsData] = await Promise.all([
        api.getWearHistory(),
        api.getOutfits()
      ]);
      setWearHistory(historyData);
      setOutfits(outfitsData);
    } catch (error) {
      toast.error('Failed to fetch data');
    } finally {
      setLoading(false);
    }
  };

  const handleCreateLog = async (e) => {
    e.preventDefault();
    const formData = {
      outfit_id: e.target.outfit.value,
      worn_date: e.target.logType.value === 'past' ? e.target.date.value : null,
      scheduled_date: e.target.logType.value === 'future' ? e.target.date.value : null,
      notes: e.target.notes.value || null
    };

    try {
      await api.createWearLog(formData);
      
      // Show toast notification
      toast.success('Wear log created!');
      
      // Push system notification
      const outfitName = getOutfitName(formData.outfit_id);
      const logType = formData.worn_date ? 'Worn on' : 'Scheduled for';
      const logDate = formData.worn_date || formData.scheduled_date;
      const dateStr = format(new Date(logDate), 'MMM dd, yyyy');
      
      addIncomingNotification({
        id: `log-${Date.now()}`,
        user_id: 'current',
        type: 'wear_log',
        message: `📝 Log created: "${outfitName}" ${logType} ${dateStr}`,
        outfit_id: formData.outfit_id,
        is_read: false,
        created_at: new Date().toISOString()
      });
      
      setLogModalOpen(false);
      fetchData();
      e.target.reset();
    } catch (error) {
      toast.error('Failed to create log');
    }
  };

  const handleEditLog = async (e) => {
    e.preventDefault();
    const updates = {
      worn_date: e.target.worn_date.value || null,
      scheduled_date: e.target.scheduled_date.value || null,
      notes: e.target.notes.value || null
    };

    try {
      await api.updateWearLog(selectedLog.id, updates);
      
      // Show toast notification
      toast.success('Log updated!');
      
      // Push system notification
      const outfitName = getOutfitName(selectedLog.outfit_id);
      const logType = updates.worn_date ? 'Worn on' : 'Scheduled for';
      const logDate = updates.worn_date || updates.scheduled_date;
      const dateStr = logDate ? format(new Date(logDate), 'MMM dd, yyyy') : 'N/A';
      
      addIncomingNotification({
        id: `log-${Date.now()}`,
        user_id: 'current',
        type: 'wear_log',
        message: `✏️ Log updated: "${outfitName}" ${logType} ${dateStr}`,
        outfit_id: selectedLog.outfit_id,
        is_read: false,
        created_at: new Date().toISOString()
      });
      
      setEditModalOpen(false);
      fetchData();
    } catch (error) {
      toast.error('Failed to update log');
    }
  };

  const handleDeleteLog = async (logId) => {
    if (!window.confirm('Delete this wear log?')) return;
    
    try {
      const deletedLog = wearHistory.find(log => log.id === logId);
      await api.deleteWearLog(logId);
      
      // Show toast notification
      toast.success('Log deleted');
      
      // Push system notification
      const outfitName = deletedLog ? getOutfitName(deletedLog.outfit_id) : 'Unknown outfit';
      
      addIncomingNotification({
        id: `log-${Date.now()}`,
        user_id: 'current',
        type: 'wear_log',
        message: `🗑️ Log deleted: "${outfitName}"`,
        outfit_id: deletedLog?.outfit_id,
        is_read: false,
        created_at: new Date().toISOString()
      });
      
      fetchData();
    } catch (error) {
      toast.error('Failed to delete log');
    }
  };

  const getOutfitName = (outfitId) => {
    const outfit = outfits.find(o => o.id === outfitId);
    return outfit?.name || 'Unknown Outfit';
  };

  const groupLogsByDate = () => {
    const grouped = {};
    wearHistory.forEach(log => {
      const date = log.worn_date || log.scheduled_date;
      if (date) {
        const dateKey = format(new Date(date), 'yyyy-MM-dd');
        if (!grouped[dateKey]) grouped[dateKey] = [];
        grouped[dateKey].push(log);
      }
    });
    return grouped;
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="loading-spinner"></div>
      </div>
    );
  }

  const groupedLogs = groupLogsByDate();

  return (
    <div className="min-h-screen flex" data-testid="outfit-history-page">
      <Sidebar />
      
      <MainContent className="p-8">
        <div className="max-w-7xl mx-auto space-y-6 fade-in">
          {/* Header */}
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-4xl font-bold bg-gradient-to-r from-purple-400 to-blue-400 bg-clip-text text-transparent">
                Outfit History
              </h1>
              <p className="text-white/60 mt-2">{wearHistory.length} wear logs</p>
            </div>
            <div className="flex gap-3">
              <button
                onClick={() => setViewMode(viewMode === 'list' ? 'calendar' : 'list')}
                data-testid="toggle-view-btn"
                className="px-6 py-3 rounded-lg bg-white/10 hover:bg-white/20 text-white font-medium transition flex items-center gap-2 border border-white/20 text-sm"
              >
                <CalendarIcon size={18} />
                {viewMode === 'list' ? 'Calendar View' : 'List View'}
              </button>
              <button
                onClick={() => setLogModalOpen(true)}
                data-testid="add-log-btn"
                className="px-6 py-3 rounded-lg bg-gradient-to-r from-purple-500 to-blue-500 hover:from-purple-600 hover:to-blue-600 text-white font-medium transition flex items-center gap-2 text-sm"
              >
                <Plus size={20} />
                Add Log
              </button>
            </div>
          </div>

          {/* View Modes */}
          {viewMode === 'calendar' ? (
            <div className="space-y-6">
              {/* Calendar Section */}
              <div className="glass-card p-8 space-y-6">
                <div className="flex items-center justify-between">
                  <h2 className="text-2xl font-bold text-white">Outfit Calendar</h2>
                  <div className="flex gap-2">
                    <button
                      onClick={() => setSelectedDate(new Date(selectedDate.getFullYear(), selectedDate.getMonth() - 1))}
                      className="p-2.5 rounded-lg bg-white/10 hover:bg-white/20 transition border border-white/20 text-white hover:text-white"
                      aria-label="Previous month"
                    >
                      ←
                    </button>
                    <div className="px-6 py-2.5 text-white font-semibold text-center min-w-[180px] rounded-lg bg-white/5">
                      {selectedDate.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}
                    </div>
                    <button
                      onClick={() => setSelectedDate(new Date(selectedDate.getFullYear(), selectedDate.getMonth() + 1))}
                      className="p-2.5 rounded-lg bg-white/10 hover:bg-white/20 transition border border-white/20 text-white hover:text-white"
                      aria-label="Next month"
                    >
                      →
                    </button>
                  </div>
                </div>
                
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                  {/* Calendar */}
                  <div className="lg:col-span-2 bg-white/5 p-6 rounded-xl">
                    <Calendar
                      mode="single"
                      selected={selectedDate}
                      onSelect={setSelectedDate}
                      className="rounded-lg w-full"
                      modifiers={{
                        logged: Object.keys(groupedLogs).map(d => new Date(d))
                      }}
                      modifiersStyles={{
                        logged: {
                          backgroundColor: 'rgba(147, 51, 234, 0.6)',
                          fontWeight: 'bold',
                          color: 'white',
                          borderRadius: '0.375rem'
                        }
                      }}
                    />
                  </div>
                  
                  {/* Selected Date Logs */}
                  <div className="glass-card-hover p-6 rounded-xl space-y-4">
                    {selectedDate && (
                      <div className="space-y-4">
                        <h3 className="text-lg font-bold text-white border-b border-white/20 pb-4">
                          {format(selectedDate, 'MMM dd, yyyy')}
                        </h3>
                        <div className="space-y-3 max-h-[450px] overflow-y-auto">
                          {groupedLogs[format(selectedDate, 'yyyy-MM-dd')]?.length > 0 ? (
                            groupedLogs[format(selectedDate, 'yyyy-MM-dd')].map(log => (
                              <div key={log.id} className="bg-white/10 p-4 rounded-lg space-y-2 hover:bg-white/15 transition">
                                <div className="flex items-start justify-between gap-2">
                                  <div className="flex-1 min-w-0">
                                    <p className="font-semibold text-sm text-white truncate">{getOutfitName(log.outfit_id)}</p>
                                    {log.notes && <p className="text-xs text-white/60 mt-1 line-clamp-2">{log.notes}</p>}
                                  </div>
                                  <div className="flex gap-1 flex-shrink-0">
                                    <button
                                      onClick={() => {
                                        setSelectedLog(log);
                                        setEditModalOpen(true);
                                      }}
                                      className="p-2 rounded hover:bg-blue-500/30 text-blue-400 hover:text-blue-300 transition"
                                      title="Edit"
                                    >
                                      <Edit2 size={16} />
                                    </button>
                                    <button
                                      onClick={() => handleDeleteLog(log.id)}
                                      className="p-2 rounded hover:bg-red-500/30 text-red-400 hover:text-red-300 transition"
                                      title="Delete"
                                    >
                                      <Trash2 size={16} />
                                    </button>
                                  </div>
                                </div>
                              </div>
                            ))
                          ) : (
                            <p className="text-sm text-white/60 text-center py-6">No logs for this date</p>
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <div className="space-y-6">
              {/* Past Logs */}
              <div className="glass-card p-8 space-y-6">
                <h2 className="text-2xl font-bold">Past Wear Logs</h2>
                {wearHistory.filter(log => log.worn_date).length === 0 ? (
                  <p className="text-white/60 text-center py-6">No past wear logs</p>
                ) : (
                  <div className="space-y-4">
                    {wearHistory
                      .filter(log => log.worn_date)
                      .sort((a, b) => new Date(b.worn_date) - new Date(a.worn_date))
                      .map(log => (
                        <div
                          key={log.id}
                          data-testid={`wear-log-${log.id}`}
                          className="glass-card-hover p-5 flex items-center justify-between hover:bg-white/10 transition rounded-lg"
                        >
                          <div className="flex-1">
                            <div className="flex items-center gap-4">
                              <div className="w-2.5 h-2.5 rounded-full bg-green-500 flex-shrink-0"></div>
                              <div className="min-w-0">
                                <p className="font-semibold text-base">{getOutfitName(log.outfit_id)}</p>
                                <p className="text-sm text-white/60 mt-1">
                                  Worn on {format(new Date(log.worn_date), 'MMM dd, yyyy')}
                                </p>
                                {log.notes && (
                                  <p className="text-sm text-white/50 mt-2">{log.notes}</p>
                                )}
                              </div>
                            </div>
                          </div>
                          <div className="flex gap-2 ml-4 flex-shrink-0">
                            <button
                              onClick={() => {
                                setSelectedLog(log);
                                setEditModalOpen(true);
                              }}
                              data-testid={`edit-log-${log.id}`}
                              className="text-blue-400 hover:text-blue-300 hover:bg-blue-500/20 p-2.5 rounded-lg transition"
                              title="Edit"
                            >
                              <Edit2 size={18} />
                            </button>
                            <button
                              onClick={() => handleDeleteLog(log.id)}
                              data-testid={`delete-log-${log.id}`}
                              className="text-red-400 hover:text-red-300 hover:bg-red-500/20 p-2.5 rounded-lg transition"
                              title="Delete"
                            >
                              <Trash2 size={18} />
                            </button>
                          </div>
                        </div>
                      ))}
                  </div>
                )}
              </div>

              {/* Scheduled Logs */}
              <div className="glass-card p-8 space-y-6">
                <h2 className="text-2xl font-bold">Scheduled Outfits</h2>
                {wearHistory.filter(log => log.scheduled_date).length === 0 ? (
                  <p className="text-white/60 text-center py-6">No scheduled outfits</p>
                ) : (
                  <div className="space-y-4">
                    {wearHistory
                      .filter(log => log.scheduled_date)
                      .sort((a, b) => new Date(a.scheduled_date) - new Date(b.scheduled_date))
                      .map(log => (
                        <div
                          key={log.id}
                          data-testid={`scheduled-log-${log.id}`}
                          className="glass-card-hover p-5 flex items-center justify-between hover:bg-white/10 transition rounded-lg"
                        >
                          <div className="flex-1">
                            <div className="flex items-center gap-4">
                              <div className="w-2.5 h-2.5 rounded-full bg-yellow-500 flex-shrink-0"></div>
                              <div className="min-w-0">
                                <p className="font-semibold text-base">{getOutfitName(log.outfit_id)}</p>
                                <p className="text-sm text-white/60 mt-1">
                                  Scheduled for {format(new Date(log.scheduled_date), 'MMM dd, yyyy')}
                                </p>
                                {log.notes && (
                                  <p className="text-sm text-white/50 mt-2">{log.notes}</p>
                                )}
                              </div>
                            </div>
                          </div>
                          <div className="flex gap-2 ml-4 flex-shrink-0">
                            <button
                              onClick={() => {
                                setSelectedLog(log);
                                setEditModalOpen(true);
                              }}
                              className="text-blue-400 hover:text-blue-300 hover:bg-blue-500/20 p-2.5 rounded-lg transition"
                              title="Edit"
                            >
                              <Edit2 size={18} />
                            </button>
                            <button
                              onClick={() => handleDeleteLog(log.id)}
                              className="text-red-400 hover:text-red-300 hover:bg-red-500/20 p-2.5 rounded-lg transition"
                              title="Delete"
                            >
                              <Trash2 size={18} />
                            </button>
                          </div>
                        </div>
                      ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </MainContent>

      {/* Create Log Modal */}
      <Dialog open={logModalOpen} onOpenChange={setLogModalOpen}>
        <DialogContent className="glass-card border-white/20">
          <DialogHeader>
            <DialogTitle>Add Wear Log</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleCreateLog} className="space-y-4" data-testid="create-log-form">
            <div>
              <Label>Select Outfit</Label>
              <select
                name="outfit"
                required
                data-testid="log-outfit-select"
                className="glass-input"
              >
                <option value="">Choose an outfit</option>
                {outfits.map(outfit => (
                  <option key={outfit.id} value={outfit.id}>
                    {outfit.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <Label>Log Type</Label>
              <select
                name="logType"
                required
                data-testid="log-type-select"
                className="glass-input"
              >
                <option value="past">Wear Now</option>
                <option value="future">Schedule To Wear</option>
              </select>
            </div>

            <div>
              <Label>Date</Label>
              <input
                type="date"
                name="date"
                required
                data-testid="log-date-input"
                className="glass-input"
              />
            </div>

            <div>
              <Label>Notes (Optional)</Label>
              <textarea
                name="notes"
                data-testid="log-notes-input"
                className="glass-input"
                rows={3}
                placeholder="Add any notes..."
              />
            </div>

            <div className="flex gap-2">
              <button type="submit" data-testid="log-submit-btn" className="gradient-button flex-1">
                Create Log
              </button>
              <button
                type="button"
                onClick={() => setLogModalOpen(false)}
                className="glass-input px-6"
              >
                Cancel
              </button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* Edit Log Modal */}
      {selectedLog && (
        <Dialog open={editModalOpen} onOpenChange={setEditModalOpen}>
          <DialogContent className="glass-card border-white/20">
            <DialogHeader>
              <DialogTitle>Edit Wear Log</DialogTitle>
            </DialogHeader>
            <form onSubmit={handleEditLog} className="space-y-4" data-testid="edit-log-form">
              <div>
                <Label>Worn Date</Label>
                <input
                  type="date"
                  name="worn_date"
                  defaultValue={selectedLog.worn_date?.split('T')[0] || ''}
                  data-testid="edit-worn-date-input"
                  className="glass-input"
                />
              </div>

              <div>
                <Label>Scheduled Date</Label>
                <input
                  type="date"
                  name="scheduled_date"
                  defaultValue={selectedLog.scheduled_date?.split('T')[0] || ''}
                  data-testid="edit-scheduled-date-input"
                  className="glass-input"
                />
              </div>

              <div>
                <Label>Notes</Label>
                <textarea
                  name="notes"
                  defaultValue={selectedLog.notes || ''}
                  data-testid="edit-notes-input"
                  className="glass-input"
                  rows={3}
                />
              </div>

              <div className="flex gap-2">
                <button type="submit" data-testid="edit-log-submit-btn" className="gradient-button flex-1">
                  Save Changes
                </button>
                <button
                  type="button"
                  onClick={() => setEditModalOpen(false)}
                  className="glass-input px-6"
                >
                  Cancel
                </button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      )}
    </div>
  );
};

export default OutfitHistory;
