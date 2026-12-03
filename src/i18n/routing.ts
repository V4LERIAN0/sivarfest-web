import { defineRouting } from "next-intl/routing";

export const routing = defineRouting({
  locales: ["en", "es"],
  defaultLocale: "es",
  localePrefix: "always",
  localeCookie: { name: "LIFTMAS_LOCALE", path: "/liftmas" },
  localeDetection: false,
});

export type AppLocale = (typeof routing.locales)[number];

export const internalDefaultLocale: AppLocale = "es";