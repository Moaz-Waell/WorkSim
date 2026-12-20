import type {
  DataRequestView,
  EmailRequest,
  LoginRequest,
  ProfileRequest,
  ProfileView,
  RegisterRequest,
  ResetRequest,
  SessionResponse,
  UserView,
} from "../contracts";

/** CD-28a `AuthRouter`. */
export interface AuthApi {
  register(body: RegisterRequest): Promise<UserView>;
  verifyEmail(token: string): Promise<void>;
  login(body: LoginRequest): Promise<SessionResponse>;
  refresh(): Promise<SessionResponse>;
  logout(): Promise<void>;
  requestPasswordReset(body: EmailRequest): Promise<void>;
  resetPassword(body: ResetRequest): Promise<void>;
  me(): Promise<ProfileView>;
  updateProfile(body: ProfileRequest): Promise<ProfileView>;
  requestDataExport(): Promise<DataRequestView>;
  requestDeletion(): Promise<void>;
}
