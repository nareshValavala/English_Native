import axios from "axios";

const apiBaseUrl = import.meta.env.VITE_API_BASE_URL ?? "http://localhost:8000";

export const apiClient = axios.create({
  baseURL: `${apiBaseUrl}/api`,
});

/** Base URL for static reference assets (e.g. sagittal diagrams) served
 * directly from the backend, outside the axios JSON API client. */
export const apiAssetBaseUrl = `${apiBaseUrl}/api`;

export default apiClient;
