import bcrypt from 'bcryptjs';
import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';

import { supabaseBackend } from '@/lib/utils/supabase-backend';
import { loginSchema } from '@/lib/validations/schemas';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();

    // 로그인 스키마로 검증
    const validationResult = loginSchema.safeParse({
      email: body.email,
      password: body.password,
    });

    if (!validationResult.success) {
      const flattenErrors = z.flattenError(validationResult.error);
      const firstErrorMessage =
        flattenErrors.fieldErrors.email?.[0] ||
        flattenErrors.fieldErrors.password?.[0] ||
        '입력 정보를 확인해주세요.';

      return NextResponse.json(
        {
          status: 400,
          message: firstErrorMessage,
          errorCode: 'VALIDATION_ERROR',
        },
        { status: 400 }
      );
    }

    const { email, password } = validationResult.data;

    // 사용자 조회
    const { data: user, error: userError } = await supabaseBackend
      .from('users')
      .select('*')
      .eq('email', email)
      .eq('status', 'active')
      .single();

    if (userError || !user) {
      return NextResponse.json(
        {
          status: 401,
          message: '이메일 또는 비밀번호가 올바르지 않습니다.',
          errorCode: 'INVALID_CREDENTIALS',
        },
        { status: 401 }
      );
    }

    // 비밀번호 검증
    const isValidPassword = await bcrypt.compare(password, user.password);

    if (!isValidPassword) {
      return NextResponse.json(
        {
          status: 401,
          message: '이메일 또는 비밀번호가 올바르지 않습니다.',
          errorCode: 'INVALID_CREDENTIALS',
        },
        { status: 401 }
      );
    }

    // 로그인 성공
    return NextResponse.json({
      userId: user.id,
      nickname: user.nick_name,
      userImg: user.profile_image || null,
    });
  } catch (error) {
    console.error('Login error:', error);
    return NextResponse.json(
      {
        status: 500,
        message: '서버 오류가 발생했습니다.',
        errorCode: 'INTERNAL_SERVER_ERROR',
      },
      { status: 500 }
    );
  }
}
