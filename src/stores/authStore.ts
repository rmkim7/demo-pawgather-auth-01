'use client';

import { useEffect } from 'react';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

interface User {
  userId: string;
  email: string;
  nickname: string;
  userImg?: string | null;
  provider?: string;
}

interface TokenData {
  accessToken: string;
  refreshToken: string;
}

interface AuthState {
  user: User | null;
  accessToken: string | null;
  refreshToken: string | null;
  isLoading: boolean;

  // Actions
  login: (userData: User, tokens: TokenData) => void;
  logout: () => void;
  updateTokens: (tokens: TokenData) => void;
  refreshTokens: () => Promise<boolean>;
  isAuthenticated: () => boolean;
  setLoading: (loading: boolean) => void;
}

// Zustand 스토어 생성
export const useAuthStore = create<AuthState>()(
  persist(
    (set, get) => ({
      user: null,
      accessToken: null,
      refreshToken: null,
      isLoading: false,

      // 로그인 성공 시 사용자 정보와 토큰을 스토어에 저장
      login: (userData, tokens) => {
        set({
          user: userData,
          accessToken: tokens.accessToken,
          refreshToken: tokens.refreshToken,
          isLoading: false,
        });
      },

      // 로그아웃 시 모든 상태 초기화 및 쿠키 삭제
      logout: () => {
        set({
          user: null,
          accessToken: null,
          refreshToken: null,
          isLoading: false,
        });

        // 브라우저 환경에서만 로컬스토리지 정리
        if (typeof localStorage !== 'undefined') {
          localStorage.removeItem('auth-storage');
        }
      },

      // 토큰만 업데이트 (리프레시 시 사용)
      updateTokens: (tokens) => {
        set({
          accessToken: tokens.accessToken,
        });
      },

      // 토큰 갱신 함수 - 백엔드 API와 동일한 엔드포인트 사용
      refreshTokens: async () => {
        try {
          const response = await fetch('/api/v1/refresh', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
            },
            credentials: 'include', // 쿠키 포함
          });

          if (response.ok) {
            const newTokens = await response.json();

            const oldToken = get().accessToken;

            console.log(
              '🔥 서버 토큰 수신:',
              newTokens.accessToken?.substring(0, 50)
            );

            // Zustand 상태 업데이트
            set({
              accessToken: newTokens.accessToken,
            });

            // 강제 localStorage 직접 업데이트 (persist 우회)
            if (typeof localStorage !== 'undefined') {
              try {
                const storageKey = 'auth-storage';
                const currentStorage = JSON.parse(
                  localStorage.getItem(storageKey) || '{}'
                );

                // 기존 구조 유지하면서 accessToken만 업데이트
                const updatedStorage = {
                  ...currentStorage,
                  state: {
                    ...currentStorage.state,
                    accessToken: newTokens.accessToken,
                  },
                };

                localStorage.setItem(
                  storageKey,
                  JSON.stringify(updatedStorage)
                );
                console.log('🔥 강제 localStorage 업데이트 완료');

                // 즉시 검증
                const verifyStorage = JSON.parse(
                  localStorage.getItem(storageKey) || '{}'
                );
                const verifyToken = verifyStorage.state?.accessToken;
                const verifySignature = verifyToken
                  ? verifyToken.split('.')[2]
                  : null;

                console.log('🔥 검증 결과:', {
                  업데이트됨:
                    verifyToken === newTokens.accessToken ? '✅' : '❌',
                  서버토큰: newTokens.accessToken?.substring(0, 30),
                  로컬토큰: verifyToken?.substring(0, 30),
                  서버서명: newTokens.accessToken
                    ?.split('.')[2]
                    ?.substring(0, 20),
                  로컬서명: verifySignature?.substring(0, 20),
                });
              } catch (storageError) {
                console.error(
                  '🔥 localStorage 직접 업데이트 실패:',
                  storageError
                );
              }
            }

            console.log('🟢 토큰 갱신 성공:', {
              oldToken: oldToken?.substring(0, 50),
              newToken: newTokens.accessToken?.substring(0, 50),
              changed: oldToken !== newTokens.accessToken,
            });
            return true;
          } else {
            // 리프레시 실패 시 로그아웃
            console.log('토큰 갱신 실패, 로그아웃 처리');
            get().logout();
            return false;
          }
        } catch (error) {
          console.error('Token refresh failed:', error);
          get().logout();
          return false;
        }
      },

      // 인증 상태 확인
      isAuthenticated: () => {
        const { accessToken, user } = get();
        return !!(accessToken && user);
      },

      setLoading: (loading) => set({ isLoading: loading }),
    }),
    {
      name: 'auth-storage', // 로컬스토리지 키명
      storage: createJSONStorage(() => {
        // SSR 환경 대응 - localStorage가 없으면 더미 스토리지 반환
        if (typeof localStorage === 'undefined') {
          return {
            getItem: () => null,
            setItem: () => {},
            removeItem: () => {},
          };
        }
        return localStorage;
      }),
      partialize: (state) => ({
        user: state.user,
        accessToken: state.accessToken,
      }),
    }
  )
);

// 자동 토큰 갱신 훅
export function useTokenRefresh() {
  const refreshTokens = useAuthStore((state) => state.refreshTokens);

  useEffect(() => {
    // 7분마다 토큰 갱신 시도
    const interval = setInterval(
      async () => {
        await refreshTokens();
      },
      7 * 60 * 1000
    );

    return () => clearInterval(interval);
  }, [refreshTokens]);
}

// TEST - 개발 환경에서만 글로벌 접근 허용
// if (typeof window !== 'undefined' && process.env.NODE_ENV === 'development') {
//   (window as any).useAuthStore = useAuthStore;
//   console.log('🔥 개발 모드: useAuthStore가 window에 노출되었습니다.');
// }
