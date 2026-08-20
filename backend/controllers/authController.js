import {
  createEmailUser,
  createPhoneUser,
  getAuthConfig,
  getPublicPlans,
  getUserFromToken,
  signInWithGoogle,
  signInWithPassword,
} from "../models/authModel.js";
import { sendError, sendSuccess } from "../views/jsonView.js";

export function showAuthConfig(_req, res) {
  return sendSuccess(res, getAuthConfig());
}

export function showPlans(_req, res) {
  return sendSuccess(res, { plans: getPublicPlans() });
}

export async function signUpEmail(req, res) {
  return handleAuth(res, () => createEmailUser(req.body), 201);
}

export async function signUpPhone(req, res) {
  return handleAuth(res, () => createPhoneUser(req.body), 201);
}

export async function loginPassword(req, res) {
  return handleAuth(res, () => signInWithPassword(req.body));
}

export async function loginGoogle(req, res) {
  return handleAuth(res, () => signInWithGoogle(req.body));
}

export function showMe(req, res) {
  return sendSuccess(res, { user: req.user });
}

export async function requireAuth(req, res, next) {
  try {
    const header = req.get("authorization") ?? "";
    const token = header.startsWith("Bearer ") ? header.slice("Bearer ".length) : "";
    req.user = await getUserFromToken(token);
    next();
  } catch (error) {
    sendError(res, error.status ?? 401, error.message || "Authentication required");
  }
}

export function requireAdmin(req, res, next) {
  if (req.user?.role !== "admin") {
    return sendError(res, 403, "Admin access required");
  }
  next();
}

async function handleAuth(res, action, status = 200) {
  try {
    return sendSuccess(res, await action(), status);
  } catch (error) {
    return sendError(res, error.status ?? 500, error.message || "Authentication failed");
  }
}
