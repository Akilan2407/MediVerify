import React, { useState, useEffect } from 'react';
import { Layers, FileText, CheckCircle, ShieldAlert, Clock, AlertTriangle, Plus, Inbox, Settings, MessageSquare } from 'lucide-react';
import { useUserClaims, useUsers } from '../hooks/useClaims';
import { StatCard } from '../components/shared/StatCard';
import { StatusBadge } from '../components/shared/StatusBadge';
import { FraudScoreIndicator } from '../components/shared/FraudScoreIndicator';
import { FraudAlert } from '../components/shared/FraudAlert';
import { ClaimSubmissionForm } from '../components/patient/ClaimSubmissionForm';
import { ClaimDetails } from '../components/patient/ClaimDetails';
import { DocumentGallery } from '../components/patient/DocumentGallery';
import { toast } from 'react-toastify';
import { User, Claim } from '../types';

interface PatientDashboardProps {
  currentUser: User;
}

export const PatientDashboard: React.FC<PatientDashboardProps> = ({ currentUser }) => {
  const { data: claims = [], isLoading, refetch } = useUserClaims();
  const { data: users = [] } = useUsers();
  
  // Filter hospital providers for selection
  const hospitals = users.filter(u => u.user_type === 'hospital');

  // Subview controls
  const [currentView, setCurrentView] = useState<'overview' | 'submit' | 'documents' | 'settings'>('overview');
  const [selectedClaim, setSelectedClaim] = useState<Claim | null>(null);

  // WebSocket / Real-time update simulation
  useEffect(() => {
    // Simulate a WebSocket notification after 25s for realistic demonstration
    const timer = setTimeout(() => {
      const pendingClaims = claims.filter(c => c.claim_status === 'pending');
      if (pendingClaims.length > 0) {
        const target = pendingClaims[0];
        toast.info(
          <div className="flex flex-col gap-1 text-xs">
            <span className="font-bold flex items-center gap-1">
              <MessageSquare className="w-3.5 h-3.5 text-blue-400" /> WebSockets Link Event
            </span>
            <span>Claim {target.claim_number} status changed to APPROVED.</span>
          </div>,
          { autoClose: 5000 }
        );
        refetch();
      }
    }, 25000);

    return () => clearTimeout(timer);
  }, [claims, refetch]);

  if (isLoading) {
    return (
      <div className="space-y-6 animate-pulse">
        <div className="h-10 bg-white/5 rounded-xl w-48" />
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="h-28 bg-white/5 rounded-xl" />
          ))}
        </div>
        <div className="h-64 bg-white/5 rounded-xl" />
      </div>
    );
  }

  // Calculate metrics
  const totalClaims = claims.length;
  const approvedClaims = claims.filter(c => c.claim_status === 'approved').length;
  const pendingClaims = claims.filter(c => c.claim_status === 'pending').length;
  const fraudClaims = claims.filter(c => c.claim_status === 'fraud_detected').length;

  const handleClaimSubmitSuccess = () => {
    refetch();
    setCurrentView('overview');
  };

  // Find any critical fraud warnings for patient alerts
  const criticalClaim = claims.find(c => c.fraud_risk_level === 'critical' && c.claim_status === 'pending');

  return (
    <div className="space-y-6">
      {/* Top Welcome Title */}
      <div className="flex justify-between items-center pb-2 border-b border-white/5">
        <div>
          <h2 className="text-xl font-bold text-white">Welcome Back, {currentUser.full_name}</h2>
          <p className="text-xs text-gray-400">Patient Claim Workspace • Node {currentUser.user_id}</p>
        </div>
        
        {currentView === 'overview' && !selectedClaim && (
          <button
            onClick={() => setCurrentView('submit')}
            className="bg-blue-500 hover:bg-blue-600 text-white font-semibold px-4 py-2 rounded-xl text-xs flex items-center gap-1.5 transition shadow-lg shadow-blue-500/10"
          >
            <Plus className="w-4 h-4" /> Submit New Claim
          </button>
        )}
      </div>

      {/* Main View Manager */}
      {selectedClaim ? (
        <ClaimDetails 
          claim={selectedClaim} 
          onBack={() => { setSelectedClaim(null); refetch(); }} 
        />
      ) : (
        <>
          {/* Sub Navigation */}
          <div className="flex gap-4 border-b border-white/5 pb-1 text-xs">
            <button
              onClick={() => setCurrentView('overview')}
              className={`pb-2 font-semibold border-b-2 transition ${
                currentView === 'overview' ? 'border-blue-500 text-white' : 'border-transparent text-gray-500 hover:text-gray-300'
              }`}
            >
              Claims Overview
            </button>
            <button
              onClick={() => setCurrentView('documents')}
              className={`pb-2 font-semibold border-b-2 transition ${
                currentView === 'documents' ? 'border-blue-500 text-white' : 'border-transparent text-gray-500 hover:text-gray-300'
              }`}
            >
              Documents Pinboard
            </button>
            <button
              onClick={() => setCurrentView('settings')}
              className={`pb-2 font-semibold border-b-2 transition ${
                currentView === 'settings' ? 'border-blue-500 text-white' : 'border-transparent text-gray-500 hover:text-gray-300'
              }`}
            >
              Settings
            </button>
          </div>

          {currentView === 'submit' && (
            <ClaimSubmissionForm
              patientId={currentUser.user_id}
              hospitals={hospitals}
              onSuccess={handleClaimSubmitSuccess}
              onCancel={() => setCurrentView('overview')}
            />
          )}

          {currentView === 'documents' && (
            <DocumentGallery />
          )}

          {currentView === 'settings' && (
            <div className="bg-gray-900/40 border border-white/5 rounded-2xl p-6 backdrop-blur-md">
              <h4 className="font-bold text-white text-sm">Security Profile Config</h4>
              <p className="text-xs text-gray-400 mt-1">Manage encryption tunnels and validator nodes.</p>
              <div className="mt-4 p-4 bg-white/5 border border-white/5 rounded-xl text-xs space-y-2 max-w-sm">
                <div className="flex justify-between">
                  <span className="text-gray-500">Mnemonic backup:</span>
                  <span className="text-emerald-400 font-semibold">Configured</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500">Encryption Tunnel:</span>
                  <span className="text-blue-400 font-mono">AES-256 GCM</span>
                </div>
              </div>
            </div>
          )}

          {currentView === 'overview' && (
            <div className="space-y-6">
              {/* Critical Alert Warning */}
              {criticalClaim && (
                <FraudAlert
                  claimNumber={criticalClaim.claim_number}
                  score={criticalClaim.fraud_score}
                  reason={criticalClaim.ai_verification_result}
                  onInvestigate={() => setSelectedClaim(criticalClaim)}
                />
              )}

              {/* Summary Metrics */}
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <StatCard 
                  title="Billed Claims" 
                  value={totalClaims} 
                  icon={<Layers className="w-4 h-4 text-blue-400" />} 
                  glowColor="blue"
                />
                <StatCard 
                  title="Approved Claims" 
                  value={approvedClaims} 
                  icon={<CheckCircle className="w-4 h-4 text-emerald-400" />} 
                  glowColor="green"
                />
                <StatCard 
                  title="Pending Audits" 
                  value={pendingClaims} 
                  icon={<Clock className="w-4 h-4 text-yellow-400" />} 
                  glowColor="yellow"
                />
                <StatCard 
                  title="Fraud Flagged" 
                  value={fraudClaims} 
                  icon={<ShieldAlert className="w-4 h-4 text-rose-400" />} 
                  glowColor="red"
                />
              </div>

              {/* Recent Claims Grid */}
              <div className="bg-gray-900/40 border border-white/5 rounded-2xl p-5 backdrop-blur-md space-y-4">
                <h4 className="text-sm font-bold text-gray-200">Recent Claim Invoices (Last 5 Claims)</h4>
                
                {claims.length > 0 ? (
                  <div className="border border-white/5 rounded-xl overflow-hidden bg-black/10">
                    <table className="w-full text-left text-xs border-collapse">
                      <thead>
                        <tr className="bg-white/5 text-gray-400 font-semibold uppercase tracking-wider text-[10px] border-b border-white/5">
                          <th className="p-3">Claim Ref</th>
                          <th className="p-3">Hospital Provider</th>
                          <th className="p-3 text-right">Billed Total ($)</th>
                          <th className="p-3">Fraud score</th>
                          <th className="p-3">Status</th>
                          <th className="p-3 text-center">Inspect</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-white/5 font-mono">
                        {claims.slice(0, 5).map((claim) => (
                          <tr key={claim.claim_id} className="hover:bg-white/[0.01] transition-colors">
                            <td className="p-3 font-sans font-bold text-gray-200">{claim.claim_number}</td>
                            <td className="p-3 font-sans text-gray-300">{claim.hospital_name || claim.hospital_id}</td>
                            <td className="p-3 text-right text-gray-200">${claim.total_amount.toFixed(2)}</td>
                            <td className="p-3 w-40">
                              <div className="font-sans">
                                <FraudScoreIndicator score={claim.fraud_score} />
                              </div>
                            </td>
                            <td className="p-3">
                              <StatusBadge status={claim.claim_status} />
                            </td>
                            <td className="p-3 text-center">
                              <button
                                onClick={() => setSelectedClaim(claim)}
                                className="px-2.5 py-1 bg-white/5 border border-white/5 hover:bg-white/10 text-gray-300 rounded text-[10px] font-semibold transition"
                              >
                                View File
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <div className="flex flex-col items-center justify-center p-8 text-center bg-black/10 border border-white/5 rounded-xl text-gray-500 py-12">
                    <Inbox className="w-10 h-10 text-gray-600 mb-2" />
                    <p className="text-xs italic">No claim histories registered. Click 'Submit New Claim' above to seed.</p>
                  </div>
                )}
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
};
export default PatientDashboard;
