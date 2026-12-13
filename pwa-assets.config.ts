import { defineConfig, minimal2023Preset } from '@vite-pwa/assets-generator/config';

// The logo (drawn by scripts/generate-logo.ts) is a full-bleed night scene, so the
// icons use no extra padding (iOS rounds the corners itself). The rabbit sits inside
// the maskable safe zone; Android may crop the outer edges of the pines.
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
