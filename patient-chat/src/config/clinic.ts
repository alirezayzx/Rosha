/** The only place for the clinic identity on this page. All colours come from Nobexa, never from the clinic. */
export const CLINIC = {
  name: import.meta.env.VITE_CLINIC_NAME || 'کلینیک نمونه',
  /** Optional logo URL. Empty: the header shows the name only, as in the approved design. */
  logo: import.meta.env.VITE_CLINIC_LOGO || '',
};
