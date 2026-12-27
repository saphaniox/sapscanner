const API_BASE = import.meta.env["VITE_API_BASE_URL"] ?? "http://127.0.0.1:4000";
export class ApiError extends Error {
  constructor(
    message: string,
    public status: number,
  ) {
    super(message);
    this.name = "ApiError";
  }
}
const TOKEN_KEY = "sapscanner:auth-token";

export type PlanId = "free" | "pro" | "team";

export type AuthUser = {
  id: string;
  name: string;
  email: string;
  phone: string;
  avatarUrl: string;
  providers: string[];
  role: "user" | "admin";
  plan: PlanId;
  emailVerified: boolean;
  phoneVerified: boolean;
  createdAt: string;
  lastLoginAt: string | null;
};

export type AuthSession = {
  token: string;
  expiresAt: string;
  user: AuthUser;
};

export type AuthConfig = {
  methods: {
    email: boolean;
    phone: boolean;
    google: boolean;
  };
  googleClientId: string;
  phoneFormat: string;
  minimumPasswordLength: number;
  tokenTtlSeconds: number;
};

export type Plan = {
  id: PlanId;
  name: string;
  price: number;
  currency: string;
  interval: string;
  features: string[];
};

export type PasswordLoginInput = {
  identifier: string;
  password: string;
};

export type EmailSignupInput = {
  name: string;
  email: string;
  password: string;
};

export type PhoneSignupInput = {
  name: string;
  phone: string;
  password: string;
};

export function getStoredAuthToken() {
  if (typeof localStorage === "undefined") return "";
  return localStorage.getItem(TOKEN_KEY) ?? "";
}

export function storeAuthSession(session: AuthSession) {
  localStorage.setItem(TOKEN_KEY, session.token);
}

export function clearAuthSession() {
  localStorage.removeItem(TOKEN_KEY);
}

export async function fetchAuthConfig() {
  return apiRequest<AuthConfig>("/api/auth/config");
}

export async function fetchPlans() {
  const payload = await apiRequest<{ plans: Plan[] }>("/api/plans");
  return payload.plans;
}

export async function fetchCurrentUser(token: string) {
  const payload = await apiRequest<{ user: AuthUser }>("/api/auth/me", { token });
  return payload.user;
}

export async function loginWithPassword(input: PasswordLoginInput) {
  return apiRequest<AuthSession>("/api/auth/login", {
    method: "POST",
    body: input,
  });
}

export async function signupWithEmail(input: EmailSignupInput) {
  return apiRequest<AuthSession>("/api/auth/signup/email", {
    method: "POST",
    body: input,
  });
}

export async function signupWithPhone(input: PhoneSignupInput) {
  return apiRequest<AuthSession>("/api/auth/signup/phone", {
    method: "POST",
    body: input,
  });
}

export async function loginWithGoogleCredential(credential: string) {
  return apiRequest<AuthSession>("/api/auth/google", {
    method: "POST",
    body: { credential },
  });
}

export async function apiRequest<T>(
  path: string,
  options: { method?: string; body?: unknown; token?: string } = {},
) {
  const init: RequestInit = {
    method: options.method ?? "GET",
    signal: AbortSignal.timeout(
      path.startsWith("/api/conversion/") ? 100000 : path === "/api/ai" ? 65000 : 15000,
    ),
    headers: {
      "Content-Type": "application/json",
      ...(options.token ? { Authorization: `Bearer ${options.token}` } : {}),
    },
  };
  if (options.body !== undefined) init.body = JSON.stringify(options.body);

  const response = await fetch(`${API_BASE}${path}`, init);
  const payload = (await response.json()) as {
    ok: boolean;
    data?: T;
    error?: { message?: string };
  };

  if (!response.ok || !payload.ok || payload.data === undefined) {
    throw new ApiError(payload.error?.message ?? "Request failed", response.status);
  }

  return payload.data;
}
