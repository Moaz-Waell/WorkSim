import type {
  ArtifactView,
  CatalogEntry,
  CatalogFilter,
  EnrollmentId,
  EnrollmentView,
  EnrollRequest,
  GenesisStage,
  OnboardingView,
  ShiftWindowRequest,
} from "../contracts";

/** CD-28a `EnrollmentRouter`. */
export interface EnrollmentApi {
  catalog(filter: CatalogFilter): Promise<CatalogEntry[]>;
  enroll(body: EnrollRequest): Promise<EnrollmentView>;
  onboarding(id: EnrollmentId): Promise<OnboardingView>;
  genesisStage(id: EnrollmentId, stage: GenesisStage): Promise<ArtifactView>;
  confirmStage(id: EnrollmentId, stage: GenesisStage): Promise<OnboardingView>;
  completeOnboarding(
    id: EnrollmentId,
    body: ShiftWindowRequest,
  ): Promise<EnrollmentView>;
  withdraw(id: EnrollmentId): Promise<void>;
}
