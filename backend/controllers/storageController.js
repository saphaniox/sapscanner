import { getStoredFile, listStoredFiles, saveStoredFile } from "../models/storageModel.js";
import { sendError, sendSuccess } from "../views/jsonView.js";

export async function uploadFile(req, res) {
  try {
    const file = await saveStoredFile({
      user: req.user,
      name: req.body?.name,
      mimeType: req.body?.mimeType,
      dataBase64: req.body?.dataBase64,
    });
    return sendSuccess(res, { file }, 201);
  } catch (error) {
    return sendError(res, 400, error instanceof Error ? error.message : "File could not be saved");
  }
}

export async function listFiles(req, res) {
  return sendSuccess(res, { files: await listStoredFiles(req.user) });
}

export async function downloadFile(req, res) {
  const found = await getStoredFile(req.user, req.params.id);
  if (!found) return sendError(res, 404, "File not found");

  res.setHeader("Content-Type", found.file.mimeType);
  res.setHeader("Content-Length", String(found.buffer.length));
  res.setHeader("Content-Disposition", `inline; filename="${encodeHeader(found.file.name)}"`);
  return res.send(found.buffer);
}

function encodeHeader(value) {
  return String(value).replace(/["\r\n]/g, "_");
}
