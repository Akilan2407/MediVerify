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

  const filteredClaims = claims.filter(c => {
    const matchesSearch = c.claim_number.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (c.patient_name || c.patient_id).toLowerCase().includes(searchTerm.toLowerCase()) ||
      (c.hospital_name || c.hospital_id).toLowerCase().includes(searchTerm.toLowerCase());
    const matchesStatus = statusFilter === 'all' || c.claim_status === statusFilter;
    const matchesRisk = riskFilter === 'all' || c.fraud_risk_level === riskFilter;
    return matchesSearch && matchesStatus && matchesRisk;
  });

  const sortedClaims = [...filteredClaims].sort((a, b) => {
    let aVal: any = a[sortField]; let bVal: any = b[sortField];
    if (sortField === 'created_at') { aVal = new Date(a.created_at).getTime(); bVal = new Date(b.created_at).getTime(); }
    if (aVal < bVal) return sortAsc ? -1 : 1;
    if (aVal > bVal) return sortAsc ? 1 : -1;
    return 0;
  });

  const totalPages = Math.ceil(sortedClaims.length / itemsPerPage);
  const paginatedClaims = sortedClaims.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage);

  const handleSort = (field: 'fraud_score' | 'total_amount' | 'created_at') => {
    if (sortField === field) { setSortAsc(!sortAsc); } else { setSortField(field); setSortAsc(false); }
    setCurrentPage(1);
  };

  return (
    <div className="card space-y-4">
      {/* Filters */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="relative md:col-span-2">
          <input type="text" placeholder="Search claim, patient, provider..." value={searchTerm}
            onChange={(e) => { setSearchTerm(e.target.value); setCurrentPage(1); }}
            className="input text-xs" style={{ paddingLeft: '2.25rem' }} />
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2" style={{ color: 'var(--text-secondary)' }} />
        </div>
        <select value={statusFilter} onChange={(e) => { setStatusFilter(e.target.value); setCurrentPage(1); }} className="input text-xs">
          <option value="all">All Statuses</option><option value="pending">Pending</option>
          <option value="approved">Approved</option><option value="rejected">Rejected</option>
          <option value="fraud_detected">Fraud Flagged</option>
        </select>
        <select value={riskFilter} onChange={(e) => { setRiskFilter(e.target.value); setCurrentPage(1); }} className="input text-xs">
          <option value="all">All Risks</option><option value="low">Low</option>
          <option value="medium">Medium</option><option value="high">High</option>
          <option value="critical">Critical</option>
        </select>
      </div>

      {/* Table */}
      <div className="rounded-xl overflow-hidden" style={{ border: '1px solid var(--border)' }}>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse" style={{ minWidth: '700px', fontSize: '0.82rem' }}>
            <thead>
              <tr style={{ background: 'var(--bg-elevated)', color: 'var(--text-secondary)', borderBottom: '1px solid var(--border)' }}>
                <th className="p-3 text-[10px] font-semibold uppercase">Claim Ref</th>
                <th className="p-3 text-[10px] font-semibold uppercase">Patient</th>
                <th className="p-3 text-[10px] font-semibold uppercase">Provider</th>
                <th className="p-3 text-[10px] font-semibold uppercase cursor-pointer select-none" onClick={() => handleSort('total_amount')}>
                  <div className="flex items-center gap-1.5">Billed <ArrowUpDown className="w-3 h-3" /></div>
                </th>
                <th className="p-3 text-[10px] font-semibold uppercase cursor-pointer select-none" onClick={() => handleSort('fraud_score')}>
                  <div className="flex items-center gap-1.5">Fraud <ArrowUpDown className="w-3 h-3" /></div>
                </th>
                <th className="p-3 text-[10px] font-semibold uppercase cursor-pointer select-none" onClick={() => handleSort('created_at')}>
                  <div className="flex items-center gap-1.5">Date <ArrowUpDown className="w-3 h-3" /></div>
                </th>
                <th className="p-3 text-[10px] font-semibold uppercase">Status</th>
                <th className="p-3 text-[10px] font-semibold uppercase text-center">Actions</th>
              </tr>
            </thead>
            <tbody>
              {paginatedClaims.length > 0 ? paginatedClaims.map((claim) => {
                const isHighRisk = claim.fraud_score > 0.7;
                return (
                  <tr key={claim.claim_id} style={{
                    borderBottom: '1px solid var(--border)',
                    background: isHighRisk && claim.claim_status === 'pending' ? 'rgba(239,68,68,0.03)' : undefined,
                  }}>
                    <td className="p-3 font-bold" style={{ color: 'var(--text-primary)' }}>
                      {claim.claim_number}
                      {isHighRisk && claim.claim_status === 'pending' && <ShieldAlert className="w-3.5 h-3.5 text-red-500 inline ml-1.5 align-middle" />}
                    </td>
                    <td className="p-3 font-mono text-[11px]" style={{ color: 'var(--text-secondary)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', maxWidth: '160px' }}>{claim.patient_name || claim.patient_id}</td>
                    <td className="p-3 font-mono text-[11px]" style={{ color: 'var(--text-secondary)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', maxWidth: '160px' }}>{claim.hospital_name || claim.hospital_id}</td>
                    <td className="p-3 font-mono" style={{ color: 'var(--text-primary)' }}>${claim.total_amount.toFixed(2)}</td>
                    <td className="p-3 w-40"><FraudScoreIndicator score={claim.fraud_score} /></td>
                    <td className="p-3 font-mono" style={{ color: 'var(--text-secondary)' }}>{new Date(claim.created_at).toLocaleDateString()}</td>
                    <td className="p-3"><StatusBadge status={claim.claim_status} /></td>
                    <td className="p-3 text-center">
                      <button onClick={() => onReview(claim)} className="btn btn-primary text-[10px] font-semibold gap-1"
                        style={{ padding: '0.25rem 0.5rem', background: 'rgba(59,130,246,0.1)', color: '#3b82f6', border: '1px solid rgba(59,130,246,0.25)' }}>
                        <Eye className="w-3 h-3" /> Review
                      </button>
                    </td>
                  </tr>
                );
              }) : (
                <tr><td colSpan={8} className="p-5 text-center" style={{ color: 'var(--text-secondary)' }}>No claims match filters.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex justify-between items-center text-xs" style={{ color: 'var(--text-secondary)' }}>
          <span>Page {currentPage} of {totalPages} ({filteredClaims.length} records)</span>
          <div className="flex gap-1">
            <button onClick={() => setCurrentPage(p => Math.max(p - 1, 1))} disabled={currentPage === 1}
              className="btn-secondary disabled:opacity-30" style={{ padding: '0.3rem', borderRadius: '6px', cursor: 'pointer' }}>
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button onClick={() => setCurrentPage(p => Math.min(p + 1, totalPages))} disabled={currentPage === totalPages}
              className="btn-secondary disabled:opacity-30" style={{ padding: '0.3rem', borderRadius: '6px', cursor: 'pointer' }}>
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
export default ClaimsQueue;
