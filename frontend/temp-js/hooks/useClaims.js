import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { authService, claimsService, ledgerService } from '../services/api';
export function useUserClaims() {
    return useQuery({
        queryKey: ['claims'],
        queryFn: () => claimsService.getUserClaims(),
    });
}
export function useClaimDetails(claimId) {
    return useQuery({
        queryKey: ['claim', claimId],
        queryFn: () => claimsService.getClaimDetails(claimId),
        enabled: !!claimId,
    });
}
export function useSubmitClaim() {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: (claimData) => claimsService.submitClaim(claimData),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['claims'] });
        },
    });
}
export function useApproveClaim() {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: (claimId) => claimsService.approveClaim(claimId),
        onSuccess: (_, claimId) => {
            queryClient.invalidateQueries({ queryKey: ['claims'] });
            queryClient.invalidateQueries({ queryKey: ['claim', claimId] });
            queryClient.invalidateQueries({ queryKey: ['ledger-overview'] });
        },
    });
}
export function useRejectClaim() {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: ({ claimId, reason }) => claimsService.rejectClaim(claimId, reason),
        onSuccess: (_, variables) => {
            queryClient.invalidateQueries({ queryKey: ['claims'] });
            queryClient.invalidateQueries({ queryKey: ['claim', variables.claimId] });
        },
    });
}
export function usePricingList() {
    return useQuery({
        queryKey: ['pricing-list'],
        queryFn: () => claimsService.getPricingList(),
    });
}
export function useUpdatePricing() {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: ({ id, standardPrice }) => claimsService.updatePricingItem(id, standardPrice),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['pricing-list'] });
        },
    });
}
export function useHospitalPerformance() {
    return useQuery({
        queryKey: ['hospital-performance'],
        queryFn: () => claimsService.getHospitalPerformance(),
    });
}
export function useUsers() {
    return useQuery({
        queryKey: ['users'],
        queryFn: () => authService.getAllUsers(),
    });
}
export function useVerifyHospital() {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: ({ hospitalId, isVerified }) => authService.verifyHospital(hospitalId, isVerified),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['users'] });
            queryClient.invalidateQueries({ queryKey: ['hospital-performance'] });
        },
    });
}
export function useUpdateUserRole() {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: ({ userId, newRole }) => authService.updateUserRole(userId, newRole),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['users'] });
        },
    });
}
export function useLedgerOverview() {
    return useQuery({
        queryKey: ['ledger-overview'],
        queryFn: () => ledgerService.getLedgerOverview(),
        refetchInterval: 15000, // refresh every 15s
    });
}
export function useDeepAudit() {
    return useMutation({
        mutationFn: () => ledgerService.runDeepAudit(),
    });
}
export function useAuditLogs(action) {
    return useQuery({
        queryKey: ['audit-logs', action],
        queryFn: () => ledgerService.getAuditLogs(action),
        refetchInterval: 10000,
    });
}
