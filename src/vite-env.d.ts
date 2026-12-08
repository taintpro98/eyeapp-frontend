/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_BACKEND_URL?: string;
  readonly VITE_ORDERS_PAGE_SIZE?: string;
  readonly VITE_GOOGLE_CLIENT_ID?: string;
  readonly VITE_FACEBOOK_APP_ID?: string;
  /** Survey link shown at the bottom of the sidebar; unset = no survey button. */
  readonly VITE_SURVEY_LINK?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
