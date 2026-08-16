import { getMonetizationConfig } from "../models/monetizationModel.js";
import { sendSuccess } from "../views/jsonView.js";

export function showMonetizationConfig(_req, res) {
  return sendSuccess(res, getMonetizationConfig());
}
