/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_MOCK_LATENCY_MS?: string;
  readonly VITE_MOCK_FAILURE_RATE?: string;
  readonly VITE_LIVE_INTERVAL_MS?: string;
}
