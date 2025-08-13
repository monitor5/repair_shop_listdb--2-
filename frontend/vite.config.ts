import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    host: '0.0.0.0', // 모든 IP에서 접속 허용
    port: 5173,      // 명시적 포트 설정
    strictPort: true, // 포트가 사용 중이면 종료
  },
})
