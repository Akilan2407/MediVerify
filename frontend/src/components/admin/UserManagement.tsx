import React, { useState } from 'react';
import { Search, Users, Filter } from 'lucide-react';
import { User } from '../../types';
import { toast } from 'react-toastify';

interface UserManagementProps {
  users: User[];
  onUpdateRole: (userId: string, newRole: string) => void;
  onToggleVerification: (userId: string, currentStatus: boolean) => void;
}

const ROLE_COLORS: Record<string, { bg: string; color: string; border: string }> = {
  patient:  { bg: 'rgba(59,130,246,0.1)',   color: '#60a5fa', border: 'rgba(59,130,246,0.25)' },
  hospital: { bg: 'rgba(20,184,166,0.1)',   color: '#2dd4bf', border: 'rgba(20,184,166,0.25)' },
  insurer:  { bg: 'rgba(245,158,11,0.1)',   color: '#fbbf24', border: 'rgba(245,158,11,0.25)' },
  admin:    { bg: 'rgba(139,92,246,0.1)',   color: '#a78bfa', border: 'rgba(139,92,246,0.25)' },
};

export const UserManagement: React.FC<UserManagementProps> = ({ users, onUpdateRole, onToggleVerification }) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [roleFilter, setRoleFilter] = useState('all');

  const filteredUsers = users.filter(u => {
    const matchesSearch =
      u.full_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      u.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
      u.user_id.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesRole = roleFilter === 'all' || u.user_type === roleFilter;
    return matchesSearch && matchesRole;
  });

  const handleSuspend = (userId: string, isVerified: boolean) => {
    onToggleVerification(userId, !isVerified);
    toast.info(`Account status modified for ${userId}`);
  };

  return (
    <div className="card space-y-4">
      {/* Header */}
      <div className="flex justify-between items-center pb-3" style={{ borderBottom: '2px solid var(--border)' }}>
        <div>
          <h4 className="text-sm font-bold" style={{ color: 'var(--text-primary)' }}>User Management</h4>
          <p className="text-xs mt-0.5" style={{ color: 'var(--text-secondary)' }}>Manage roles and account access for all platform users</p>
        </div>
        <span className="badge badge-info">
          <Users style={{ width: '0.65rem', height: '0.65rem' }} />
          {filteredUsers.length} Users
        </span>
      </div>

      {/* Filters */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        <div className="form-input-icon md:col-span-2">
          <input
            type="text"
            placeholder="Search by name, email or user ID..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="form-input"
          />
          <Search className="fi-icon" style={{ width: '0.9rem', height: '0.9rem' }} />
        </div>
        <div className="form-group">
          <div className="form-input-icon">
            <select
              value={roleFilter}
              onChange={(e) => setRoleFilter(e.target.value)}
              className="form-input"
            >
              <option value="all">All Roles</option>
              <option value="patient">Patients</option>
              <option value="hospital">Hospitals</option>
              <option value="insurer">Insurers</option>
              <option value="admin">Admins</option>
            </select>
            <Filter className="fi-icon" style={{ width: '0.9rem', height: '0.9rem' }} />
          </div>
        </div>
      </div>

      {/* Table */}
      <div className="pro-table-wrap" style={{ overflowX: 'auto' }}>
        <table className="pro-table" style={{ minWidth: '680px' }}>
          <thead>
            <tr>
              <th>User ID</th>
              <th>Full Name</th>
              <th>Email</th>
              <th className="col-center">Role</th>
              <th className="col-center">Status</th>
              <th className="col-center">Actions</th>
            </tr>
          </thead>
          <tbody>
            {filteredUsers.length > 0 ? filteredUsers.map((user) => {
              const roleStyle = ROLE_COLORS[user.user_type] || ROLE_COLORS.patient;
              const isActive = user.is_verified ?? true;
              return (
                <tr key={user.user_id}>
                  <td className="col-mono" style={{ fontSize: '0.72rem' }}>
                    {user.user_id.slice(0, 12)}…
                  </td>
                  <td className="col-bold">{user.full_name}</td>
                  <td className="col-mono" style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>
                    {user.email}
                  </td>
                  <td className="col-center">
                    <select
                      value={user.user_type}
                      onChange={(e) => onUpdateRole(user.user_id, e.target.value)}
                      className="tbl-input"
                      style={{
                        width: 'auto',
                        padding: '0.25rem 1.8rem 0.25rem 0.5rem',
                        background: roleStyle.bg,
                        color: roleStyle.color,
                        borderColor: roleStyle.border,
                        fontWeight: '600',
                        fontSize: '0.72rem',
                        appearance: 'none',
                        backgroundImage: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='10' height='10' viewBox='0 0 24 24' fill='none' stroke='currentColor' stroke-width='2.5' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpolyline points='6 9 12 15 18 9'/%3E%3C/svg%3E")`,
                        backgroundRepeat: 'no-repeat',
                        backgroundPosition: 'right 0.4rem center',
                        cursor: 'pointer',
                      }}
                    >
                      <option value="patient">Patient</option>
                      <option value="hospital">Hospital</option>
                      <option value="insurer">Insurer</option>
                      <option value="admin">Admin</option>
                    </select>
                  </td>
                  <td className="col-center">
                    <span className={`badge ${isActive ? 'badge-success' : 'badge-danger'}`}>
                      <span style={{
                        width: '6px', height: '6px', borderRadius: '50%',
                        background: 'currentColor', display: 'inline-block', flexShrink: 0
                      }} />
                      {isActive ? 'Active' : 'Suspended'}
                    </span>
                  </td>
                  <td className="col-center">
                    <button
                      onClick={() => handleSuspend(user.user_id, isActive)}
                      className="btn btn-sm"
                      style={{
                        background: isActive ? 'rgba(239,68,68,0.08)' : 'rgba(16,185,129,0.08)',
                        color: isActive ? '#f87171' : '#34d399',
                        border: `1px solid ${isActive ? 'rgba(239,68,68,0.25)' : 'rgba(16,185,129,0.25)'}`,
                        cursor: 'pointer',
                        padding: '0.28rem 0.65rem',
                      }}
                    >
                      {isActive ? 'Suspend' : 'Activate'}
                    </button>
                  </td>
                </tr>
              );
            }) : (
              <tr>
                <td colSpan={6} style={{ textAlign: 'center', padding: '2rem', color: 'var(--text-muted)' }}>
                  No users match the current filters.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};
export default UserManagement;
