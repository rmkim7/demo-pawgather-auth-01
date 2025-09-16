import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  // OAuth 도메인을 개발 모드에서 허용
  allowedDevOrigins: [
    'accounts.google.com',
    '*.google.com',
    'nid.naver.com',
    '*.naver.com',
  ],

  // 실험적 기능으로 서버 액션에도 허용 도메인 설정
  experimental: {
    serverActions: {
      allowedOrigins: [
        'localhost:3000',
        'accounts.google.com',
        '*.google.com',
        'nid.naver.com',
        '*.naver.com',
      ],
    },
  },

  // CORS 헤더 설정 (선택사항)
  async headers() {
    return [
      {
        source: '/api/auth/:path*',
        headers: [
          {
            key: 'Access-Control-Allow-Origin',
            value: 'https://accounts.google.com',
          },
          {
            key: 'Access-Control-Allow-Methods',
            value: 'GET, POST, PUT, DELETE, OPTIONS',
          },
          {
            key: 'Access-Control-Allow-Headers',
            value: 'Content-Type, Authorization',
          },
        ],
      },
    ];
  },
};

export default nextConfig;
