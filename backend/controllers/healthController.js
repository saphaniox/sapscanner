import { getHealth } from "../models/healthModel.js";
import { sendSuccess } from "../views/jsonView.js";

export function showHealth(_req, res) {
  return sendSuccess(res, getHealth());
}
