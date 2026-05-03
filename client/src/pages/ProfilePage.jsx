import { useState, useRef } from 'react';
import DashboardLayout from '../components/DashboardLayout';
import { useAuth } from '../context/AuthContext';
import api from '../api/axiosInstance';

const ProfilePage = () => {
  const { user, fetchMe } = useAuth();
  const [loading, setLoading] = useState(false);
  const [preview, setPreview] = useState(null);
  const [file, setFile] = useState(null);
  const fileInputRef = useRef(null);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const handleFileChange = (e) => {
    const selected = e.target.files[0];
    if (selected) {
      if (!selected.type.startsWith('image/')) {
        setError('Allow only image files');
        return;
      }
      if (selected.size > 5 * 1024 * 1024) {
        setError('Limit file size to 5MB');
        return;
      }
      setError('');
      setFile(selected);
      const reader = new FileReader();
      reader.onloadend = () => {
        setPreview(reader.result);
      };
      reader.readAsDataURL(selected);
    }
  };

  const handleUpload = async () => {
    if (!file) {
      setError('Please select an image');
      return;
    }
    setLoading(true);
    setError('');
    setMessage('');

    const formData = new FormData();
    formData.append('profilePhoto', file);

    try {
      await api.patch('/users/profile-photo', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      await fetchMe();
      setMessage('Profile photo updated successfully!');
      setFile(null);
    } catch (err) {
      setError('Failed to update profile photo');
    } finally {
      setLoading(false);
    }
  };

  return (
    <DashboardLayout title="My Profile">
      <div className="max-w-2xl mx-auto mt-8">
        <div className="card p-8">
          <div className="flex flex-col md:flex-row gap-8 items-start">
            <div className="flex flex-col items-center gap-4">
              <div className="w-32 h-32 rounded-full bg-odoo-primary flex items-center justify-center text-white text-4xl font-bold overflow-hidden border-4 border-odoo-border">
                {preview ? (
                  <img src={preview} alt="Preview" className="w-full h-full object-cover" />
                ) : user?.profilePhoto ? (
                  <img
                    src={user.profilePhoto}
                    alt={user.name}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  user?.name?.[0]?.toUpperCase()
                )}
              </div>
              <input
                type="file"
                ref={fileInputRef}
                onChange={handleFileChange}
                className="hidden"
                accept="image/*"
              />
              <button
                onClick={() => fileInputRef.current?.click()}
                className="btn-secondary text-sm py-1.5 px-4"
              >
                Choose Image
              </button>
              {file && (
                <button
                  onClick={handleUpload}
                  disabled={loading}
                  className="btn-primary text-sm py-1.5 px-4 w-full"
                >
                  {loading ? 'Uploading...' : 'Save Photo'}
                </button>
              )}
            </div>

            <div className="flex-1 w-full space-y-4">
              {error && (
                <div className="p-3 bg-red-100 text-red-700 rounded-lg text-sm">{error}</div>
              )}
              {message && (
                <div className="p-3 bg-green-100 text-green-700 rounded-lg text-sm">{message}</div>
              )}

              <div>
                <label className="label">Full Name</label>
                <div className="input-field bg-odoo-section">{user?.name}</div>
              </div>
              <div>
                <label className="label">Email Address</label>
                <div className="input-field bg-odoo-section">{user?.email}</div>
              </div>
              <div>
                <label className="label">Role</label>
                <div className="input-field bg-odoo-section capitalize">{user?.role}</div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
};

export default ProfilePage;
