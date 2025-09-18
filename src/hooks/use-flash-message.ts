'use client';

import { useEffect } from 'react';
import { toast } from 'sonner';

import type { FlashMessage } from '@/lib/types/flash';

/**
 * Flash Cookie에서 메시지를 읽어 Sonner 토스트로 표시하는 훅
 *
 * 기능:
 * - 컴포넌트 마운트 시 자동으로 flash-message 쿠키 확인
 * - 메시지 타입에 따른 적절한 토스트 표시
 * - 표시 후 쿠키 자동 삭제 (중복 표시 방지)
 */
export function useFlashMessage() {
  useEffect(() => {
    // 쿠키에서 flash-message 찾기
    const flashMessage = document.cookie
      .split('; ')
      .find((row) => row.startsWith('flash-message='))
      ?.split('=')[1];

    if (flashMessage) {
      try {
        // JSON 파싱하여 메시지 객체 추출
        const message: FlashMessage = JSON.parse(
          decodeURIComponent(flashMessage)
        );

        // 메시지 타입에 따라 적절한 토스트 표시
        switch (message.type) {
          case 'success':
            toast.success(message.message, {
              description: message.description,
            });
            break;
          case 'error':
            toast.error(message.message, {
              description: message.description,
            });
            break;
          case 'warning':
            toast.warning(message.message, {
              description: message.description,
            });
            break;
          case 'info':
            toast.info(message.message, {
              description: message.description,
            });
            break;
          default:
            toast(message.message, {
              description: message.description,
            }); // 기본 토스트
        }

        // 메시지 표시 후 쿠키 삭제 (한 번만 표시하기 위해)
        document.cookie =
          'flash-message=; expires=Thu, 01 Jan 1970 00:00:00 UTC; path=/;';
      } catch (error) {
        console.error('Flash message parsing error:', error);
      }
    }
  }, []);
}
