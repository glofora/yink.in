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
import GoogleAuthButton from '@/components/google-auth-button';
import { ArrowRight, Lock, Check, AlertCircle } from 'lucide-react';

type Props = {
    status?: string;
    canResetPassword: boolean;
    googleEnabled?: boolean;
};

export default function Login({
    status,
    canResetPassword,
    googleEnabled = true,
}: Props) {
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');

    const isEmailValid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);

    return (
        <>
            <Head title="Log in" />

            {googleEnabled && (
                <GoogleAuthButton
                    label="Continue with Google"
                    separator="Or continue with email"
                />
            )}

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
                                    className="h-10 rounded-lg"
                                    value={email}
                                    onChange={(e) => setEmail(e.target.value)}
                                    onKeyUp={(e) =>
                                        setEmail(e.currentTarget.value)
                                    }
                                />
                                {email.length > 0 && !isEmailValid && (
                                    <p className="flex items-center gap-1.5 pt-0.5 text-xs text-amber-600 dark:text-amber-400">
                                        <AlertCircle className="size-3.5 shrink-0" />
                                        <span>Enter a valid email address</span>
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
                                            className="text-xs text-[var(--brand-ink)] hover:underline"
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
                                    placeholder="Password"
                                    className="h-10 rounded-lg"
                                    value={password}
                                    onChange={(e) =>
                                        setPassword(e.target.value)
                                    }
                                    onKeyUp={(e) =>
                                        setPassword(e.currentTarget.value)
                                    }
                                />
                                {password.length > 0 && password.length < 8 && (
                                    <p className="flex items-center gap-1.5 pt-0.5 text-xs text-amber-600 dark:text-amber-400">
                                        <AlertCircle className="size-3.5 shrink-0" />
                                        <span className="tabular-nums">
                                            Minimum 8 characters (
                                            {password.length}/8)
                                        </span>
                                    </p>
                                )}
                                {password.length >= 8 && (
                                    <p className="flex items-center gap-1.5 pt-0.5 text-xs text-emerald-600 dark:text-emerald-400">
                                        <Check className="size-3.5 shrink-0" />
                                        <span>Minimum length met</span>
                                    </p>
                                )}
                                <InputError message={errors.password} />
                            </div>

                            <div className="flex items-center space-x-2.5">
                                <Checkbox
                                    id="remember"
                                    name="remember"
                                    tabIndex={3}
                                    className="rounded-sm border-input data-[state=checked]:border-[var(--brand)] data-[state=checked]:bg-[var(--brand)]"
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
                                className="mt-2 flex h-10 w-full items-center justify-center gap-2 rounded-lg bg-[var(--brand)] font-medium text-white transition-colors duration-150 hover:bg-[var(--brand-hover)]"
                                tabIndex={4}
                                disabled={processing}
                                data-test="login-button"
                            >
                                {processing ? (
                                    <Spinner />
                                ) : (
                                    <>
                                        Sign in
                                        <ArrowRight
                                            className="h-4 w-4"
                                            strokeWidth={1.5}
                                        />
                                    </>
                                )}
                            </Button>
                        </div>

                        <div className="pt-1 text-center text-xs text-muted-foreground">
                            No account yet?{' '}
                            <TextLink
                                href={register()}
                                className="font-medium text-[var(--brand-ink)] hover:underline"
                                tabIndex={5}
                            >
                                Create an account
                            </TextLink>
                        </div>
                    </>
                )}
            </Form>

            {status && (
                <div className="mt-4 rounded-lg border border-emerald-500/20 bg-emerald-500/10 p-3 text-center text-xs font-medium text-emerald-600 dark:text-emerald-400">
                    {status}
                </div>
            )}
        </>
    );
}

Login.layout = {
    title: 'Sign in to yink.in',
    description: 'Manage short links, QR codes, and website analytics',
};
