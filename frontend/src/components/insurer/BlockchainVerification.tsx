import React, { useState } from 'react';
import { ShieldCheck, Link as LinkIcon, RefreshCw, Layers } from 'lucide-react';
import { Claim } from '../../types';
import { ledgerService } from '../../services/api';
import { toast } from 'react-toastify';

interface BlockchainVerificationProps {
  claims: Claim[];
}

export const BlockchainVerification: React.FC<BlockchainVerificationProps> = ({ claims }) => {
  const verifiedClaims = claims.filter(c => c.blockchain_verified);
  const [isRunningAudit, setIsRunningAudit] = useState(false);
  const [auditSummary, setAuditSummary] = useState<string | null>(null);

  const triggerAudit = async () => {
    setIsRunningAudit(true);
    setAuditSummary(null);
    try {
      const data = await ledgerService.getLedgerOverview();
      if (data.is_valid) {
        setAuditSummary(`Ledger verified: ${data.total_blocks} block(s) intact. Genesis origin matching.`);
        toast.success('Blockchain integrity audit complete');
      } else {
        setAuditSummary('🚨 Audit alert: Broken linkage links detected!');
        toast.error('Blockchain tampering detected!');
      }
    } catch {
      toast.error('Ledger check offline');
    } finally {
      setIsRunningAudit(false);
    }
  };

  return (
    <div className="bg-gray-900/40 border border-white/5 rounded-2xl p-5 backdrop-blur-md space-y-4">
      <div className="flex justify-between items-center pb-2 border-b border-white/5">
        <h4 className="text-sm font-bold text-gray-200">Ledger Block Anchor Metrics</h4>
        <button
          onClick={triggerAudit}
          disabled={isRunningAudit}
          className="text-xs flex items-center gap-1 text-blue-400 hover:text-blue-300 font-semibold disabled:opacity-50 transition"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${isRunningAudit ? 'animate-spin' : ''}`} /> Run Ledger Check
        </button>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div className="p-3.5 bg-black/20 border border-white/5 rounded-xl text-center flex flex-col justify-center">
          <span className="text-[10px] text-gray-500 uppercase font-semibold">Claims Anchored</span>
          <span className="text-2xl font-bold font-mono text-emerald-400 mt-1">{verifiedClaims.length}</span>
        </div>

        <div className="p-3.5 bg-black/20 border border-white/5 rounded-xl text-center flex flex-col justify-center">
          <span className="text-[10px] text-gray-500 uppercase font-semibold">Verify Latency</span>
          <span className="text-2xl font-bold font-mono text-blue-400 mt-1">&lt; 1 ms</span>
        </div>
      </div>

      {auditSummary && (
        <div className="p-3 bg-white/5 border border-white/5 text-xs rounded-xl flex items-center gap-2 text-gray-300">
          <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>{auditSummary}</span>
        </div>
      )}

      {/* Verified transaction list */}
      <div className="space-y-2">
        <span className="text-[10px] font-bold text-gray-500 uppercase tracking-wider block">Anchored Tx Signatures</span>
        
        {verifiedClaims.length > 0 ? (
          <div className="space-y-2 max-h-[140px] overflow-y-auto">
            {verifiedClaims.slice(0, 3).map((claim, idx) => (
              <div key={idx} className="flex justify-between items-center p-2.5 bg-black/30 border border-white/5 rounded-xl text-xs">
                <div className="flex items-center gap-2">
                  <Layers className="w-3.5 h-3.5 text-gray-500" />
                  <span className="font-semibold text-gray-300">{claim.claim_number}</span>
                </div>
                <a 
                  href={`https://etherscan.io/tx/${claim.blockchain_tx_hash}`}
                  target="_blank"
                  rel="noreferrer"
                  className="font-mono text-[10px] text-blue-400 hover:underline flex items-center gap-1"
                >
                  {claim.blockchain_tx_hash?.substring(0, 10)}... <LinkIcon className="w-3 h-3" />
                </a>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-[11px] text-gray-500 italic py-2">No claims anchored to the cryptographic ledger yet.</p>
        )}
      </div>
    </div>
  );
};
export default BlockchainVerification;
