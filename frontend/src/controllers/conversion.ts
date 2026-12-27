import { apiRequest, getStoredAuthToken } from "./auth";
import { fileToDataUrl } from "./imageTools";
export async function convertWordOnServer(file: File) {
  const token = getStoredAuthToken();
  if (!token) throw new Error("Sign in to use server document conversion.");
  if (file.size > 15 * 1024 * 1024) throw new Error("Choose a DOCX smaller than 15 MB.");
  const dataBase64 = (await fileToDataUrl(file)).split(",")[1];
  const result = await apiRequest<{ dataBase64: string; mimeType: string }>(
    "/api/conversion/word-to-pdf",
    { method: "POST", token, body: { dataBase64 } },
  );
  const bytes = Uint8Array.from(atob(result.dataBase64), (character) => character.charCodeAt(0));
  return new Blob([bytes], { type: "application/pdf" });
}
