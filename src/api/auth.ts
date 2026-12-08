import { apiFetch } from "@/lib/api";

export type User = {
  id: string;
  email: string;
  display_name: string;
  role: string;
  status: string;
};

export type Tokens = {
  access_token: string;
  refresh_token: string;
  expires_in: number;
};

export type AuthResponse = {
  user: User;
  tokens: Tokens;
};

export type RegisterInput = {
  email: string;
  password: string;
  display_name: string;
};

export type LoginInput = {
  email: string;
  password: string;
};

export type RegisterResponse = {
  message: string;
  /** The user must verify their email before logging in. */
  verification_required: boolean;
};

export async function register(
  input: RegisterInput,
): Promise<RegisterResponse> {
  return apiFetch<RegisterResponse>("/auth/register", {
    method: "POST",
    body: JSON.stringify(input),
  });
}

export async function login(input: LoginInput): Promise<AuthResponse> {
  return apiFetch<AuthResponse>("/auth/login", {
    method: "POST",
    body: JSON.stringify(input),
  });
}

export async function refresh(refreshToken: string): Promise<AuthResponse> {
  return apiFetch<AuthResponse>("/auth/refresh", {
    method: "POST",
    body: JSON.stringify({ refresh_token: refreshToken }),
  });
}

export async function logout(refreshToken?: string): Promise<void> {
  await apiFetch<{ message: string }>("/auth/logout", {
    method: "POST",
    body: JSON.stringify(refreshToken ? { refresh_token: refreshToken } : {}),
  });
}

export async function getMe(accessToken: string): Promise<{ user: User }> {
  return apiFetch<{ user: User }>("/me", {
    method: "GET",
    accessToken,
  });
}

export async function verifyEmail(token: string): Promise<{ message: string }> {
  return apiFetch<{ message: string }>("/auth/verify-email", {
    method: "POST",
    body: JSON.stringify({ token }),
  });
}

export async function resendVerificationEmail(
  email: string,
): Promise<{ message: string }> {
  return apiFetch<{ message: string }>("/auth/resend-verification-email", {
    method: "POST",
    body: JSON.stringify({ email }),
  });
}
