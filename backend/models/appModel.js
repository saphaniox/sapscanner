export function getAppInfo() {
  return {
    name: "SapScanner",
    version: process.env["npm_package_version"] ?? "0.0.0",
    frontend: {
      framework: "React",
      architecture: "MVC",
    },
    backend: {
      runtime: "Node.js",
      framework: "Express",
      architecture: "MVC",
    },
    environment: process.env["NODE_ENV"] ?? "development",
  };
}
