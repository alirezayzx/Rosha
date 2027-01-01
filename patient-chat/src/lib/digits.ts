const FA = '۰۱۲۳۴۵۶۷۸۹';

/** Persian digits for display. */
export const toFa = (v: string | number) => String(v).replace(/[0-9]/g, (d) => FA[+d]);

/** Persian and Arabic-Indic digits to Latin. Every value that goes to the API passes here. */
export const toLatin = (v: string) =>
  v.replace(/[۰-۹]/g, (d) => String(d.charCodeAt(0) - 0x06f0)).replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x0660));

export const onlyDigits = (v: string) => toLatin(v).replace(/\D/g, '');

export const mmss = (sec: number) => {
  const s = Math.max(0, Math.floor(sec));
  return toFa(`${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`);
};

export const toman = (n: number) => `${toFa(n.toLocaleString('en-US').replace(/,/g, '٬'))} تومان`;
