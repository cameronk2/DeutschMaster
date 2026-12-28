import { defineConfig } from 'vite';import react from '@vitejs/plugin-react';
export default defineConfig({base:'./',define:{__BUILT__:JSON.stringify(new Date().toISOString())},plugins:[react()],build:{target:'safari16',assetsInlineLimit:0}});
