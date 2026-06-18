import React, { useState } from 'react';
import { Search, ArrowUpDown, ChevronLeft, ChevronRight, Eye, ShieldAlert, Filter, ArrowUp, ArrowDown } from 'lucide-react';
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
    const matchesSearch =
      c.claim_number.toLowerCase().includes(searchTerm.toLowerCase()) ||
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

  const SortIcon = ({ field }: { field: typeof sortField }) => {
    if (sortField !== field) return <ArrowUpDown style={{ width: '0.7rem', height: '0.7rem', opacity: 0.4 }} />;
    return sortAsc
      ? <ArrowUp style={{ width: '0.7rem', height: '0.7rem', color: 'var(--accent-primary)' }} />
      : <ArrowDown style={{ width: '0.7rem', height: '0.7rem', color: 'var(--accent-primary)' }} />;
  };

  return (
    <div className="card space-y-4">
      {/* Filters */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
        <div className="form-input-icon md:col-span-2">
          <input
            type="text"
            placeholder="Search claim, patient, provider..."
            value={searchTerm}
            onChange={(e) => { setSearchTerm(e.target.value); setCurrentPage(1); }}
            className="form-input"
          />
          <Search className="fi-icon" style={{ width: '0.9rem', height: '0.9rem' }} />
        </div>
        <div className="form-input-icon">
          <select
            value={statusFilter}
            onChange={(e) => { setStatusFilter(e.target.value); setCurrentPage(1); }}
            className="form-input"
          >
            <option value="all">All Statuses</option>
            <option value="pending">Pending</option>
            <option value="approved">Approved</option>
            <option value="rejected">Rejected</option>
            <option value="fraud_detected">Fraud Flagged</option>
          </select>
          <Filter className="fi-icon" style={{ width: '0.9rem', height: '0.9rem' }} />
        </div>
        <div className="form-input-icon">
          <select
            value={riskFilter}
            onChange={(e) => { setRiskFilter(e.target.value); setCurrentPage(1); }}
            className="form-input"
          >
            <option value="all">All Risk Levels</option>
            <option value="low">Low Risk</option>
            <option value="medium">Medium Risk</option>
            <option value="high">High Risk</option>
            <option value="critical">Critical Risk</option>
          </select>
          <Filter className="fi-icon" style={{ width: '0.9rem', height: '0.9rem' }} />
        </div>
      </div>

      {/* Summary bar */}
      <div className="flex items-center justify-between text-xs" style={{ color: 'var(--text-muted)' }}>
        <span>
          Showing <strong style={{ color: 'var(--text-secondary)' }}>{paginatedClaims.length}</strong> of{' '}
          <strong style={{ color: 'var(--text-secondary)' }}>{filteredClaims.length}</strong> claims
        </span>
        {filteredClaims.some(c => c.fraud_score > 0.7 && c.claim_status === 'pending') && (
          <span style={{ color: '#f87171', display: 'flex', alignItems: 'center', gap: '0.3rem' }}>
            <ShieldAlert style={{ width: '0.8rem', height: '0.8rem' }} />
            High-risk claims require immediate review
          </span>
        )}
      </div>

      {/* Table */}
      <div className="pro-table-wrap" style={{ overflowX: 'auto' }}>
        <table className="pro-table" style={{ minWidth: '760px' }}>
          <thead>
            <tr>
              <th>Claim Ref</th>
              <th>Patient</th>
              <th>Provider</th>
              <th
                className="col-right"
                style={{ cursor: 'pointer', userSelect: 'none' }}
                onClick={() => handleSort('total_amount')}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.3rem', justifyContent: 'flex-end' }}>
                  Billed <SortIcon field="total_amount" />
                </div>
              </th>
              <th
                style={{ cursor: 'pointer', userSelect: 'none', width: '140px' }}
                onClick={() => handleSort('fraud_score')}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.3rem' }}>
                  Fraud Score <SortIcon field="fraud_score" />
                </div>
              </th>
              <th
                style={{ cursor: 'pointer', userSelect: 'none' }}
                onClick={() => handleSort('created_at')}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.3rem' }}>
                  Date <SortIcon field="created_at" />
                </div>
              </th>
              <th className="col-center">Status</th>
              <th className="col-center">Review</th>
            </tr>
          </thead>
          <tbody>
            {paginatedClaims.length > 0 ? paginatedClaims.map((claim) => {
              const isHighRisk = claim.fraud_score > 0.7;
              return (
                <tr
                  key={claim.claim_id}
                  style={{
                    background: isHighRisk && claim.claim_status === 'pending'
                      ? 'rgba(239,68,68,0.025)' : undefined,
                  }}
                >
                  <td>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                      <span className="col-bold">{claim.claim_number}</span>
                      {isHighRisk && claim.claim_status === 'pending' && (
                        <ShieldAlert style={{ width: '0.85rem', height: '0.85rem', color: '#ef4444', flexShrink: 0 }} />
                      )}
                    </div>
                  </td>
                  <td
                    className="col-mono"
                    style={{ maxWidth: '160px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', fontSize: '0.75rem' }}
                  >
                    {claim.patient_name || claim.patient_id}
                  </td>
                  <td
                    className="col-mono"
                    style={{ maxWidth: '160px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', fontSize: '0.75rem' }}
                  >
                    {claim.hospital_name || claim.hospital_id}
                  </td>
                  <td className="col-amount">${claim.total_amount.toFixed(2)}</td>
                  <td style={{ width: '140px' }}>
                    <FraudScoreIndicator score={claim.fraud_score} />
                  </td>
                  <td className="col-mono" style={{ fontSize: '0.75rem' }}>
                    {new Date(claim.created_at).toLocaleDateString()}
                  </td>
                  <td className="col-center">
                    <StatusBadge status={claim.claim_status} />
                  </td>
                  <td className="col-center">
                    <button
                      onClick={() => onReview(claim)}
                      className="btn btn-sm"
                      style={{
                        background: 'rgba(59,130,246,0.08)',
                        color: '#60a5fa',
                        border: '1px solid rgba(59,130,246,0.22)',
                        cursor: 'pointer',
                        gap: '0.3rem',
                        padding: '0.3rem 0.65rem',
                      }}
                    >
                      <Eye style={{ width: '0.8rem', height: '0.8rem' }} /> Review
                    </button>
                  </td>
                </tr>
              );
            }) : (
              <tr>
                <td colSpan={8} style={{ textAlign: 'center', padding: '3rem', color: 'var(--text-muted)' }}>
                  No claims match the current filters.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex justify-between items-center">
          <span style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}>
            Page {currentPage} of {totalPages} &mdash; {filteredClaims.length} total records
          </span>
          <div style={{ display: 'flex', gap: '0.4rem' }}>
            <button
              onClick={() => setCurrentPage(p => Math.max(p - 1, 1))}
              disabled={currentPage === 1}
              className="btn btn-sm btn-outline"
              style={{ padding: '0.3rem 0.5rem', cursor: 'pointer', opacity: currentPage === 1 ? 0.4 : 1 }}
            >
              <ChevronLeft style={{ width: '1rem', height: '1rem' }} />
            </button>
            {Array.from({ length: Math.min(totalPages, 5) }, (_, i) => i + 1).map(page => (
              <button
                key={page}
                onClick={() => setCurrentPage(page)}
                className="btn btn-sm"
                style={{
                  padding: '0.3rem 0.55rem',
                  cursor: 'pointer',
                  background: page === currentPage ? 'var(--accent-primary)' : 'var(--bg-elevated)',
                  color: page === currentPage ? '#fff' : 'var(--text-secondary)',
                  border: `1px solid ${page === currentPage ? 'var(--accent-primary)' : 'var(--border)'}`,
                  fontSize: '0.75rem',
                  minWidth: '2rem',
                }}
              >
                {page}
              </button>
            ))}
            <button
              onClick={() => setCurrentPage(p => Math.min(p + 1, totalPages))}
              disabled={currentPage === totalPages}
              className="btn btn-sm btn-outline"
              style={{ padding: '0.3rem 0.5rem', cursor: 'pointer', opacity: currentPage === totalPages ? 0.4 : 1 }}
            >
              <ChevronRight style={{ width: '1rem', height: '1rem' }} />
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
export default ClaimsQueue;
