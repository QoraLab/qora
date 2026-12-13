/**
 * Where the site points outside itself.
 *
 * The app runs as its own Next project (apps/dapp), so its address is
 * configuration, not a route. Official channels are not announced yet: until
 * they are, every "elsewhere" link lands on the status page that says so,
 * rather than on a handle nobody owns.
 */
export const APP_URL = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3101";

const CHANNELS_PENDING = "/docs/status#channels";

export const LINKS = {
  github: process.env.NEXT_PUBLIC_GITHUB_URL ?? "https://github.com/QoraLab",
  x: process.env.NEXT_PUBLIC_X_URL ?? "https://x.com/qoradotsh",
  telegram: process.env.NEXT_PUBLIC_TELEGRAM_URL ?? CHANNELS_PENDING,
} as const;
