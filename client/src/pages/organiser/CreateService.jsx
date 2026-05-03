import { useState, useEffect } from 'react';
import { useNavigate, useParams, useLocation } from 'react-router-dom';
import {
  ClipboardList,
  Users,
  Calendar,
  Settings,
  HelpCircle,
  Rocket,
  User,
  Pencil,
  Layout,
  CheckCircle,
  Save,
  Eye,
  ChevronRight,
  ChevronLeft,
  Trash2,
  Plus,
} from 'lucide-react';
import DashboardLayout from '../../components/DashboardLayout';
import api from '../../api/axiosInstance';
import { useAuth } from '../../context/AuthContext';

const DAYS = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'];

const defaultSchedule = DAYS.reduce(
  (acc, d) => ({
    ...acc,
    [d]: { enabled: d !== 'saturday' && d !== 'sunday', slots: [{ start: '09:00', end: '17:00' }] },
  }),
  {}
);

const CreateService = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const { user } = useAuth();
  const isAdmin = user?.role === 'admin';
  const rolePath = isAdmin ? '/admin' : '/organiser';

  const [loading, setLoading] = useState(false);
  const [fetching, setFetching] = useState(!!id);
  const [error, setError] = useState('');
  const [activeTab, setActiveTab] = useState('basic');

  const [organisers, setOrganisers] = useState([]);
  const [availableResources, setAvailableResources] = useState([]);
  const [availableProviders, setAvailableProviders] = useState([]);

  const [form, setForm] = useState({
    title: '',
    description: '',
    duration: 30,
    venue: '',
    appointmentMode: 'individual',
    scheduleType: 'weekly',
    weeklySchedule: defaultSchedule,
    capacity: 1,
    maxBookingsPerSlot: 1,
    manageCapacity: false,
    bufferBefore: 0,
    bufferAfter: 0,
    advancePaymentEnabled: false,
    price: 0,
    manualConfirmationEnabled: false,
    allowCancellation: true,
    cancellationTimeLimit: 24,
    allowReschedule: true,
    rescheduleTimeLimit: 24,
    manualAssignment: false,
    questions: [],
    shareSlug: '',
    allowUnpublishedShareLink: false,
    isPublished: false,
    providers: [],
    resources: [],
    organiser: '',
  });

  useEffect(() => {
    if (id) {
      api
        .get(`/services/${id}`)
        .then((res) => {
          setForm(res.data.service);
          setFetching(false);
        })
        .catch(() => {
          setError('Failed to fetch service data');
          setFetching(false);
        });
    }

    if (isAdmin) {
      api.get('/admin/organisers').then((res) => setOrganisers(res.data.organisers));
      api.get('/admin/users?role=organiser').then((res) => setAvailableProviders(res.data.users));
      api.get('/resources').then((res) => setAvailableResources(res.data.resources));
    } else {
      api
        .get('/resources')
        .then((res) => setAvailableResources(res.data.resources))
        .catch(() => {});
      setAvailableProviders([{ _id: user._id, name: user.name, email: user.email }]);
    }
  }, [id, isAdmin, user]);

  const set = (key, val) => setForm((f) => ({ ...f, [key]: val }));

  const toggleDay = (day) => {
    const s = { ...form.weeklySchedule };
    s[day] = { ...s[day], enabled: !s[day].enabled };
    set('weeklySchedule', s);
  };

  const updateSlot = (day, i, field, val) => {
    const s = { ...form.weeklySchedule };
    s[day].slots[i][field] = val;
    set('weeklySchedule', s);
  };

  const addQuestion = () =>
    set('questions', [
      ...form.questions,
      { question: '', type: 'text', options: [], required: false },
    ]);
  const removeQuestion = (i) =>
    set(
      'questions',
      form.questions.filter((_, idx) => idx !== i)
    );
  const updateQuestion = (i, key, val) => {
    const q = [...form.questions];
    q[i][key] = val;
    set('questions', q);
  };

  const handleSubmit = async (e, publishStatus) => {
    e.preventDefault();
    if (!form.title || !form.duration) {
      setError('Title and duration are required');
      return;
    }
    setLoading(true);
    setError('');

    const payload = {
      ...form,
      isPublished: publishStatus,
      venue: form.venue?.trim() || 'Online',
    };
    if (!payload.shareSlug) {
      payload.shareSlug =
        payload.title.toLowerCase().replace(/[^a-z0-9]+/g, '-') +
        '-' +
        Math.floor(Math.random() * 1000);
    }

    if (/^-?\d+$/.test(form.title.trim())) {
      setError('Service title cannot be just a number. Please provide a descriptive title.');
      setLoading(false);
      window.scrollTo(0, 0);
      return;
    }

    try {
      if (id) {
        await api.put(`/services/${id}`, payload);
      } else {
        await api.post('/services', payload);
      }
      navigate(`${rolePath}/services`);
    } catch (err) {
      setError(err.response?.data?.message || `Failed to ${id ? 'update' : 'create'} service`);
    } finally {
      setLoading(false);
    }
  };

  const tabs = ['basic', 'resources', 'schedule', 'rules', 'questions', 'publish'];
  const tabLabels = {
    basic: (
      <>
        <ClipboardList className="h-4 w-4" /> Basic Info
      </>
    ),
    resources: (
      <>
        <Users className="h-4 w-4" /> Users/Resources
      </>
    ),
    schedule: (
      <>
        <Calendar className="h-4 w-4" /> Availability
      </>
    ),
    rules: (
      <>
        <Settings className="h-4 w-4" /> Rules
      </>
    ),
    questions: (
      <>
        <HelpCircle className="h-4 w-4" /> Questions
      </>
    ),
    publish: (
      <>
        <Rocket className="h-4 w-4" /> Publish
      </>
    ),
  };

  return (
    <DashboardLayout title="Create Appointment Type">
      <div className="max-w-3xl mx-auto">
        {/* Tab nav */}
        <div className="flex flex-wrap gap-1 mb-6 bg-odoo-section p-1 rounded-xl">
          {tabs.map((t) => (
            <button
              key={t}
              onClick={() => setActiveTab(t)}
              className={`flex-1 py-2 px-3 rounded-lg text-sm font-medium transition-all flex items-center justify-center gap-2 ${
                activeTab === t
                  ? 'bg-odoo-card shadow text-odoo-text'
                  : 'text-odoo-muted hover:text-odoo-text'
              }`}
            >
              {tabLabels[t]}
            </button>
          ))}
        </div>

        {error && (
          <div className="mb-4 p-3 rounded-xl bg-red-50 border border-red-200 text-red-600 text-sm">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit}>
          {/* Basic Info */}
          {activeTab === 'basic' && (
            <div className="card p-6 space-y-5">
              <h3 className="font-semibold text-lg border-b border-odoo-border pb-2 mb-2">
                Basic Information
              </h3>
              <div>
                <label className="label">Appointment Title *</label>
                <input
                  type="text"
                  className="input-field"
                  placeholder="e.g. Initial Consultation"
                  value={form.title}
                  onChange={(e) => {
                    set('title', e.target.value);
                    if (!form.shareSlug)
                      set('shareSlug', e.target.value.toLowerCase().replace(/[^a-z0-9]+/g, '-'));
                  }}
                  required
                />
              </div>

              <div>
                <label className="label">Share URL Slug</label>
                <div className="flex gap-2">
                  <span className="flex items-center px-3 rounded-xl bg-odoo-section border border-odoo-border text-sm text-odoo-muted">
                    /book/
                  </span>
                  <input
                    type="text"
                    className="input-field"
                    placeholder="initial-consultation"
                    value={form.shareSlug}
                    onChange={(e) => set('shareSlug', e.target.value)}
                  />
                </div>
                <label className="flex items-center gap-2 mt-2 text-sm text-odoo-text cursor-pointer">
                  <input
                    type="checkbox"
                    className="w-4 h-4 accent-odoo-primary"
                    checked={form.allowUnpublishedShareLink}
                    onChange={(e) => set('allowUnpublishedShareLink', e.target.checked)}
                  />
                  Allow unpublished appointment to be accessed via share link
                </label>
              </div>

              <div>
                <label className="label">Description</label>
                <textarea
                  className="input-field"
                  rows={3}
                  placeholder="Describe what this appointment entails..."
                  value={form.description}
                  onChange={(e) => set('description', e.target.value)}
                />
              </div>

              {isAdmin && (
                <div>
                  <label className="label">Organiser (Owner) *</label>
                  <select
                    className="input-field"
                    value={form.organiser}
                    onChange={(e) => set('organiser', e.target.value)}
                    required
                  >
                    <option value="">Select Organiser</option>
                    {organisers.map((o) => (
                      <option key={o._id} value={o._id}>
                        {o.name} ({o.email})
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="label">Duration (minutes) *</label>
                  <select
                    className="input-field"
                    value={form.duration}
                    onChange={(e) => set('duration', Number(e.target.value))}
                  >
                    {[15, 20, 30, 45, 60, 90, 120].map((d) => (
                      <option key={d} value={d}>
                        {d} min
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="label">Venue / Location</label>
                  <input
                    type="text"
                    className="input-field"
                    placeholder="e.g. Room 101, Online Link"
                    value={form.venue}
                    onChange={(e) => set('venue', e.target.value)}
                  />
                </div>
              </div>

              <div>
                <label className="label">Appointment Mode</label>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  {[
                    { v: 'individual', l: 'Individual', i: User, s: 'One organizer' },
                    { v: 'team', l: 'Team', i: Users, s: 'Multiple organizers' },
                    { v: 'resource', l: 'Resource', i: Layout, s: 'Rooms, machines' },
                  ].map((o) => (
                    <button
                      key={o.v}
                      type="button"
                      onClick={() => set('appointmentMode', o.v)}
                      className={`p-3 rounded-xl border-2 text-left transition-all ${form.appointmentMode === o.v ? 'border-odoo-primary bg-odoo-primary/10' : 'border-odoo-border'}`}
                    >
                      <div className="flex items-center gap-2 font-medium text-sm">
                        <o.i className="h-4 w-4" /> {o.l}
                      </div>
                      <div className="text-xs text-odoo-muted mt-1">{o.s}</div>
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex justify-end pt-4">
                <button
                  type="button"
                  onClick={() => setActiveTab('resources')}
                  className="btn-primary flex items-center gap-2"
                >
                  Next: Users/Resources <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          )}

          {/* Resources / Users */}
          {activeTab === 'resources' && (
            <div className="card p-6 space-y-5">
              <h3 className="font-semibold text-lg border-b border-odoo-border pb-2 mb-2">
                Assign Users / Resources
              </h3>
              <p className="text-sm text-odoo-muted mb-4">
                Assignment mode is currently set to:{' '}
                <strong className="capitalize">{form.appointmentMode}</strong>
              </p>

              {form.appointmentMode === 'individual' && (
                <div>
                  <label className="label">Select Organizer</label>
                  <select
                    className="input-field text-sm"
                    value={form.providers[0] || ''}
                    onChange={(e) => set('providers', [e.target.value])}
                  >
                    <option value="">Select an organizer</option>
                    {availableProviders.map((p) => (
                      <option key={p._id} value={p._id}>
                        {p.name}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {form.appointmentMode === 'team' && (
                <div>
                  <label className="label">Select Organizers</label>
                  <div className="p-3 border rounded-xl space-y-2 max-h-48 overflow-y-auto">
                    {availableProviders.map((p) => (
                      <label key={p._id} className="flex items-center gap-2 text-sm cursor-pointer">
                        <input
                          type="checkbox"
                          checked={form.providers.includes(p._id)}
                          onChange={(e) => {
                            const pArr = e.target.checked
                              ? [...form.providers, p._id]
                              : form.providers.filter((pid) => pid !== p._id);
                            set('providers', pArr);
                          }}
                        />
                        {p.name}
                      </label>
                    ))}
                  </div>
                </div>
              )}

              {form.appointmentMode === 'resource' && (
                <div>
                  <label className="label">Select Resources</label>
                  <div className="p-3 border rounded-xl space-y-2 max-h-48 overflow-y-auto">
                    {availableResources.length === 0 ? (
                      <p className="text-xs text-odoo-muted italic">
                        No resources available. Create one in Admin dashboard.
                      </p>
                    ) : (
                      availableResources.map((r) => (
                        <label
                          key={r._id}
                          className="flex items-center gap-2 text-sm cursor-pointer"
                        >
                          <input
                            type="checkbox"
                            checked={form.resources.includes(r._id)}
                            onChange={(e) => {
                              const rArr = e.target.checked
                                ? [...form.resources, r._id]
                                : form.resources.filter((rid) => rid !== r._id);
                              set('resources', rArr);
                            }}
                          />
                          {r.name} ({r.type})
                        </label>
                      ))
                    )}
                  </div>
                </div>
              )}

              <div className="flex justify-between pt-4">
                <button
                  type="button"
                  onClick={() => setActiveTab('basic')}
                  className="btn-secondary flex items-center gap-2"
                >
                  <ChevronLeft className="h-4 w-4" /> Back
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('schedule')}
                  className="btn-primary flex items-center gap-2"
                >
                  Next: Availability <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          )}

          {/* Schedule */}
          {activeTab === 'schedule' && (
            <div className="card p-6 space-y-5">
              <h3 className="font-semibold text-lg border-b border-odoo-border pb-2 mb-2">
                Availability Schedule
              </h3>

              <div>
                <label className="label">Schedule Type</label>
                <div className="grid grid-cols-2 gap-3 mb-4">
                  {[
                    {
                      v: 'weekly',
                      l: 'Weekly Recurring',
                      i: Calendar,
                      s: 'Set standard working hours',
                    },
                    {
                      v: 'flexible',
                      l: 'Flexible Dates',
                      i: Layout,
                      s: 'Set availability for specific dates',
                    },
                  ].map((o) => (
                    <button
                      key={o.v}
                      type="button"
                      onClick={() => set('scheduleType', o.v)}
                      className={`p-3 rounded-xl border-2 text-left transition-all ${form.scheduleType === o.v ? 'border-odoo-primary bg-odoo-primary/10' : 'border-odoo-border'}`}
                    >
                      <div className="flex items-center gap-2 font-medium text-sm">
                        <o.i className="h-4 w-4" /> {o.l}
                      </div>
                      <div className="text-xs text-odoo-muted mt-1">{o.s}</div>
                    </button>
                  ))}
                </div>
              </div>

              {form.scheduleType === 'weekly' && (
                <div className="space-y-2">
                  {DAYS.map((day) => (
                    <div
                      key={day}
                      className={`p-4 rounded-xl border-2 transition-all ${form.weeklySchedule[day].enabled ? 'border-odoo-primary/30 bg-odoo-primary/5' : 'border-odoo-border'}`}
                    >
                      <div className="flex items-center justify-between">
                        <label className="flex items-center gap-3 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={form.weeklySchedule[day].enabled}
                            onChange={() => toggleDay(day)}
                            className="w-4 h-4 accent-odoo-primary"
                          />
                          <span className="font-medium text-sm capitalize">{day}</span>
                        </label>
                        {form.weeklySchedule[day].enabled && (
                          <div className="flex items-center gap-2">
                            <input
                              type="time"
                              value={form.weeklySchedule[day].slots[0]?.start || '09:00'}
                              onChange={(e) => updateSlot(day, 0, 'start', e.target.value)}
                              className="input-field py-1 px-2 text-sm w-28"
                            />
                            <span className="text-odoo-muted text-sm">to</span>
                            <input
                              type="time"
                              value={form.weeklySchedule[day].slots[0]?.end || '17:00'}
                              onChange={(e) => updateSlot(day, 0, 'end', e.target.value)}
                              className="input-field py-1 px-2 text-sm w-28"
                            />
                          </div>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}

              <div className="grid grid-cols-2 gap-4 pt-4">
                <div>
                  <label className="label">Buffer Before (mins)</label>
                  <input
                    type="number"
                    className="input-field"
                    value={form.bufferBefore}
                    onChange={(e) => set('bufferBefore', Number(e.target.value))}
                  />
                </div>
                <div>
                  <label className="label">Buffer After (mins)</label>
                  <input
                    type="number"
                    className="input-field"
                    value={form.bufferAfter}
                    onChange={(e) => set('bufferAfter', Number(e.target.value))}
                  />
                </div>
              </div>

              <div className="flex justify-between pt-4">
                <button
                  type="button"
                  onClick={() => setActiveTab('resources')}
                  className="btn-secondary"
                >
                  ← Back
                </button>
                <button type="button" onClick={() => setActiveTab('rules')} className="btn-primary">
                  Next: Rules →
                </button>
              </div>
            </div>
          )}

          {/* Rules */}
          {activeTab === 'rules' && (
            <div className="card p-6 space-y-5">
              <h3 className="font-semibold text-lg border-b border-odoo-border pb-2 mb-2">
                Booking Rules & Policies
              </h3>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="label">Capacity / Max Bookings per Slot</label>
                  <input
                    type="number"
                    className="input-field"
                    min={1}
                    value={form.capacity}
                    onChange={(e) => {
                      set('capacity', Number(e.target.value));
                      set('maxBookingsPerSlot', Number(e.target.value));
                    }}
                  />
                </div>
                <div>
                  <label className="label">Manage Capacity (allow users to pick amount)</label>
                  <div className="flex items-center h-12">
                    <input
                      type="checkbox"
                      className="w-5 h-5 accent-odoo-primary"
                      checked={form.manageCapacity}
                      onChange={(e) => set('manageCapacity', e.target.checked)}
                    />
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div
                  onClick={() => set('advancePaymentEnabled', !form.advancePaymentEnabled)}
                  className={`flex items-start gap-4 p-4 rounded-xl border-2 cursor-pointer transition-all ${
                    form.advancePaymentEnabled
                      ? 'border-odoo-primary bg-odoo-primary/10'
                      : 'border-odoo-border hover:border-odoo-primary/30'
                  }`}
                >
                  <div
                    className={`w-5 h-5 rounded border-2 flex-shrink-0 mt-0.5 flex items-center justify-center transition-all ${
                      form.advancePaymentEnabled
                        ? 'bg-odoo-primary border-odoo-primary'
                        : 'border-odoo-border'
                    }`}
                  >
                    {form.advancePaymentEnabled && (
                      <span className="text-white text-xs font-bold">✓</span>
                    )}
                  </div>
                  <div>
                    <p className="font-medium text-sm">Require Advance Payment</p>
                    <p className="text-xs text-odoo-muted mt-1">Collect payment via demo mode</p>
                  </div>
                </div>
                {form.advancePaymentEnabled && (
                  <div>
                    <label className="label">Price Amount</label>
                    <input
                      type="number"
                      className="input-field"
                      value={form.price}
                      onChange={(e) => set('price', Number(e.target.value))}
                    />
                  </div>
                )}
              </div>

              <div
                onClick={() => set('manualConfirmationEnabled', !form.manualConfirmationEnabled)}
                className={`flex items-start gap-4 p-4 rounded-xl border-2 cursor-pointer transition-all ${
                  form.manualConfirmationEnabled
                    ? 'border-odoo-primary bg-odoo-primary/10'
                    : 'border-odoo-border hover:border-odoo-primary/30'
                }`}
              >
                <div
                  className={`w-5 h-5 rounded border-2 flex-shrink-0 mt-0.5 flex items-center justify-center transition-all ${
                    form.manualConfirmationEnabled
                      ? 'bg-odoo-primary border-odoo-primary'
                      : 'border-odoo-border'
                  }`}
                >
                  {form.manualConfirmationEnabled && (
                    <span className="text-white text-xs font-bold">✓</span>
                  )}
                </div>
                <div>
                  <p className="font-medium text-sm">Manual Confirmation</p>
                  <p className="text-xs text-odoo-muted mt-1">
                    You must approve each booking before it is confirmed
                  </p>
                </div>
              </div>

              <div className="mt-6">
                <div
                  onClick={() => set('manualAssignment', !form.manualAssignment)}
                  className={`flex items-start gap-4 p-4 rounded-xl border-2 cursor-pointer transition-all ${
                    form.manualAssignment
                      ? 'border-odoo-primary bg-odoo-primary/10'
                      : 'border-odoo-border hover:border-odoo-primary/30'
                  }`}
                >
                  <div
                    className={`w-5 h-5 rounded border-2 flex-shrink-0 mt-0.5 flex items-center justify-center transition-all ${
                      form.manualAssignment
                        ? 'bg-odoo-primary border-odoo-primary'
                        : 'border-odoo-border'
                    }`}
                  >
                    {form.manualAssignment && (
                      <span className="text-white text-xs font-bold">✓</span>
                    )}
                  </div>
                  <div>
                    <p className="font-medium text-sm">Manual Assignment / Work Submission</p>
                    <p className="text-xs text-odoo-muted mt-1">
                      Bookings stay as drafts until explicitly submitted by the user.
                    </p>
                  </div>
                </div>
              </div>

              <h4 className="font-semibold text-md mt-6 border-b border-odoo-border pb-1">
                Cancellation & Rescheduling
              </h4>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-3">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      className="w-4 h-4 accent-odoo-primary"
                      checked={form.allowCancellation}
                      onChange={(e) => set('allowCancellation', e.target.checked)}
                    />
                    <span className="text-sm font-medium">Allow Cancellation</span>
                  </label>
                  {form.allowCancellation && (
                    <div>
                      <label className="text-xs text-odoo-muted">Deadline (Hours before)</label>
                      <input
                        type="number"
                        className="input-field py-1"
                        value={form.cancellationTimeLimit}
                        onChange={(e) => set('cancellationTimeLimit', Number(e.target.value))}
                      />
                    </div>
                  )}
                </div>
                <div className="space-y-3">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      className="w-4 h-4 accent-odoo-primary"
                      checked={form.allowReschedule}
                      onChange={(e) => set('allowReschedule', e.target.checked)}
                    />
                    <span className="text-sm font-medium">Allow Rescheduling</span>
                  </label>
                  {form.allowReschedule && (
                    <div>
                      <label className="text-xs text-odoo-muted">Deadline (Hours before)</label>
                      <input
                        type="number"
                        className="input-field py-1"
                        value={form.rescheduleTimeLimit}
                        onChange={(e) => set('rescheduleTimeLimit', Number(e.target.value))}
                      />
                    </div>
                  )}
                </div>
              </div>

              <div className="flex justify-between pt-4">
                <button
                  type="button"
                  onClick={() => setActiveTab('schedule')}
                  className="btn-secondary flex items-center gap-2"
                >
                  <ChevronLeft className="h-4 w-4" /> Back
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('questions')}
                  className="btn-primary flex items-center gap-2"
                >
                  Next: Questions <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          )}

          {/* Questions */}
          {activeTab === 'questions' && (
            <div className="card p-6 space-y-5">
              <div className="flex items-center justify-between border-b border-odoo-border pb-2 mb-2">
                <div>
                  <h3 className="font-semibold text-lg">Custom Questions</h3>
                  <p className="text-sm text-odoo-muted">Ask customers for info when booking</p>
                </div>
                <button
                  type="button"
                  onClick={addQuestion}
                  className="btn-secondary text-sm px-3 py-1.5 flex items-center gap-1.5"
                >
                  <Plus className="h-4 w-4" /> Add Question
                </button>
              </div>

              {form.questions.length === 0 ? (
                <div className="text-center py-10 border-2 border-dashed border-odoo-border rounded-xl">
                  <div className="flex justify-center mb-2 text-odoo-muted">
                    <HelpCircle className="h-10 w-10" />
                  </div>
                  <p className="text-sm text-odoo-muted">
                    No custom questions yet. Add one to gather info from customers.
                  </p>
                </div>
              ) : (
                <div className="space-y-4">
                  {form.questions.map((q, i) => (
                    <div
                      key={i}
                      className="p-4 rounded-xl bg-odoo-section border border-odoo-border space-y-3 relative"
                    >
                      <button
                        type="button"
                        onClick={() => removeQuestion(i)}
                        className="absolute top-2 right-2 text-red-500 hover:text-red-700 w-7 h-7 flex items-center justify-center rounded-full bg-red-100 transition-colors"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                      <div className="pr-8">
                        <label className="label">Question text</label>
                        <input
                          type="text"
                          className="input-field"
                          placeholder="Enter your question"
                          value={q.question}
                          onChange={(e) => updateQuestion(i, 'question', e.target.value)}
                        />
                      </div>
                      <div className="flex flex-wrap gap-4 items-end">
                        <div>
                          <label className="label">Type</label>
                          <select
                            className="input-field text-sm"
                            value={q.type}
                            onChange={(e) => updateQuestion(i, 'type', e.target.value)}
                          >
                            <option value="short text">Short Text</option>
                            <option value="long text">Long Text</option>
                            <option value="number">Number</option>
                            <option value="select">Dropdown</option>
                            <option value="radio">Radio Options</option>
                            <option value="checkbox">Checkbox (Multiple)</option>
                            <option value="date">Date</option>
                          </select>
                        </div>
                        {['select', 'radio', 'checkbox'].includes(q.type) && (
                          <div className="flex-1">
                            <label className="label">Options (comma separated)</label>
                            <input
                              type="text"
                              className="input-field text-sm"
                              placeholder="Option 1, Option 2"
                              value={q.options?.join(', ') || ''}
                              onChange={(e) =>
                                updateQuestion(
                                  i,
                                  'options',
                                  e.target.value.split(',').map((s) => s.trim())
                                )
                              }
                            />
                          </div>
                        )}
                        <label className="flex items-center gap-2 mb-3 text-sm font-medium cursor-pointer">
                          <input
                            type="checkbox"
                            checked={q.required}
                            onChange={(e) => updateQuestion(i, 'required', e.target.checked)}
                            className="w-4 h-4 accent-odoo-primary"
                          />
                          Required
                        </label>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              <div className="flex justify-between pt-6">
                <button
                  type="button"
                  onClick={() => setActiveTab('rules')}
                  className="btn-secondary"
                >
                  ← Back
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('publish')}
                  className="btn-primary px-8"
                >
                  Next: Publish →
                </button>
              </div>
            </div>
          )}

          {/* Preview and Publish */}
          {activeTab === 'publish' && (
            <div className="card p-6 space-y-5">
              <div className="text-center py-6">
                <div className="flex justify-center mb-6 text-odoo-primary">
                  <Rocket className="h-16 w-16" />
                </div>
                <h3 className="font-bold text-2xl text-odoo-text mb-2">Ready to Publish?</h3>
                <p className="text-odoo-muted max-w-md mx-auto mb-6">
                  Your appointment is configured and ready. You can preview how it looks to
                  customers, save it as a draft, or publish it instantly.
                </p>

                <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
                  <button
                    type="button"
                    onClick={() => alert('Preview mode (Demo): Opening new tab...')}
                    className="btn-secondary px-6 flex items-center gap-2"
                  >
                    <Eye className="h-4 w-4" /> Preview
                  </button>
                  <button
                    type="button"
                    onClick={(e) => handleSubmit(e, false)}
                    disabled={loading}
                    className="btn-secondary px-6 border-odoo-border border bg-transparent flex items-center gap-2"
                  >
                    {loading ? (
                      'Saving...'
                    ) : (
                      <>
                        <Save className="h-4 w-4" /> Save as Draft
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={(e) => handleSubmit(e, true)}
                    disabled={loading}
                    className="btn-primary px-8 shadow-lg shadow-odoo-primary/30 flex items-center gap-2"
                  >
                    {loading ? (
                      'Publishing...'
                    ) : (
                      <>
                        <CheckCircle className="h-4 w-4" /> Save & Publish
                      </>
                    )}
                  </button>
                </div>
              </div>
              <div className="flex justify-start pt-6 border-t border-odoo-border mt-8">
                <button
                  type="button"
                  onClick={() => setActiveTab('questions')}
                  className="btn-secondary text-sm flex items-center gap-2"
                >
                  <ChevronLeft className="h-4 w-4" /> Back to Questions
                </button>
              </div>
            </div>
          )}
        </form>
      </div>
    </DashboardLayout>
  );
};

export default CreateService;
