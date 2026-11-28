import { defineConfig, minimal2023Preset } from '@vite-pwa/assets-generator/config';

// The logo already has a full-bleed background, so icons use no extra padding
// (iOS rounds the corners itself). The rings sit inside the maskable safe zone.
export default defineConfig({
  headLinkOptions: { preset: '2023' },
  preset: {
    ...minimal2023Preset,
    transparent: { ...minimal2023Preset.transparent, padding: 0 },
    maskable: { ...minimal2023Preset.maskable, padding: 0 },
    apple: { ...minimal2023Preset.apple, padding: 0 },
  },
  images: ['public/logo.svg'],
});
