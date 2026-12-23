import {defineConfig} from 'vitest/config';
import {fileURLToPath} from 'node:url';
export default defineConfig({resolve:{alias:{'virtual:pwa-register/react':fileURLToPath(new URL('./src/tests/doubles/pwa.ts',import.meta.url))}},test:{environment:'node',setupFiles:['./src/tests/setup.ts'],include:['src/**/*.test.{ts,tsx}']}});
