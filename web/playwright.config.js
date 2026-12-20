import { defineConfig, devices } from '@playwright/test'

// Golden (screenshot) tests: every page is rendered and compared pixel by pixel
// against the approved images in tests/golden/__golden__.
// Update the images on purpose only: npm run test:golden:update
const PORT = 5175

export default defineConfig({
  testDir: 'tests/golden',
  snapshotPathTemplate: '{testDir}/__golden__/{projectName}/{arg}{ext}',
  fullyParallel: true,
  reporter: [['list'], ['html', { open: 'never', outputFolder: 'tests/report' }]],
  outputDir: 'tests/results',
  expect: {
    toHaveScreenshot: { animations: 'disabled', caret: 'hide', threshold: 0.02, maxDiffPixelRatio: 0.002, stylePath: 'tests/golden/screenshot.css' },
  },
  use: {
    baseURL: `http://localhost:${PORT}`,
    locale: 'th-TH',
    timezoneId: 'Asia/Bangkok',
    reducedMotion: 'reduce',
  },
  projects: [
    { name: 'desktop', use: { ...devices['Desktop Chrome'], viewport: { width: 1280, height: 800 } } },
    { name: 'mobile', use: { ...devices['Pixel 7'], viewport: { width: 375, height: 812 } } },
  ],
  webServer: {
    command: `npx vite --port ${PORT} --strictPort`,
    url: `http://localhost:${PORT}`,
    reuseExistingServer: false,
  },
})
