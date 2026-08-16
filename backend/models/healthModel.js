export function getHealth() {
  return {
    service: "SapScanner API",
    status: "healthy",
    uptime: process.uptime(),
    timestamp: new Date().toISOString(),
  };
}
