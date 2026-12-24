const PLACEHOLDER = /REPLACE|example\.com|localhost/i;

// EXPO_BASE_URL lets the web build be hosted under a sub-path (e.g. /app on the Next.js site).
module.exports = ({ config }) => {
  // A store build with no real server address would ship an app that cannot reach its backend.
  if (process.env.EAS_BUILD_PROFILE === "production") {
    const api = process.env.EXPO_PUBLIC_API_URL ?? "";
    if (!api.startsWith("https://") || PLACEHOLDER.test(api)) {
      throw new Error(
        `EXPO_PUBLIC_API_URL must be the production https address for the production profile (got "${api}"). Set it in eas.json or EAS environment variables.`
      );
    }
  }

  return {
    ...config,
    experiments: {
      ...config.experiments,
      ...(process.env.EXPO_BASE_URL ? { baseUrl: process.env.EXPO_BASE_URL } : {}),
    },
  };
};
