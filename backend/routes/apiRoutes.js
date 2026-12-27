import { conversionCapabilities, wordToPdf } from "../controllers/conversionController.js";
import { askAi } from "../controllers/aiController.js";
import { Router } from "express";

import {
  publishNotification,
  showAdminSummary,
  showPushConfig,
  subscribeToPush,
  updatePolicy,
} from "../controllers/adminController.js";
import { showAppInfo } from "../controllers/appController.js";
import {
  loginGoogle,
  loginPassword,
  requireAdmin,
  requireAuth,
  showAuthConfig,
  showMe,
  showPlans,
  signUpEmail,
  signUpPhone,
} from "../controllers/authController.js";
import { showHealth } from "../controllers/healthController.js";
import { showMonetizationConfig } from "../controllers/monetizationController.js";
import { downloadFile, listFiles, uploadFile } from "../controllers/storageController.js";

const router = Router();

router.get("/conversion/capabilities", conversionCapabilities);
router.post("/conversion/word-to-pdf", requireAuth, wordToPdf);
router.post("/ai", requireAuth, askAi);
router.get("/health", showHealth);
router.get("/app", showAppInfo);
router.get("/auth/config", showAuthConfig);
router.post("/auth/signup/email", signUpEmail);
router.post("/auth/signup/phone", signUpPhone);
router.post("/auth/login", loginPassword);
router.post("/auth/google", loginGoogle);
router.get("/auth/me", requireAuth, showMe);
router.get("/plans", showPlans);
router.get("/monetization/config", showMonetizationConfig);
router.get("/storage/files", requireAuth, listFiles);
router.post("/storage/files", requireAuth, uploadFile);
router.get("/storage/files/:id/content", requireAuth, downloadFile);
router.get("/admin/summary", requireAuth, requireAdmin, showAdminSummary);
router.put("/admin/update-policy", requireAuth, requireAdmin, updatePolicy);
router.post("/admin/notifications", requireAuth, requireAdmin, publishNotification);
router.get("/notifications/config", showPushConfig);
router.post("/notifications/subscribe", subscribeToPush);

export default router;
