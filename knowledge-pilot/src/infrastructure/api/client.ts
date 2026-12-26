// src/infrastructure/api/client.ts
// Single axios instance used by every API function.
//
// SECURITY (JWT cookie auth):
// - withCredentials=true makes the browser send/receive HttpOnly auth cookies.
// - We DO NOT store JWT in localStorage (reduces XSS token theft risk).
// - Backend CORS must allow credentials and explicit origins for this to work.
//
// BACKWARD COMPATIBILITY (project migration):
// - If VITE_API_KEY is set, we also send X-API-Key so old local flows still work
//   while backend supports legacy fallback. Once fully migrated, remove it.
import axios from "axios";
import { setupInterceptors } from "./interceptors";

export const apiClient = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL,
  withCredentials: true, // required for cookie-based JWT auth
  headers: {
    ...(import.meta.env.VITE_API_KEY
      ? { "X-API-Key": import.meta.env.VITE_API_KEY }
      : {}),
  },
});

// Attach global response handling (401 -> login redirect).
setupInterceptors(apiClient);
