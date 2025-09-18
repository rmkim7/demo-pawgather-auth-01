'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import React, { useCallback, useEffect, useRef } from 'react';
import { useActionState } from 'react';
import { useForm } from 'react-hook-form';

import { checkEmailAction } from '@/app/actions/auth-actions';
import { type EmailFormData, emailSchema } from '@/lib/validations/schemas';
import { Button } from '@/shared/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/shared/components/ui/card';
import { Input } from '@/shared/components/ui/input';
import { Label } from '@/shared/components/ui/label';

interface DuplicateEmailCheckProps {
  onEmailValidated: (email: string) => void;
}

export function DuplicateEmailCheck({
  onEmailValidated,
}: DuplicateEmailCheckProps) {
  const form = useForm<EmailFormData>({
    resolver: zodResolver(emailSchema),
    mode: 'onChange',
    defaultValues: { email: '' },
  });

  const [serverState, formAction, isPending] = useActionState(
    checkEmailAction,
    undefined
  );

  // 마지막으로 서버 검증에 사용된 이메일 추적
  const lastCheckedEmailRef = useRef<string>('');

  // 현재 입력 중인 이메일
  const currentEmail = form.watch('email');

  // 서버 상태와 현재 입력이 다른지 확인
  const isInputChanged = currentEmail !== lastCheckedEmailRef.current;

  // 서버 상태 업데이트 시 체크된 이메일 저장
  useEffect(() => {
    if (serverState && (serverState.success || serverState.errors)) {
      // 서버 응답이 왔을 때의 이메일을 저장
      lastCheckedEmailRef.current = form.getValues('email');
      // console.log('🔄 서버 검증 완료:', lastCheckedEmailRef.current);
    }
  }, [serverState, form]);

  // 이메일 입력 변경 시 처리
  const handleEmailChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const value = e.target.value;

      // React Hook Form의 onChange 호출
      form.setValue('email', value, {
        shouldValidate: true, // 실시간 검증 트리거
        shouldDirty: true,
      });

      // console.log(
      //   '📝 이메일 입력 변경:',
      //   value,
      //   '이전 체크:',
      //   lastCheckedEmailRef.current
      // );
    },
    [form]
  );

  // 이메일 검증 성공 시 처리
  useEffect(() => {
    if (serverState?.success) {
      const email = form.getValues('email');
      onEmailValidated(email);
    }
  }, [serverState?.success, form, onEmailValidated]);

  return (
    <Card className="w-full max-w-md">
      <CardHeader className="text-center">
        <CardTitle className="text-lg">이메일 확인</CardTitle>
        <CardDescription className="leading-relaxed">
          회원가입에 사용할 이메일 주소를 입력하고
          <br />
          중복 확인을 해주세요.
        </CardDescription>
      </CardHeader>

      <CardContent>
        <form action={formAction} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="email">이메일 주소</Label>
            <Input
              {...form.register('email')}
              onChange={handleEmailChange}
              id="email"
              type="email"
              placeholder="이메일을 입력하세요"
              disabled={isPending}
            />

            {/* 클라이언트 검증 에러 (최우선 표시) */}
            {form.formState.errors.email && (
              <p className="text-sm text-red-600">
                {form.formState.errors.email.message}
              </p>
            )}

            {/* 서버 에러 - 입력이 변경되면 숨김 */}
            {serverState?.errors?.email &&
              !form.formState.errors.email &&
              !isInputChanged && (
                <p className="text-sm text-red-600">
                  {serverState.errors.email[0]}
                </p>
              )}

            {/* 일반 서버 에러 - 입력이 변경되면 숨김 */}
            {serverState?.message &&
              !serverState?.success &&
              !form.formState.errors.email &&
              !isInputChanged && (
                <p className="text-sm text-red-600">{serverState.message}</p>
              )}
          </div>

          <Button
            type="submit"
            className="w-full"
            disabled={
              !form.formState.isValid ||
              isPending ||
              !currentEmail ||
              !!form.formState.errors.email
            }
          >
            {isPending ? '확인 중...' : '이메일 중복 확인'}
          </Button>
        </form>

        {/* 로그인 페이지 링크 */}
        <div className="mt-6 text-center">
          <p className="text-sm text-gray-600">
            이미 계정이 있으신가요?{' '}
            <a
              href="/signin"
              className="text-blue-600 underline hover:text-blue-800"
            >
              로그인하기
            </a>
          </p>
        </div>
      </CardContent>
    </Card>
  );
}
