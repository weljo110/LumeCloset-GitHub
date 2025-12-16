import React, { useState } from 'react';
import Sidebar from '../components/Sidebar';
import MainContent from '../components/MainContent';
import api from '../utils/api';
import { useAuth } from '../context/AuthContext';
import { toast } from 'sonner';
import { User, Mail, Lock, Users, Settings, Save } from 'lucide-react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '../components/ui/dialog';
import { Label } from '../components/ui/label';

const ProfilePage = () => {
  const { user, updateUser } = useAuth();
  const [isEditing, setIsEditing] = useState(false);
  const [passwordModalOpen, setPasswordModalOpen] = useState(false);
  const [mannequinModalOpen, setMannequinModalOpen] = useState(false);
  const [notificationModalOpen, setNotificationModalOpen] = useState(false);
  const [maleSelected, setMaleSelected] = useState(user?.preferences?.sex === 'male');
  const [femaleSelected, setFemaleSelected] = useState(user?.preferences?.sex === 'female');

  const handleUpdateProfile = async (e) => {
    e.preventDefault();
    const updates = {
      full_name: e.target.full_name.value
    };

    try {
      const response = await api.updateProfile(updates);
      updateUser(response.user);
      toast.success('Profile updated successfully!');
      setIsEditing(false);
    } catch (error) {
      toast.error('Failed to update profile');
    }
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    const oldPassword = e.target.old_password.value;
    const newPassword = e.target.new_password.value;
    const confirmPassword = e.target.confirm_password.value;

    if (newPassword !== confirmPassword) {
      toast.error('New passwords do not match');
      return;
    }

    if (newPassword.length < 6) {
      toast.error('Password must be at least 6 characters');
      return;
    }

    try {
      await api.updateProfile({
        old_password: oldPassword,
        password: newPassword
      });
      toast.success('Password changed successfully!');
      setPasswordModalOpen(false);
      e.target.reset();
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Failed to change password');
    }
  };

  const handleChangeMannequin = async (e) => {
    e.preventDefault();
    
    if (!window.confirm('Changing mannequin may affect your saved outfits. Continue?')) {
      return;
    }

    const sex = maleSelected ? 'male' : 'female';

    try {
      const response = await api.updateProfile({ sex });
      updateUser(response.user.user);
      toast.success('Mannequin changed successfully!');
      setMannequinModalOpen(false);
    } catch (error) {
      toast.error('Failed to change mannequin');
    }
  };

  const handleCheckboxChange = (sex) => {
    if (sex === 'male') {
      setMaleSelected(true);
      setFemaleSelected(false);
    } else {
      setFemaleSelected(true);
      setMaleSelected(false);
    }
  };

  const handleUpdateNotifications = async (e) => {
    e.preventDefault();
    
    const settings = {
      repetition_weekly: parseInt(e.target.repetition_weekly.value),
      repetition_monthly: parseInt(e.target.repetition_monthly.value),
      underutilized_days: parseInt(e.target.underutilized_days.value),
      enable_recommendations: e.target.enable_recommendations.checked
    };

    try {
      const response = await api.updateProfile({ notification_settings: settings });
      updateUser(response.user.user);
      toast.success('Notification preferences updated!');
      setNotificationModalOpen(false);
    } catch (error) {
      toast.error('Failed to update preferences');
    }
  };

  return (
    <div className="min-h-screen flex" data-testid="profile-page">
      <Sidebar />
      
      <MainContent className="p-8">
        <div className="max-w-4xl mx-auto space-y-6 fade-in">
          {/* Header */}
          <div>
            <h1 className="text-4xl font-bold bg-gradient-to-r from-purple-400 to-blue-400 bg-clip-text text-transparent">
              Profile Settings
            </h1>
            <p className="text-white/60 mt-2">Manage your account settings and preferences</p>
          </div>

          {/* Account Information */}
          <div className="glass-card p-6 space-y-6">
            <div className="flex items-center justify-between">
              <h2 className="text-2xl font-semibold flex items-center gap-2">
                <User size={24} />
                Account Information
              </h2>
              {!isEditing && (
                <button
                  onClick={() => setIsEditing(true)}
                  data-testid="edit-profile-btn"
                  className="gradient-button px-4 py-2"
                >
                  Edit Profile
                </button>
              )}
            </div>

            {isEditing ? (
              <form onSubmit={handleUpdateProfile} className="space-y-4" data-testid="edit-profile-form">
                <div>
                  <Label>Full Name</Label>
                  <input
                    type="text"
                    name="full_name"
                    defaultValue={user?.full_name}
                    required
                    data-testid="profile-fullname-input"
                    className="glass-input"
                  />
                </div>

                <div className="flex gap-2">
                  <button type="submit" data-testid="save-profile-btn" className="gradient-button flex items-center gap-2">
                    <Save size={18} />
                    Save Changes
                  </button>
                  <button
                    type="button"
                    onClick={() => setIsEditing(false)}
                    className="glass-input px-6"
                  >
                    Cancel
                  </button>
                </div>
              </form>
            ) : (
              <div className="space-y-4">
                <div className="flex items-center gap-3">
                  <div className="w-16 h-16 rounded-full bg-gradient-to-br from-purple-500 to-blue-500 flex items-center justify-center text-2xl font-bold">
                    {user?.full_name?.charAt(0).toUpperCase()}
                  </div>
                  <div>
                    <p className="text-xl font-semibold">{user?.full_name}</p>
                    <p className="text-white/60">{user?.email}</p>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-4 border-t border-white/10">
                  <div>
                    <p className="text-sm text-white/60">Email</p>
                    <p className="font-medium">{user?.email}</p>
                  </div>
                  <div>
                    <p className="text-sm text-white/60">Account Created</p>
                    <p className="font-medium">
                      {user?.created_at ? new Date(user.created_at).toLocaleDateString('en-US', { 
                        year: 'numeric', 
                        month: 'short', 
                        day: 'numeric' 
                      }) : 'N/A'}
                    </p>
                  </div>
                  <div>
                    <p className="text-sm text-white/60">Last Updated</p>
                    <p className="font-medium">
                      {user?.updated_at ? new Date(user.updated_at).toLocaleDateString('en-US', { 
                        year: 'numeric', 
                        month: 'short', 
                        day: 'numeric' 
                      }) : 'N/A'}
                    </p>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Security */}
          <div className="glass-card p-6 space-y-4">
            <h2 className="text-2xl font-semibold flex items-center gap-2">
              <Lock size={24} />
              Security
            </h2>
            <div className="flex items-center justify-between py-4 border-t border-white/10">
              <div>
                <p className="font-medium">Password</p>
                <p className="text-sm text-white/60">Change your account password</p>
              </div>
              <button
                onClick={() => setPasswordModalOpen(true)}
                data-testid="change-password-btn"
                className="gradient-button px-4 py-2"
              >
                Change Password
              </button>
            </div>
          </div>

          {/* Preferences */}
          <div className="glass-card p-6 space-y-4">
            <h2 className="text-2xl font-semibold flex items-center gap-2">
              <Settings size={24} />
              Preferences
            </h2>
            
            {/* Mannequin Selection */}
            <div className="flex items-center justify-between py-4 border-t border-white/10">
              <div>
                <p className="font-medium flex items-center gap-2">
                  <Users size={18} />
                  Mannequin Model
                </p>
                <p className="text-sm text-white/60 mt-1">
                  Currently using: <span className="capitalize text-purple-400">{user?.preferences?.sex}</span> mannequin
                </p>
              </div>
              <button
                onClick={() => {
                  setMaleSelected(user?.preferences?.sex === 'male');
                  setFemaleSelected(user?.preferences?.sex === 'female');
                  setMannequinModalOpen(true);
                }}
                data-testid="change-mannequin-btn"
                className="gradient-button px-4 py-2"
              >
                Change Mannequin
              </button>
            </div>

            {/* Notification Settings */}
            <div className="py-4 border-t border-white/10">
              <div className="flex items-center justify-between">
                <div>
                  <p className="font-medium">Notification Preferences</p>
                  <p className="text-sm text-white/60 mt-1">
                    Customize how the system notifies you about your wardrobe
                  </p>
                </div>
                <button
                  onClick={() => setNotificationModalOpen(true)}
                  data-testid="edit-notifications-btn"
                  className="gradient-button px-4 py-2"
                >
                  Edit Settings
                </button>
              </div>
              
              {/* Current Settings Display */}
              <div className="mt-4 grid grid-cols-2 gap-4 text-sm">
                <div className="glass-input p-3">
                  <p className="text-white/60">Weekly Repetition Alert</p>
                  <p className="font-bold text-lg">
                    {user?.preferences?.notifications?.repetition_weekly || 2}x per week
                  </p>
                </div>
                <div className="glass-input p-3">
                  <p className="text-white/60">Monthly Repetition Alert</p>
                  <p className="font-bold text-lg">
                    {user?.preferences?.notifications?.repetition_monthly || 3}x per month
                  </p>
                </div>
                <div className="glass-input p-3">
                  <p className="text-white/60">Underutilized Items</p>
                  <p className="font-bold text-lg">
                    {user?.preferences?.notifications?.underutilized_days || 30} days
                  </p>
                </div>
                <div className="glass-input p-3">
                  <p className="text-white/60">Recommendations</p>
                  <p className="font-bold text-lg">
                    {user?.preferences?.notifications?.enable_recommendations !== false ? 'Enabled' : 'Disabled'}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </MainContent>

      {/* Change Password Modal */}
      <Dialog open={passwordModalOpen} onOpenChange={setPasswordModalOpen}>
        <DialogContent className="glass-card border-white/20">
          <DialogHeader>
            <DialogTitle>Change Password</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleChangePassword} className="space-y-4" data-testid="change-password-form">
            <div>
              <Label>Current Password</Label>
              <input
                type="password"
                name="old_password"
                required
                data-testid="old-password-input"
                className="glass-input"
                placeholder="Enter current password"
              />
            </div>

            <div>
              <Label>New Password</Label>
              <input
                type="password"
                name="new_password"
                required
                data-testid="new-password-input"
                className="glass-input"
                placeholder="Enter new password"
              />
            </div>

            <div>
              <Label>Confirm New Password</Label>
              <input
                type="password"
                name="confirm_password"
                required
                data-testid="confirm-password-input"
                className="glass-input"
                placeholder="Confirm new password"
              />
            </div>

            <div className="flex gap-2">
              <button type="submit" data-testid="password-submit-btn" className="gradient-button flex-1">
                Change Password
              </button>
              <button
                type="button"
                onClick={() => setPasswordModalOpen(false)}
                className="glass-input px-6"
              >
                Cancel
              </button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* Change Mannequin Modal */}
      <Dialog open={mannequinModalOpen} onOpenChange={setMannequinModalOpen}>
        <DialogContent className="glass-card border-white/20">
          <DialogHeader>
            <DialogTitle>Change Mannequin Model</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleChangeMannequin} className="space-y-4" data-testid="change-mannequin-form">
            <div className="bg-yellow-500/10 border border-yellow-500/30 rounded-lg p-4">
              <p className="text-sm text-yellow-200">
                <strong>Warning:</strong> Changing your mannequin model may affect how your saved outfits appear.
              </p>
            </div>

            <div>
              <Label>Select Mannequin</Label>
              <div className="flex gap-4 mt-2">
                <label className="flex items-center gap-2 cursor-pointer flex-1 glass-card-hover p-4">
                  <input
                    type="checkbox"
                    data-testid="mannequin-male-checkbox"
                    checked={maleSelected}
                    onChange={() => handleCheckboxChange('male')}
                    className="w-4 h-4 accent-purple-500"
                  />
                  <span>Male Mannequin</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer flex-1 glass-card-hover p-4">
                  <input
                    type="checkbox"
                    data-testid="mannequin-female-checkbox"
                    checked={femaleSelected}
                    onChange={() => handleCheckboxChange('female')}
                    className="w-4 h-4 accent-purple-500"
                  />
                  <span>Female Mannequin</span>
                </label>
              </div>
            </div>

            <div className="flex gap-2">
              <button type="submit" data-testid="mannequin-submit-btn" className="gradient-button flex-1">
                Change Mannequin
              </button>
              <button
                type="button"
                onClick={() => setMannequinModalOpen(false)}
                className="glass-input px-6"
              >
                Cancel
              </button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* Notification Settings Modal */}
      <Dialog open={notificationModalOpen} onOpenChange={setNotificationModalOpen}>
        <DialogContent className="glass-card border-white/20">
          <DialogHeader>
            <DialogTitle>Notification Preferences</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleUpdateNotifications} className="space-y-4" data-testid="notification-settings-form">
            <div className="bg-blue-500/10 border border-blue-500/30 rounded-lg p-4">
              <p className="text-sm text-blue-200">
                <strong>How it works:</strong> LumeCloset uses rule-based logic to analyze your wear patterns and suggest diverse outfit combinations. All processing happens locally on your device.
              </p>
            </div>

            <div>
              <Label>Weekly Repetition Alert</Label>
              <p className="text-xs text-white/60 mb-2">Alert when outfit is worn this many times in 7 days</p>
              <input
                type="number"
                name="repetition_weekly"
                min="1"
                max="7"
                defaultValue={user?.preferences?.notifications?.repetition_weekly || 2}
                data-testid="notif-weekly-input"
                className="glass-input"
              />
            </div>

            <div>
              <Label>Monthly Repetition Alert</Label>
              <p className="text-xs text-white/60 mb-2">Alert when outfit is worn this many times in 30 days</p>
              <input
                type="number"
                name="repetition_monthly"
                min="1"
                max="30"
                defaultValue={user?.preferences?.notifications?.repetition_monthly || 3}
                data-testid="notif-monthly-input"
                className="glass-input"
              />
            </div>

            <div>
              <Label>Underutilized Item Alert</Label>
              <p className="text-xs text-white/60 mb-2">Alert when item hasn't been worn for this many days</p>
              <input
                type="number"
                name="underutilized_days"
                min="7"
                max="365"
                defaultValue={user?.preferences?.notifications?.underutilized_days || 30}
                data-testid="notif-underutilized-input"
                className="glass-input"
              />
            </div>

            <div className="flex items-center gap-3 glass-input p-4">
              <input
                type="checkbox"
                name="enable_recommendations"
                defaultChecked={user?.preferences?.notifications?.enable_recommendations !== false}
                data-testid="notif-enable-checkbox"
                className="w-5 h-5 accent-purple-500"
              />
              <div>
                <Label className="font-semibold">Enable Smart Recommendations</Label>
                <p className="text-xs text-white/60">Get suggestions for diverse outfit combinations</p>
              </div>
            </div>

            <div className="flex gap-2">
              <button type="submit" data-testid="notification-submit-btn" className="gradient-button flex-1">
                Save Preferences
              </button>
              <button
                type="button"
                onClick={() => setNotificationModalOpen(false)}
                className="glass-input px-6"
              >
                Cancel
              </button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default ProfilePage;
