/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_ASSISTANT_API_URL?: string;
  readonly VITE_WHATSAPP_NUMBER?: string;
  readonly VITE_BUSINESS_PHONE?: string;
  readonly VITE_BUSINESS_EMAIL?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
