/// <reference types="vite/client" />
interface ImportMetaEnv {
  /** 'demo' loads sample data. Any other value uses the Nobexa adapter. */
  readonly VITE_ROSHA_API?: string;
  readonly VITE_CLINIC_NAME?: string;
  readonly VITE_CLINIC_LOGO?: string;
}
