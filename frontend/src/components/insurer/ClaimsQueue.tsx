import React from 'react';
import { Claim } from '../../types';

interface ClaimsQueueProps {
  claims: Claim[];
  onReview: (claim: Claim) => void;
}

export const ClaimsQueue: React.FC<ClaimsQueueProps> = ({ claims, onReview }) => {
  if (claims.length === 0) {
    return <div style={{ padding: '2rem', textAlign: 'center', color: 'var(--ink-soft)' }}>No claims awaiting decision.</div>;
  }

  return (
    <table>
      <thead>
        <tr>
          <th>Claim</th>
          <th>Patient</th>
          <th>Hospital</th>
          <th>Amount</th>
          <th>Fraud Risk</th>
          <th>Action</th>
        </tr>
      </thead>
      <tbody>
        {claims.map((claim) => (
          <tr key={claim.claim_id}>
            <td><span className="claim-id">{claim.claim_number}</span></td>
            <td className="patient">{claim.patient_id.slice(0,8)}...</td>
            <td>{claim.hospital_name || claim.hospital_id.slice(0,8)}</td>
            <td className="amount">${claim.total_amount.toFixed(2)}</td>
            <td>
              <span className={`risk ${claim.fraud_score > 0.6 ? 'high' : claim.fraud_score > 0.3 ? 'medium' : 'low'}`}>
                {claim.fraud_score > 0.6 ? 'High' : claim.fraud_score > 0.3 ? 'Medium' : 'Low'}
              </span>
            </td>
            <td>
              <button className="btn btn-approve" onClick={() => onReview(claim)} style={{ marginRight: '6px' }}>Approve</button> 
              <button className="btn btn-reject" onClick={() => onReview(claim)}>Reject</button>
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
};
