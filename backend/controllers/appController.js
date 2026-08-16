import { getAppInfo } from "../models/appModel.js";
import { sendSuccess } from "../views/jsonView.js";

export function showAppInfo(_req, res) {
  return sendSuccess(res, getAppInfo());
}
