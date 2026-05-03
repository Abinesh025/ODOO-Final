import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import api from '../../api/axiosInstance';
import { useAuth } from '../../context/AuthContext';
import ThemeToggle from '../../components/ThemeToggle';
import logo from '../../assets/odoo.png';

const Register = () => {
  const { login } = useAuth();
  const [form, setForm] = useState({ name: '', email: '', password: '', role: 'customer' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await api.post('/auth/register', form);

      if (res.data.isOtpRequired) {
        navigate('/verify-otp', { state: { email: form.email, purpose: 'signup' } });
      } else {
        const redirects = {
          customer: '/customer/dashboard',
          organiser: '/organiser/dashboard',
          admin: '/admin/dashboard',
        };
        navigate(redirects[res.data.user.role] || '/');
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Registration failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-odoo-section flex items-center justify-center p-4">
      <div className="absolute top-4 right-4">
        <ThemeToggle />
      </div>
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <Link to="/" className="inline-flex items-center gap-2 mb-6 hover:scale-105 transition-transform">
            <img src={logo} alt="OA Logo" className="h-12 w-12 rounded-2xl shadow-lg object-contain" />
          </Link>
          <h1 className="text-2xl font-bold text-odoo-text">Create account</h1>
          <p className="text-odoo-muted mt-1">Start booking appointments today</p>
        </div>

        <div className="card p-8">
          {error && (
            <div className="mb-4 p-3 rounded-xl bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 text-red-600 dark:text-red-400 text-sm">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="label">Full Name</label>
              <input
                type="text"
                className="input-field"
                placeholder="John Doe"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                required
              />
            </div>
            <div>
              <label className="label">Email Address</label>
              <input
                type="email"
                className="input-field"
                placeholder="you@example.com"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                required
              />
            </div>
            <div>
              <label className="label">Password</label>
              <input
                type="password"
                className="input-field"
                placeholder="Min 9 chars, A-Z, a-z, symbol"
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
                required
                minLength={9}
                pattern="(?=.*[a-z])(?=.*[A-Z])(?=.*[!@#$%^&*(),.?&#34;:{}\|&lt;&gt;]).{9,}"
                title="Must contain at least one uppercase letter, one lowercase letter, one special character, and be more than 8 characters long."
              />
            </div>
            <div>
              <label className="label">I want to</label>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {[
                  { value: 'customer', label: '📅 Book', sub: 'As customer' },
                  { value: 'organiser', label: '⚙️ Manage', sub: 'As organiser' },
                  { value: 'admin', label: '🛡️ Admin', sub: 'System Admin' },
                ].map((opt) => (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => setForm({ ...form, role: opt.value })}
                    className={`p-3 rounded-xl border-2 text-left transition-all ${
                      form.role === opt.value
                        ? 'border-odoo-primary bg-odoo-primary/10'
                        : 'border-odoo-border hover:bg-odoo-section'
                    }`}
                  >
                    <div className="font-medium text-sm">{opt.label}</div>
                    <div className="text-xs text-odoo-muted mt-0.5">{opt.sub}</div>
                  </button>
                ))}
              </div>
            </div>
            <button
              type="submit"
              disabled={loading}
              className="btn-primary w-full text-center mt-2"
            >
              {loading ? 'Creating account...' : 'Create Account'}
            </button>
          </form>

          <p className="text-center text-sm text-odoo-muted mt-6">
            Already have an account?{' '}
            <Link to="/login" className="text-odoo-primary font-medium hover:underline">
              Sign in
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
};

export default Register;
