import React, { useState } from 'react';
import { Search, ArrowUpDown, ChevronLeft, ChevronRight, Eye, ShieldAlert } from 'lucide-react';
import { Claim } from '../../types';
import { StatusBadge } from '../shared/StatusBadge';
import { FraudScoreIndicator } from '../shared/FraudScoreIndicator';

interface ClaimsQueueProps {
  claims: Claim[];
  onReview: (claim: Claim) => void;
}

export const ClaimsQueue: React.FC<ClaimsQueueProps> = ({ claims, onReview }) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [riskFilter, setRiskFilter] = useState('all');
  const [sortField, setSortField] = useState<'fraud_score' | 'total_amount' | 'created_at'>('fraud_score');
  const [sortAsc, setSortAsc] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 8;

  // Filter & Search Logic
  const filteredClaims = claims.filter(c => {
    const matchesSearch = 
      c.claim_number.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (c.patient_name || c.patient_id).toLowerCase().includes(searchTerm.toLowerCase()) ||
      (c.hospital_name || c.hospital_id).toLowerCase().includes(searchTerm.toLowerCase());
      
    const matchesStatus = statusFilter === 'all' || c.claim_status === statusFilter;
    const matchesRisk = riskFilter === 'all' || c.fraud_risk_level === riskFilter;

    return matchesSearch && matchesStatus && matchesRisk;
  });

  // Sorting Logic
  const sortedClaims = [...filteredClaims].sort((a, b) => {
    let aVal: any = a[sortField];
    let bVal: any = b[sortField];
    
    if (sortField === 'created_at') {
      aVal = new Date(a.created_at).getTime();
      bVal = new Date(b.created_at).getTime();
    }

    if (aVal < bVal) return sortAsc ? -1 : 1;
    if (aVal > bVal) return sortAsc ? 1 : -1;
    return 0;
  });

  // Pagination Logic
  const totalPages = Math.ceil(sortedClaims.length / itemsPerPage);
  const paginatedClaims = sortedClaims.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage
  );

  const handleSort = (field: 'fraud_score' | 'total_amount' | 'created_at') => {
    if (sortField === field) {
      setSortAsc(!sortAsc);
    } else {
      setSortField(field);
      setSortAsc(false);
    }
    setCurrentPage(1);
  };

  return (
    <div className="bg-gray-900/40 border border-white/5 rounded-2xl p-5 backdrop-blur-md space-y-4">
      {/* Search and Filters */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        {/* Search */}
        <div className="relative md:col-span-2">
          <input
            type="text"
            placeholder="Search claim number, patient, provider..."
            value={searchTerm}
            onChange={(e) => { setSearchTerm(e.target.value); setCurrentPage(1); }}
            className="w-full bg-black/40 border border-white/10 rounded-lg pl-9 pr-3 py-2 text-xs text-gray-200 placeholder-gray-500 focus:outline-none focus:border-blue-500"
          />
          <Search className="w-4 h-4 text-gray-500 absolute left-3 top-2.5" />
        </div>

        {/* Status Filter */}
        <select
          value={statusFilter}
          onChange={(e) => { setStatusFilter(e.target.value); setCurrentPage(1); }}
          className="bg-black/40 border border-white/10 rounded-lg px-3 py-2 text-xs text-gray-300 focus:outline-none focus:border-blue-500"
        >
          <option value="all">All Statuses</option>
          <option value="pending">Pending</option>
          <option value="approved">Approved</option>
          <option value="rejected">Rejected</option>
          <option value="fraud_detected">Fraud Flagged</option>
        </select>

        {/* Risk Filter */}
        <select
          value={riskFilter}
          onChange={(e) => { setRiskFilter(e.target.value); setCurrentPage(1); }}
          className="bg-black/40 border border-white/10 rounded-lg px-3 py-2 text-xs text-gray-300 focus:outline-none focus:border-blue-500"
        >
          <option value="all">All Risks</option>
          <option value="low">Low Risk</option>
          <option value="medium">Medium Risk</option>
          <option value="high">High Risk</option>
          <option value="critical">Critical Risk</option>
        </select>
      </div>

      {/* Claims Grid Table */}
      <div className="border border-white/5 rounded-xl overflow-hidden bg-black/10">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="bg-white/5 text-gray-400 font-semibold uppercase tracking-wider text-[10px] border-b border-white/5">
                <th className="p-3">Claim Ref</th>
                <th className="p-3">Patient</th>
                <th className="p-3">Provider</th>
                <th 
                  className="p-3 cursor-pointer select-none hover:text-white"
                  onClick={() => handleSort('total_amount')}
                >
                  <div className="flex items-center gap-1.5">
                    Billed Amount <ArrowUpDown className="w-3 h-3" />
                  </div>
                </th>
                <th 
                  className="p-3 cursor-pointer select-none hover:text-white"
                  onClick={() => handleSort('fraud_score')}
                >
                  <div className="flex items-center gap-1.5">
                    Fraud Index <ArrowUpDown className="w-3 h-3" />
                  </div>
                </th>
                <th 
                  className="p-3 cursor-pointer select-none hover:text-white"
                  onClick={() => handleSort('created_at')}
                >
                  <div className="flex items-center gap-1.5">
                    Submitted Date <ArrowUpDown className="w-3 h-3" />
                  </div>
                </th>
                <th className="p-3">Status</th>
                <th className="p-3 text-center">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5 font-mono">
              {paginatedClaims.length > 0 ? (
                paginatedClaims.map((claim) => {
                  const isHighRisk = claim.fraud_score > 0.7;
                  return (
                    <tr 
                      key={claim.claim_id} 
                      className={`hover:bg-white/[0.01] transition-colors ${
                        isHighRisk && claim.claim_status === 'pending'
                          ? 'bg-red-500/[0.03]' 
                          : ''
                      }`}
                    >
                      <td className="p-3 font-sans font-bold text-gray-200">
                        {claim.claim_number}
                        {isHighRisk && claim.claim_status === 'pending' && (
                          <span className="ml-1.5 inline-flex align-middle text-red-500" title="High risk flagged">
                            <ShieldAlert className="w-3.5 h-3.5" />
                          </span>
                        )}
                      </td>
                      <td className="p-3 font-sans text-gray-300 truncate max-w-[120px]" title={claim.patient_name || claim.patient_id}>
                        {claim.patient_name || claim.patient_id}
                      </td>
                      <td className="p-3 font-sans text-gray-300 truncate max-w-[120px]" title={claim.hospital_name || claim.hospital_id}>
                        {claim.hospital_name || claim.hospital_id}
                      </td>
                      <td className="p-3 text-gray-200">${claim.total_amount.toFixed(2)}</td>
                      <td className="p-3 w-40">
                        <div className="font-sans">
                          <FraudScoreIndicator score={claim.fraud_score} />
                        </div>
                      </td>
                      <td className="p-3 text-gray-400">
                        {new Date(claim.created_at).toLocaleDateString()}
                      </td>
                      <td className="p-3">
                        <StatusBadge status={claim.claim_status} />
                      </td>
                      <td className="p-3 text-center">
                        <button
                          onClick={() => onReview(claim)}
                          className="px-2.5 py-1.5 bg-blue-500/10 hover:bg-blue-500/20 text-blue-400 border border-blue-500/25 rounded-lg text-[10px] font-semibold flex items-center gap-1 transition"
                        >
                          <Eye className="w-3 h-3" /> Review
                        </button>
                      </td>
                    </tr>
                  );
                })
              ) : (
                <tr>
                  <td colSpan={8} className="p-5 text-center text-gray-500 font-sans">
                    No claims detected matching current filter constraints.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Pagination Controls */}
      {totalPages > 1 && (
        <div className="flex justify-between items-center text-xs text-gray-400">
          <span>
            Page {currentPage} of {totalPages} (Showing {(currentPage - 1) * itemsPerPage + 1}-{Math.min(currentPage * itemsPerPage, filteredClaims.length)} of {filteredClaims.length} records)
          </span>
          <div className="flex gap-1">
            <button
              onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
              disabled={currentPage === 1}
              className="p-1.5 rounded bg-white/5 border border-white/5 hover:bg-white/10 disabled:opacity-30 disabled:hover:bg-white/5 transition"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              onClick={() => setCurrentPage(prev => Math.min(prev + 1, totalPages))}
              disabled={currentPage === totalPages}
              className="p-1.5 rounded bg-white/5 border border-white/5 hover:bg-white/10 disabled:opacity-30 disabled:hover:bg-white/5 transition"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
export default ClaimsQueue;
