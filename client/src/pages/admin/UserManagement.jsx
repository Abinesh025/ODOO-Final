import { useState, useEffect } from 'react';
import DashboardLayout from '../../components/DashboardLayout';
import api from '../../api/axiosInstance';
import { formatDate } from '../../utils/dateFormatter';

const UserManagement = () => {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('');
  const [actionLoading, setActionLoading] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  const fetchUsers = () => {
    const params = new URLSearchParams({ page, limit: 15 });
    if (search) params.set('search', search);
    if (roleFilter) params.set('role', roleFilter);
    api
      .get(`/admin/users?${params}`)
      .then((res) => {
        setUsers(res.data.users);
        setTotalPages(res.data.pages);
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    fetchUsers();
  }, [search, roleFilter, page]);

  const handleToggleStatus = async (id) => {
    setActionLoading(id + 'status');
    try {
      const res = await api.patch(`/admin/users/${id}/status`);
      setUsers((prev) =>
        prev.map((u) => (u._id === id ? { ...u, isActive: res.data.isActive } : u))
      );
    } catch (err) {
      alert(err.response?.data?.message || 'Failed');
    } finally {
      setActionLoading('');
    }
  };

  const handleChangeRole = async (id, role) => {
    setActionLoading(id + 'role');
    try {
      const res = await api.patch(`/admin/users/${id}/role`, { role });
      setUsers((prev) => prev.map((u) => (u._id === id ? { ...u, role: res.data.user.role } : u)));
    } catch (err) {
      alert(err.response?.data?.message || 'Failed');
    } finally {
      setActionLoading('');
    }
  };

  const roleColors = {
    customer: 'bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-400',
    organiser: 'bg-purple-100 dark:bg-purple-900/30 text-purple-700 dark:text-purple-400',
    admin: 'bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-400',
  };

  return (
    <DashboardLayout title="User Management">
      <div className="space-y-5">
        {/* Filters */}
        <div className="card p-4 flex flex-col sm:flex-row gap-3">
          <input
            type="text"
            className="input-field"
            placeholder="🔍 Search by name or email..."
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
          />
          <select
            className="input-field sm:w-40"
            value={roleFilter}
            onChange={(e) => {
              setRoleFilter(e.target.value);
              setPage(1);
            }}
          >
            <option value="">All Roles</option>
            <option value="customer">Customer</option>
            <option value="organiser">Organiser</option>
            <option value="admin">Admin</option>
          </select>
        </div>

        {/* Table */}
        <div className="card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-odoo-border bg-odoo-section">
                  <th className="text-left p-4 text-xs font-semibold text-odoo-muted uppercase tracking-wider">
                    User
                  </th>
                  <th className="text-left p-4 text-xs font-semibold text-odoo-muted uppercase tracking-wider">
                    Role
                  </th>
                  <th className="text-left p-4 text-xs font-semibold text-odoo-muted uppercase tracking-wider">
                    Status
                  </th>
                  <th className="text-left p-4 text-xs font-semibold text-odoo-muted uppercase tracking-wider">
                    Joined
                  </th>
                  <th className="text-left p-4 text-xs font-semibold text-odoo-muted uppercase tracking-wider">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-[#1e293b]">
                {loading ? (
                  Array(5)
                    .fill(0)
                    .map((_, i) => (
                      <tr key={i}>
                        <td colSpan={5} className="p-4">
                          <div className="h-10 bg-odoo-section rounded animate-pulse" />
                        </td>
                      </tr>
                    ))
                ) : users.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="text-center py-16 text-odoo-muted">
                      No users found
                    </td>
                  </tr>
                ) : (
                  users.map((u) => (
                    <tr
                      key={u._id}
                      className="hover:bg-gray-50 dark:hover:bg-[#1e293b]/50 transition-colors"
                    >
                      <td className="p-4">
                        <div className="flex items-center gap-3">
                          <div className="w-9 h-9 rounded-full bg-odoo-primary flex items-center justify-center text-white font-semibold text-sm flex-shrink-0">
                            {u.name?.[0]?.toUpperCase()}
                          </div>
                          <div>
                            <p className="font-medium text-odoo-text text-sm">{u.name}</p>
                            <p className="text-xs text-odoo-muted">{u.email}</p>
                          </div>
                        </div>
                      </td>
                      <td className="p-4">
                        {u.role === 'admin' ? (
                          <span className={`badge ${roleColors[u.role]} capitalize`}>{u.role}</span>
                        ) : (
                          <select
                            value={u.role}
                            disabled={actionLoading === u._id + 'role'}
                            onChange={(e) => handleChangeRole(u._id, e.target.value)}
                            className={`text-xs font-medium px-2 py-1 rounded-full border-0 cursor-pointer capitalize ${roleColors[u.role]} bg-transparent`}
                          >
                            <option value="customer">Customer</option>
                            <option value="organiser">Organiser</option>
                          </select>
                        )}
                      </td>
                      <td className="p-4">
                        <span
                          className={`badge ${u.isActive ? 'badge-confirmed' : 'badge-cancelled'}`}
                        >
                          {u.isActive ? 'Active' : 'Inactive'}
                        </span>
                      </td>
                      <td className="p-4 text-sm text-odoo-muted">
                        {formatDate(u.createdAt)}
                      </td>
                      <td className="p-4">
                        {u.role !== 'admin' && (
                          <button
                            onClick={() => handleToggleStatus(u._id)}
                            disabled={actionLoading === u._id + 'status'}
                            className={`text-sm px-3 py-1.5 rounded-lg font-medium transition-colors ${
                              u.isActive
                                ? 'bg-red-50 dark:bg-red-900/20 text-red-600 dark:text-red-400 hover:bg-red-100 dark:hover:bg-red-900/30'
                                : 'bg-green-50 dark:bg-green-900/20 text-green-600 dark:text-green-400 hover:bg-green-100 dark:hover:bg-green-900/30'
                            }`}
                          >
                            {actionLoading === u._id + 'status'
                              ? '...'
                              : u.isActive
                                ? 'Deactivate'
                                : 'Activate'}
                          </button>
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="p-4 border-t border-gray-100 flex items-center justify-between">
              <p className="text-sm text-odoo-muted">
                Page {page} of {totalPages}
              </p>
              <div className="flex gap-2">
                <button
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  disabled={page === 1}
                  className="btn-secondary text-sm py-1.5 px-3"
                >
                  ←
                </button>
                <button
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  disabled={page === totalPages}
                  className="btn-secondary text-sm py-1.5 px-3"
                >
                  →
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </DashboardLayout>
  );
};

export default UserManagement;
