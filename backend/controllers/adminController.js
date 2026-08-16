import {
  createNotification,
  getAdminSummary,
  getPushConfig,
  saveSubscription,
  setUpdatePolicy,
} from "../models/adminModel.js";
import { sendError, sendSuccess } from "../views/jsonView.js";

export async function showAdminSummary(_req, res) {
  return sendSuccess(res, await getAdminSummary());
}

export function showPushConfig(_req, res) {
  return sendSuccess(res, getPushConfig());
}

export async function subscribeToPush(req, res) {
  try {
    return sendSuccess(res, await saveSubscription(req.body), 201);
  } catch (error) {
    return sendError(res, 400, error instanceof Error ? error.message : "Invalid subscription");
  }
}

export async function publishNotification(req, res) {
  const notification = await createNotification(req.body);
  return sendSuccess(
    res,
    {
      notification,
      delivery: "queued",
      note: "Push delivery requires SAPSCANNER_VAPID_PUBLIC_KEY and a web-push sender.",
    },
    201,
  );
}

export async function updatePolicy(req, res) {
  return sendSuccess(res, await setUpdatePolicy(req.body));
}
