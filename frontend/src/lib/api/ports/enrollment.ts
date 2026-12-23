import type {
  ArtifactView,
  CatalogEntry,
  CatalogFilter,
  EnrollmentCard,
  EnrollmentId,
  EnrollmentView,
  EnrollRequest,
  GenesisStage,
  OnboardingView,
  ShiftStatusView,
  ShiftWindowRequest,
} from "../contracts";

/** CD-28a `EnrollmentRouter`. */
export interface EnrollmentApi {
  catalog(filter: CatalogFilter): Promise<CatalogEntry[]>;
  myEnrollments(): Promise<EnrollmentCard[]>;
  enroll(body: EnrollRequest): Promise<EnrollmentView>;
  onboarding(id: EnrollmentId): Promise<OnboardingView>;
  genesisStage(id: EnrollmentId, stage: GenesisStage): Promise<ArtifactView>;
  confirmStage(id: EnrollmentId, stage: GenesisStage): Promise<OnboardingView>;
  completeOnboarding(
    id: EnrollmentId,
    body: ShiftWindowRequest,
  ): Promise<EnrollmentView>;
  resume(id: EnrollmentId): Promise<EnrollmentView>;
  shift(id: EnrollmentId): Promise<ShiftStatusView>;
  withdraw(id: EnrollmentId): Promise<void>;
}
