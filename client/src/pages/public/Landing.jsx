import { Link } from 'react-router-dom';
import ThemeToggle from '../../components/ThemeToggle';
import logo from '../../assets/odoo.png';

const features = [
  {
    icon: '⚡',
    title: 'Real-Time Availability',
    desc: 'See live slot availability and book instantly without conflicts.',
  },
  {
    icon: '🛡️',
    title: 'Capacity Control',
    desc: 'Smart slot management with max booking limits per time slot.',
  },
  {
    icon: '📊',
    title: 'Organiser Dashboard',
    desc: 'Full control over services, schedules, and booking confirmations.',
  },
  {
    icon: '📈',
    title: 'Admin Analytics',
    desc: 'Monitor peak hours, provider utilization, and system performance.',
  },
  {
    icon: '🔐',
    title: 'Secure Authentication',
    desc: 'OTP-verified accounts with JWT-based session management.',
  },
  {
    icon: '📅',
    title: 'Flexible Scheduling',
    desc: 'Weekly or flexible schedules with custom working hours.',
  },
];

const steps = [
  { step: '01', title: 'Register & Verify', desc: 'Create your account and verify via email OTP.' },
  { step: '02', title: 'Browse Services', desc: 'Find and select the service you need.' },
  { step: '03', title: 'Pick a Slot', desc: 'Choose your preferred date and available time slot.' },
  {
    step: '04',
    title: 'Confirmed!',
    desc: 'Receive instant confirmation and manage your bookings.',
  },
];

const Landing = () => {
  return (
    <div className="min-h-screen bg-odoo-bg text-odoo-text">
      {/* Navbar */}
      <nav className="border-b border-odoo-border sticky top-0 z-50 bg-odoo-bg/80 backdrop-blur-md">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <img src={logo} alt="OA Logo" className="h-10 w-10 rounded-xl shadow-md object-contain" />
            <span className="font-bold text-lg hidden sm:block">
              Odoo Appointment Booking System
            </span>
          </div>
          <div className="flex items-center gap-3">
            <ThemeToggle />
            <Link to="/login" className="btn-secondary text-sm">
              Login
            </Link>
            <Link to="/register" className="btn-primary text-sm">
              Register
            </Link>
          </div>
        </div>
      </nav>

      {/* Hero */}
      <section className="relative py-24 px-4 overflow-hidden">
        {/* Background glow */}
        <div className="absolute inset-0 overflow-hidden pointer-events-none">
          <div className="absolute top-1/4 left-1/2 -translate-x-1/2 w-[600px] h-[600px] rounded-full bg-odoo-primary/5 blur-3xl" />
        </div>

        <div className="max-w-4xl mx-auto text-center relative">
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-odoo-primary/10 border border-odoo-primary/20 text-odoo-primary text-sm font-medium mb-8">
            <span className="w-2 h-2 rounded-full bg-odoo-primary animate-pulse" />
            Odoo Appointment Booking System
          </div>
          <h1 className="text-5xl sm:text-6xl font-extrabold text-odoo-text leading-tight mb-6">
            Online scheduling made <br />
            <span className="block text-odoo-primary">simple, smart, and scalable</span>
          </h1>
          <p className="text-xl text-odoo-muted mb-10 max-w-2xl mx-auto leading-relaxed">
            Book appointments in real-time with conflict-free scheduling, capacity control, and
            powerful analytics — all in one platform.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Link to="/register" className="btn-primary text-base px-8 py-3">
              Get Started Free →
            </Link>
            <Link to="/appointments" className="btn-secondary text-base px-8 py-3">
              Book Appointment
            </Link>
          </div>


        </div>
      </section>

      {/* Features */}
      <section className="py-20 px-4 bg-odoo-section">
        <div className="max-w-7xl mx-auto">
          <h2 className="text-3xl font-bold text-center mb-4">Everything you need</h2>
          <p className="text-center text-odoo-muted mb-12">
            Powerful features for customers, organisers, and admins
          </p>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {features.map((f, i) => (
              <div key={i} className="card p-6 hover:shadow-lg transition-shadow">
                <div className="text-3xl mb-4 text-odoo-accent">{f.icon}</div>
                <h3 className="font-semibold text-lg mb-2">{f.title}</h3>
                <p className="text-odoo-muted text-sm leading-relaxed">{f.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* How it works */}
      <section className="py-20 px-4">
        <div className="max-w-5xl mx-auto">
          <h2 className="text-3xl font-bold text-center mb-4">How It Works</h2>
          <p className="text-center text-odoo-muted mb-12">
            Book your appointment in 4 simple steps
          </p>
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {steps.map((s, i) => (
              <div key={i} className="text-center">
                <div className="w-14 h-14 rounded-2xl bg-odoo-primary text-white font-bold text-lg flex items-center justify-center mx-auto mb-4">
                  {s.step}
                </div>
                <h3 className="font-semibold mb-2">{s.title}</h3>
                <p className="text-odoo-muted text-sm">{s.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="py-20 px-4 bg-odoo-primary">
        <div className="max-w-3xl mx-auto text-center">
          <h2 className="text-3xl font-bold text-white mb-4">Ready to get started?</h2>
          <p className="text-white/80 mb-8">
            Join thousands of users managing their appointments efficiently.
          </p>
          <Link
            to="/register"
            className="inline-block bg-white text-odoo-primary font-bold px-8 py-3 rounded-xl hover:opacity-90 transition-opacity"
          >
            Create Free Account
          </Link>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-odoo-border py-8 text-center text-odoo-muted text-sm">
        <p>© 2024 Odoo Appointment Booking System — Built for Odoo Hackathon</p>
      </footer>
    </div>
  );
};

export default Landing;
