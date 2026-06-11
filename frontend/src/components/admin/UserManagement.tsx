import React, { useState } from 'react';
import { Search, ShieldAlert, UserCheck } from 'lucide-react';
import { User } from '../../types';
import { toast } from 'react-toastify';

interface UserManagementProps {
  users: User[];
  onUpdateRole: (userId: string, newRole: string) => void;
  onToggleVerification: (userId: string, currentStatus: boolean) => void;
}

export const UserManagement: React.FC<UserManagementProps> = ({
  users,
  onUpdateRole,
  onToggleVerification,
}) => {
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
    <div className="bg-gray-900/40 border border-white/5 rounded-2xl p-5 backdrop-blur-md space-y-4">
      {/* Search and Filters */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {/* Search */}
        <div className="relative md:col-span-2">
          <input
            type="text"
            placeholder="Search name, email, user ID..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full bg-black/40 border border-white/10 rounded-lg pl-9 pr-3 py-2 text-xs text-gray-200 placeholder-gray-500 focus:outline-none focus:border-blue-500"
          />
          <Search className="w-4 h-4 text-gray-500 absolute left-3 top-2.5" />
        </div>

        {/* Role Filter */}
        <select
          value={roleFilter}
          onChange={(e) => setRoleFilter(e.target.value)}
          className="bg-black/40 border border-white/10 rounded-lg px-3 py-2 text-xs text-gray-300 focus:outline-none focus:border-blue-500"
        >
          <option value="all">All Roles</option>
          <option value="patient">Patients</option>
          <option value="hospital">Hospitals</option>
          <option value="insurer">Insurers</option>
          <option value="admin">Admins</option>
        </select>
      </div>

      {/* Users Table */}
      <div className="border border-white/5 rounded-xl overflow-hidden bg-black/10">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="bg-white/5 text-gray-400 font-semibold uppercase tracking-wider text-[10px] border-b border-white/5">
                <th className="p-3">User ID</th>
                <th className="p-3">Full name</th>
                <th className="p-3">Email Address</th>
                <th className="p-3">System Role</th>
                <th className="p-3 text-center">Status</th>
                <th className="p-3 text-center">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5 font-mono">
              {filteredUsers.map((user) => (
                <tr key={user.user_id} className="hover:bg-white/[0.01] transition-colors">
                  <td className="p-3 font-sans font-semibold text-gray-400">{user.user_id}</td>
                  <td className="p-3 font-sans text-gray-200">{user.full_name}</td>
                  <td className="p-3 text-gray-300">{user.email}</td>
                  <td className="p-3 font-sans">
                    <select
                      value={user.user_type}
                      onChange={(e) => onUpdateRole(user.user_id, e.target.value)}
                      className="bg-black border border-white/10 text-gray-300 px-2 py-1 rounded text-xs focus:outline-none focus:border-blue-500"
                    >
                      <option value="patient">Patient</option>
                      <option value="hospital">Hospital</option>
                      <option value="insurer">Insurer</option>
                      <option value="admin">Admin</option>
                    </select>
                  </td>
                  <td className="p-3 text-center">
                    <span className={`inline-flex px-2 py-0.5 rounded text-[10px] font-semibold ${
                      user.is_verified ?? true 
                        ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/15' 
                        : 'bg-red-500/10 text-red-400 border border-red-500/15'
                    }`}>
                      {user.is_verified ?? true ? 'Active' : 'Suspended'}
                    </span>
                  </td>
                  <td className="p-3 text-center">
                    <button
                      onClick={() => handleSuspend(user.user_id, user.is_verified ?? true)}
                      className={`px-3 py-1 rounded text-[10px] font-semibold border transition ${
                        user.is_verified ?? true
                          ? 'bg-red-500/10 hover:bg-red-500/20 text-red-400 border-red-500/25'
                          : 'bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-400 border-emerald-500/25'
                      }`}
                    >
                      {user.is_verified ?? true ? 'Suspend' : 'Activate'}
                    </button>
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
