import React, { useState } from 'react';
import { ShieldCheck, Link as LinkIcon, RefreshCw, Layers } from 'lucide-react';
import { Claim } from '../../types';
import { ledgerService } from '../../services/api';
import { toast } from 'react-toastify';

interface BlockchainVerificationProps { claims: Claim[]; }

export const BlockchainVerification: React.FC<BlockchainVerificationProps> = ({ claims }) => {
  const verifiedClaims = claims.filter(c => c.blockchain_verified);
  const [isRunningAudit, setIsRunningAudit] = useState(false);
  const [auditSummary, setAuditSummary] = useState<string | null>(null);

  const triggerAudit = async () => {
    setIsRunningAudit(true); setAuditSummary(null);
    try {
      const data = await ledgerService.getLedgerOverview();
      if (data.is_valid) {
        setAuditSummary(`Ledger verified: ${data.total_blocks} block(s) intact.`);
        toast.success('Blockchain integrity audit complete');
      } else {
        setAuditSummary('🚨 Broken linkage detected!');
        toast.error('Tampering detected!');
      }
    } catch { toast.error('Ledger offline'); } finally { setIsRunningAudit(false); }
  };

  return (
    <div className="card space-y-4">
      <div className="flex justify-between items-center pb-2" style={{ borderBottom: '1px solid var(--border)' }}>
        <h4 className="text-sm font-bold" style={{ color: 'var(--text-primary)' }}>Ledger Block Metrics</h4>
        <button onClick={triggerAudit} disabled={isRunningAudit} className="text-xs flex items-center gap-1 font-semibold disabled:opacity-50 transition"
          style={{ color: 'var(--accent-primary)', cursor: 'pointer' }}>
          <RefreshCw className={`w-3.5 h-3.5 ${isRunningAudit ? 'animate-spin' : ''}`} /> Run Check
        </button>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div className="p-3.5 rounded-xl text-center flex flex-col justify-center" style={{ background: 'var(--bg-elevated)', border: '1px solid var(--border)' }}>
          <span className="text-[10px] uppercase font-semibold" style={{ color: 'var(--text-secondary)' }}>Anchored</span>
          <span className="text-2xl font-bold font-mono text-emerald-400 mt-1">{verifiedClaims.length}</span>
        </div>
        <div className="p-3.5 rounded-xl text-center flex flex-col justify-center" style={{ background: 'var(--bg-elevated)', border: '1px solid var(--border)' }}>
          <span className="text-[10px] uppercase font-semibold" style={{ color: 'var(--text-secondary)' }}>Latency</span>
          <span className="text-2xl font-bold font-mono text-blue-400 mt-1">&lt; 1 ms</span>
        </div>
      </div>

      {auditSummary && (
        <div className="p-3 text-xs rounded-xl flex items-center gap-2" style={{ background: 'var(--bg-elevated)', border: '1px solid var(--border)', color: 'var(--text-primary)' }}>
          <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" /><span>{auditSummary}</span>
        </div>
      )}

      <div className="space-y-2">
        <span className="text-[10px] font-bold uppercase tracking-wider block" style={{ color: 'var(--text-secondary)' }}>Anchored Signatures</span>
        {verifiedClaims.length > 0 ? (
          <div className="space-y-2 max-h-[140px] overflow-y-auto">
            {verifiedClaims.slice(0, 3).map((claim, idx) => (
              <div key={idx} className="flex justify-between items-center p-2.5 rounded-xl text-xs" style={{ background: 'var(--bg-elevated)', border: '1px solid var(--border)' }}>
                <div className="flex items-center gap-2">
                  <Layers className="w-3.5 h-3.5" style={{ color: 'var(--text-secondary)' }} />
                  <span className="font-semibold" style={{ color: 'var(--text-primary)' }}>{claim.claim_number}</span>
                </div>
                <a href={`https://etherscan.io/tx/${claim.blockchain_tx_hash}`} target="_blank" rel="noreferrer"
                  className="font-mono text-[10px] text-blue-400 hover:underline flex items-center gap-1">
                  {claim.blockchain_tx_hash?.substring(0, 10)}... <LinkIcon className="w-3 h-3" />
                </a>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-[11px] italic py-2" style={{ color: 'var(--text-secondary)' }}>No claims anchored yet.</p>
        )}
      </div>
    </div>
  );
};
export default BlockchainVerification;
