import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { quoteApiPlugin } from './server/quoteApi.js';

// Vite 개발 서버 설정
export default defineConfig({
  // GitHub Pages처럼 하위 주소에 배포해도 파일을 잘 찾도록 상대 경로를 사용합니다.
  base: './',
  // React(JSX) 지원 플러그인과 GPT 명언 생성 서버 기능
  plugins: [react(), quoteApiPlugin()],
  server: {
    // 개발 서버 포트를 5173으로 고정합니다. (http://localhost:5173)
    port: 5173,
    // 5173 포트가 이미 사용 중이면 다른 포트로 바꾸지 않고 오류를 알려 줍니다.
    strictPort: true,
  },
  preview: {
    port: 5173,
    strictPort: true,
  },
});
