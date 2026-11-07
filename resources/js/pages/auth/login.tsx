import React, { useState } from 'react';
import { Form, Head } from '@inertiajs/react';
import InputError from '@/components/input-error';
import PasswordInput from '@/components/password-input';
import TextLink from '@/components/text-link';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Spinner } from '@/components/ui/spinner';
import { register } from '@/routes';
import { store } from '@/routes/login';
import { request } from '@/routes/password';
import PasskeyVerify from '@/components/passkey-verify';
import { ArrowRight, Lock, Check, AlertCircle } from 'lucide-react';

type Props = {
    status?: string;
    canResetPassword: boolean;
};

export default function Login({ status, canResetPassword }: Props) {
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');

    const isEmailValid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);

    return (
        <>
            <Head title="Log in" />

            <PasskeyVerify />

            <Form
                {...store.form()}
                resetOnSuccess={['password']}
                className="flex flex-col gap-5"
            >
                {({ processing, errors }) => (
                    <>
                        <div className="grid gap-5">
                            <div className="grid gap-2">
                                <Label
                                    htmlFor="email"
                                    className="text-sm font-medium"
                                >
                                    Email address
                                </Label>
                                <Input
                                    id="email"
                                    type="email"
                                    name="email"
                                    required
                                    autoFocus
                                    tabIndex={1}
                                    autoComplete="email"
                                    placeholder="name@company.com"
                                    className="h-11 rounded-xl"
                                    value={email}
                                    onChange={(e) => setEmail(e.target.value)}
                                    onKeyUp={(e) =>
                                        setEmail(e.currentTarget.value)
                                    }
                                />
                                {email.length > 0 && !isEmailValid && (
                                    <p className="flex items-center gap-1.5 pt-0.5 text-[11px] text-amber-600 dark:text-amber-400">
                                        <AlertCircle className="size-3.5 shrink-0" />
                                        <span>
                                            Please enter a valid email address
                                            (e.g. name@domain.com)
                                        </span>
                                    </p>
                                )}
                                <InputError message={errors.email} />
                            </div>

                            <div className="grid gap-2">
                                <div className="flex items-center justify-between">
                                    <Label
                                        htmlFor="password"
                                        className="text-sm font-medium"
                                    >
                                        Password
                                    </Label>
                                    {canResetPassword && (
                                        <TextLink
                                            href={request()}
                                            className="text-xs text-indigo-600 hover:underline dark:text-indigo-400"
                                            tabIndex={5}
                                        >
                                            Forgot password?
                                        </TextLink>
                                    )}
                                </div>
                                <PasswordInput
                                    id="password"
                                    name="password"
                                    required
                                    tabIndex={2}
                                    autoComplete="current-password"
                                    placeholder="Enter your password"
                                    className="h-11 rounded-xl"
                                    value={password}
                                    onChange={(e) =>
                                        setPassword(e.target.value)
                                    }
                                    onKeyUp={(e) =>
                                        setPassword(e.currentTarget.value)
                                    }
                                />
                                {password.length > 0 && password.length < 8 && (
                                    <p className="flex items-center gap-1.5 pt-0.5 text-[11px] text-amber-600 dark:text-amber-400">
                                        <AlertCircle className="size-3.5 shrink-0" />
                                        <span>
                                            Minimum 8 characters required (
                                            {password.length}/8 entered)
                                        </span>
                                    </p>
                                )}
                                {password.length >= 8 && (
                                    <p className="flex items-center gap-1.5 pt-0.5 text-[11px] text-emerald-600 dark:text-emerald-400">
                                        <Check className="size-3.5 shrink-0" />
                                        <span>
                                            Password length requirement met
                                        </span>
                                    </p>
                                )}
                                <InputError message={errors.password} />
                            </div>

                            <div className="flex items-center space-x-2.5">
                                <Checkbox
                                    id="remember"
                                    name="remember"
                                    tabIndex={3}
                                    className="rounded-md border-input data-[state=checked]:border-indigo-600 data-[state=checked]:bg-indigo-600"
                                />
                                <Label
                                    htmlFor="remember"
                                    className="cursor-pointer text-xs font-normal text-muted-foreground select-none"
                                >
                                    Remember me for 30 days
                                </Label>
                            </div>

                            <Button
                                type="submit"
                                className="mt-2 flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 font-semibold text-white shadow-md shadow-indigo-500/20 transition-all hover:bg-indigo-700"
                                tabIndex={4}
                                disabled={processing}
                                data-test="login-button"
                            >
                                {processing ? (
                                    <Spinner />
                                ) : (
                                    <>
                                        Sign in to yink.in
                                        <ArrowRight className="h-4 w-4" />
                                    </>
                                )}
                            </Button>
                        </div>

                        <div className="pt-1 text-center text-xs text-muted-foreground">
                            Don't have an account?{' '}
                            <TextLink
                                href={register()}
                                className="font-semibold text-indigo-600 hover:underline dark:text-indigo-400"
                                tabIndex={5}
                            >
                                Sign up for free
                            </TextLink>
                        </div>
                    </>
                )}
            </Form>

            {status && (
                <div className="mt-4 rounded-xl border border-emerald-500/20 bg-emerald-500/10 p-3 text-center text-xs font-medium text-emerald-600 dark:text-emerald-400">
                    {status}
                </div>
            )}
        </>
    );
}

Login.layout = {
    title: 'Welcome back',
    description:
        'Log in to manage your short links and access detailed analytics',
};
