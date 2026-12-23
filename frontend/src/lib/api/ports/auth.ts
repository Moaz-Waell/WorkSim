import type {
  DataRequestView,
  EmailRequest,
  IdpProvider,
  LinkRequest,
  LoginRequest,
  PendingLinkView,
  ProfileRequest,
  ProfileView,
  RegisterRequest,
  ResetRequest,
  SessionResponse,
  UserView,
} from "../contracts";

/**
 * CD-28a `AuthRouter`. `federatedCallback` is missing on purpose: the browser gets there from
 * the provider, and the server answers with a redirect (I-87).
 */
export interface AuthApi {
  register(body: RegisterRequest): Promise<UserView>;
  verifyEmail(token: string): Promise<void>;
  resendVerification(): Promise<void>;
  login(body: LoginRequest): Promise<SessionResponse>;
  refresh(): Promise<SessionResponse>;
  logout(): Promise<void>;
  requestPasswordReset(body: EmailRequest): Promise<void>;
  resetPassword(body: ResetRequest): Promise<void>;
  /** The address of `federatedStart`. Go there with a full navigation; never fetch it. */
  federatedStartUrl(provider: IdpProvider, returnTo?: string): Promise<string>;
  pendingLink(): Promise<PendingLinkView>;
  linkFederated(body: LinkRequest): Promise<SessionResponse>;
  me(): Promise<ProfileView>;
  updateProfile(body: ProfileRequest): Promise<ProfileView>;
  requestDataExport(): Promise<DataRequestView>;
  requestDeletion(): Promise<void>;
}
