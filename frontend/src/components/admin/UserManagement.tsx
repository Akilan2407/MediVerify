import React, { useState } from 'react';
import { Search } from 'lucide-react';
import { User } from '../../types';
import { toast } from 'react-toastify';

interface UserManagementProps {
  users: User[];
  onUpdateRole: (userId: string, newRole: string) => void;
  onToggleVerification: (userId: string, currentStatus: boolean) => void;
}

export const UserManagement: React.FC<UserManagementProps> = ({ users, onUpdateRole, onToggleVerification }) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [roleFilter, setRoleFilter] = useState('all');

  const filteredUsers = users.filter(u => {
    const matchesSearch = u.full_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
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
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="relative md:col-span-2">
          <input type="text" placeholder="Search name, email, user ID..." value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="input text-xs" style={{ paddingLeft: '2.25rem' }} />
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2" style={{ color: 'var(--text-secondary)' }} />
        </div>
        <select value={roleFilter} onChange={(e) => setRoleFilter(e.target.value)} className="input text-xs">
          <option value="all">All Roles</option><option value="patient">Patients</option>
          <option value="hospital">Hospitals</option><option value="insurer">Insurers</option>
          <option value="admin">Admins</option>
        </select>
      </div>

      <div className="rounded-xl overflow-hidden" style={{ border: '1px solid var(--border)' }}>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse" style={{ minWidth: '640px', fontSize: '0.82rem' }}>
            <thead>
              <tr style={{ background: 'var(--bg-elevated)', color: 'var(--text-secondary)', borderBottom: '1px solid var(--border)' }}>
                <th className="p-3 text-[10px] font-semibold uppercase">User ID</th>
                <th className="p-3 text-[10px] font-semibold uppercase">Name</th>
                <th className="p-3 text-[10px] font-semibold uppercase">Email</th>
                <th className="p-3 text-[10px] font-semibold uppercase">Role</th>
                <th className="p-3 text-[10px] font-semibold uppercase text-center">Status</th>
                <th className="p-3 text-[10px] font-semibold uppercase text-center">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredUsers.map((user) => (
                <tr key={user.user_id} style={{ borderBottom: '1px solid var(--border)' }}>
                  <td className="p-3 font-mono" style={{ color: 'var(--text-secondary)' }}>{user.user_id}</td>
                  <td className="p-3 font-semibold" style={{ color: 'var(--text-primary)' }}>{user.full_name}</td>
                  <td className="p-3 font-mono" style={{ color: 'var(--text-secondary)' }}>{user.email}</td>
                  <td className="p-3">
                    <select value={user.user_type} onChange={(e) => onUpdateRole(user.user_id, e.target.value)}
                      className="input text-xs" style={{ padding: '0.25rem 0.5rem', width: 'auto' }}>
                      <option value="patient">Patient</option><option value="hospital">Hospital</option>
                      <option value="insurer">Insurer</option><option value="admin">Admin</option>
                    </select>
                  </td>
                  <td className="p-3 text-center">
                    <span className={`inline-flex px-2 py-0.5 rounded text-[10px] font-semibold ${
                      user.is_verified ?? true ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/15' : 'bg-red-500/10 text-red-400 border border-red-500/15'
                    }`}>{user.is_verified ?? true ? 'Active' : 'Suspended'}</span>
                  </td>
                  <td className="p-3 text-center">
                    <button onClick={() => handleSuspend(user.user_id, user.is_verified ?? true)}
                      className={`px-3 py-1 rounded text-[10px] font-semibold border transition cursor-pointer ${
                        user.is_verified ?? true ? 'bg-red-500/10 hover:bg-red-500/20 text-red-400 border-red-500/25' : 'bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-400 border-emerald-500/25'
                      }`}>{user.is_verified ?? true ? 'Suspend' : 'Activate'}</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
export default UserManagement;
