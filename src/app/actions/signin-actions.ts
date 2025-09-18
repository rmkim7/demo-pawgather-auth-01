'use server';

import { redirect } from 'next/navigation';
import { z } from 'zod';

import { loginSchema } from '@/lib/validations/schemas';

export type SigninState = {
  error?: string;
  success?: boolean;
  userData?: {
    userId: string;
    email: string;
    nickname: string;
    userImg?: string | null;
  };
} | null;

export async function signinAction(
  prevState: SigninState,
  formData: FormData
): Promise<SigninState> {
  try {
    // 입력 검증
    const validationResult = loginSchema.safeParse({
      email: formData.get('email'),
      password: formData.get('password'),
    });

    if (!validationResult.success) {
      const flattenErrors = z.flattenError(validationResult.error);
      const firstErrorMessage =
        flattenErrors.fieldErrors.email?.[0] ||
        flattenErrors.fieldErrors.password?.[0] ||
        '입력 정보를 확인해주세요.';

      return {
        error: firstErrorMessage,
      };
    }

    const { email, password } = validationResult.data;

    // 로그인 시도
    const response = await fetch(
      `${process.env.NEXT_PUBLIC_BASE_URL}/account`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      }
    );

    if (!response.ok) {
      const errorData = await response.json();
      return {
        error: errorData.message || '로그인에 실패했습니다.',
      };
    }

    const userData = await response.json();
    return {
      success: true,
      userData,
    };
  } catch (error) {
    console.error('Signin action error:', error);
    return {
      error: '로그인에 실패했습니다. 이메일과 비밀번호를 확인해주세요.',
    };
  }
}

export async function oauthSigninAction(
  provider: 'google' | 'naver'
): Promise<void> {
  redirect(`/api/v1/account/oauth/${provider}`);
}
