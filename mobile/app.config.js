// EXPO_BASE_URL lets the web build be hosted under a sub-path (e.g. /app on the Next.js site).
module.exports = ({ config }) => ({
  ...config,
  experiments: {
    ...config.experiments,
    ...(process.env.EXPO_BASE_URL ? { baseUrl: process.env.EXPO_BASE_URL } : {}),
  },
});
