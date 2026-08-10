// src/frontend/src/types/crowdfund-deficit.ts
export type {
  DepositRequest,
  DepositLineItem,
  DepositRequestStatus,
  DepositRequestInput,
  Hospitalization,
  CrowdfundingCampaign,
  HospitalizationId,
  CampaignId,
} from "@/backend";

export const DEPOSIT_CATEGORIES = [
  { key: "lengthOfStay", labelKey: "crowdfund.depositRequest.lengthOfStay" },
  { key: "surgicalIcu", labelKey: "crowdfund.depositRequest.surgicalIcu" },
  {
    key: "auxiliaryServices",
    labelKey: "crowdfund.depositRequest.auxiliaryServices",
  },
  {
    key: "outOfPocketGap",
    labelKey: "crowdfund.depositRequest.outOfPocketGap",
  },
] as const;

export function computeDeficit(h: {
  totalBilledKES: bigint;
  shaCoveredKES: bigint;
  privateInsuranceApprovedKES: bigint;
}): bigint {
  const gap =
    h.totalBilledKES - (h.shaCoveredKES + h.privateInsuranceApprovedKES);
  return gap > 0n ? gap : 0n;
}
