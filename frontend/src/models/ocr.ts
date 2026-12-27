export const OCR_LANGUAGES = [
  { value: "eng", label: "English" },
  { value: "swa", label: "Swahili" },
  { value: "fra", label: "French" },
  { value: "spa", label: "Spanish" },
  { value: "por", label: "Portuguese" },
  { value: "ara", label: "Arabic" },
  { value: "hin", label: "Hindi" },
  { value: "chi_sim", label: "Chinese (Simplified)" },
];
export function validateOcrLanguage(language: string) {
  if (!OCR_LANGUAGES.some((item) => item.value === language))
    throw new Error("Choose a supported OCR language.");
  return language;
}
