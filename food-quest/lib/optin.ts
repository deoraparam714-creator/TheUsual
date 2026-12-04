import { z } from 'zod';

/** Accepts 98450 12345, +91 98450-12345, 098450 12345 … and returns +919845012345, or null. */
export function normaliseIndianMobile(input: string): string | null {
  const digits = input.replace(/[\s\-().]/g, '');
  const m = digits.match(/^(?:\+?91|0)?([6-9]\d{9})$/);
  return m ? `+91${m[1]}` : null;
}

export const optinSchema = z.object({
  whatsapp: z
    .string()
    .max(30)
    .transform((s, ctx) => {
      const n = normaliseIndianMobile(s);
      if (!n) {
        ctx.addIssue({ code: 'custom', message: 'Enter a 10-digit Indian mobile number' });
        return z.NEVER;
      }
      return n;
    }),
  website: z.string().max(500).optional(),
});
