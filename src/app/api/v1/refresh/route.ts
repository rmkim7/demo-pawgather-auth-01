// app/api/v1/refresh/route.ts
import { NextRequest, NextResponse } from 'next/server';

import {
  generateAccessToken,
  generateRefreshToken,
  verifyToken,
} from '@/lib/utils/jwt';

export async function POST(request: NextRequest) {
  try {
    // 쿠키에서 리프레시 토큰 가져오기 (보안상 더 안전)
    const refreshToken =
      request.cookies.get('refresh-token')?.value ||
      request.headers.get('authorization')?.replace('Bearer ', '');

    if (!refreshToken) {
      return NextResponse.json(
        {
          status: 401,
          code: 'INVALID_BEARER',
          message: '다시 로그인을 진행해주세요.',
        },
        { status: 401 }
      );
    }

    // 리프레시 토큰 검증
    const payload = verifyToken(refreshToken, 'refresh');
    if (!payload) {
      return NextResponse.json(
        {
          status: 401,
          code: 'EXPIRED_VALIDITY_REFRESH_TOKEN',
          message: '다시 로그인을 진행해주세요.',
        },
        { status: 401 }
      );
    }

    // 새로운 토큰 쌍 생성
    const tokenPayload = {
      userId: payload.userId,
      email: payload.email,
      provider: payload.provider,
    };

    // TEST - 고유성 보장을 위한 작은 지연 추가
    // await new Promise((resolve) => setTimeout(resolve, 1));

    const newAccessToken = generateAccessToken(tokenPayload);
    const newRefreshToken = generateRefreshToken(tokenPayload);

    // 새로운 리프레시 토큰을 쿠키에 설정
    const response = NextResponse.json({
      accessToken: newAccessToken,
    });

    response.cookies.set('refresh-token', newRefreshToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict',
      maxAge: 7 * 24 * 60 * 60, // 7일
      path: '/',
    });

    return response;
  } catch (error) {
    console.error('Token refresh error:', error);
    return NextResponse.json(
      {
        status: 500,
        code: 'INTERNAL_SERVER_ERROR',
        message: '서버 오류가 발생했습니다.',
      },
      { status: 500 }
    );
  }
}
