'use client';

import { useRouter } from 'next/navigation';
import React, { useEffect, useState } from 'react';

import { useAuthStore } from '@/stores/auth-store';

interface AuthGuardProps {
  children: React.ReactNode;
  requireAuth?: boolean;
}

export function AuthGuard({ children, requireAuth = true }: AuthGuardProps) {
  const router = useRouter();
  const { isAuthenticated, isLoading, refreshTokens, setLoading } =
    useAuthStore();
  const [isInitialized, setIsInitialized] = useState(false);

  useEffect(() => {
    const initializeAuth = async () => {
      setLoading(true);

      if (!isAuthenticated()) {
        // 토큰이 없으면 리프레시 시도
        const refreshSuccess = await refreshTokens();

        if (!refreshSuccess && requireAuth) {
          // 리프레시도 실패하고 인증이 필요한 페이지면 로그인으로 이동
          router.push('/signin');
          return;
        }
      }

      setIsInitialized(true);
      setLoading(false);
    };

    initializeAuth();
  }, [isAuthenticated, refreshTokens, requireAuth, router, setLoading]);

  // 로딩 중이거나 초기화되지 않았으면 로딩 표시
  if (!isInitialized || isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <div className="text-center">
          <div className="mx-auto mb-2 h-8 w-8 animate-spin rounded-full border-4 border-gray-300 border-t-blue-600" />
          <p>로딩 중...</p>
          {requireAuth && (
            <p className="mt-2 text-sm text-gray-600">
              로그인이 필요한 페이지입니다.
            </p>
          )}
        </div>
      </div>
    );
  }

  // 인증이 필요한 페이지인데 인증되지 않았으면 접근 거부
  if (requireAuth && !isAuthenticated()) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <div className="text-center">
          <h2 className="mb-2 text-xl font-bold">접근 권한이 없습니다</h2>
          <p className="mb-4 text-gray-600">로그인이 필요한 페이지입니다.</p>
          <button
            onClick={() => router.push('/signin')}
            className="rounded bg-blue-500 px-4 py-2 text-white hover:bg-blue-600"
          >
            로그인하러 가기
          </button>
        </div>
      </div>
    );
  }

  return <>{children}</>;
}
