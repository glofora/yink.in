import React, { useState } from 'react';
import { Form, Head } from '@inertiajs/react';
import InputError from '@/components/input-error';
import PasswordInput from '@/components/password-input';
import PasswordStrengthIndicator, {
    PasswordMatchIndicator,
} from '@/components/password-strength-indicator';
import TextLink from '@/components/text-link';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Spinner } from '@/components/ui/spinner';
import { login } from '@/routes';
import { store } from '@/routes/register';
import GoogleAuthButton from '@/components/google-auth-button';
import { ArrowRight, Check } from 'lucide-react';

type Props = {
    passwordRules: string;
    googleEnabled?: boolean;
};

export default function Register({
    passwordRules,
    googleEnabled = true,
}: Props) {
    const [password, setPassword] = useState('');
    const [passwordConfirmation, setPasswordConfirmation] = useState('');

    return (
        <>
            <Head title="Create account" />

            {googleEnabled && (
                <GoogleAuthButton
                    label="Sign up with Google"
                    separator="Or sign up with email"
                />
            )}

            <Form
                {...store.form()}
                resetOnSuccess={['password', 'password_confirmation']}
                disableWhileProcessing
                className="flex flex-col gap-4"
            >
                {({ processing, errors }) => (
                    <>
                        <div className="grid gap-4">
                            <div className="grid gap-1.5">
                                <Label
                                    htmlFor="name"
                                    className="text-sm font-medium"
                                >
                                    Full name
                                </Label>
                                <Input
                                    id="name"
                                    type="text"
                                    required
                                    autoFocus
                                    tabIndex={1}
                                    autoComplete="name"
                                    name="name"
                                    placeholder="Your name"
                                    className="h-10 rounded-lg"
                                />
                                <InputError
                                    message={errors.name}
                                    className="mt-1"
                                />
                            </div>

                            <div className="grid gap-1.5">
                                <Label
                                    htmlFor="email"
                                    className="text-sm font-medium"
                                >
                                    Email address
                                </Label>
                                <Input
                                    id="email"
                                    type="email"
                                    required
                                    tabIndex={2}
                                    autoComplete="email"
                                    name="email"
                                    placeholder="name@company.com"
                                    className="h-10 rounded-lg"
                                />
                                <InputError message={errors.email} />
                            </div>

                            <div className="grid gap-1.5">
                                <Label
                                    htmlFor="password"
                                    className="text-sm font-medium"
                                >
                                    Password
                                </Label>
                                <PasswordInput
                                    id="password"
                                    required
                                    tabIndex={3}
                                    autoComplete="new-password"
                                    name="password"
                                    placeholder="At least 8 characters"
                                    passwordrules={passwordRules}
                                    className="h-10 rounded-lg"
                                    value={password}
                                    onChange={(e) =>
                                        setPassword(e.target.value)
                                    }
                                    onKeyUp={(e) =>
                                        setPassword(e.currentTarget.value)
                                    }
                                />
                                <PasswordStrengthIndicator
                                    password={password}
                                    minChars={8}
                                />
                                <InputError message={errors.password} />
                            </div>

                            <div className="grid gap-1.5">
                                <Label
                                    htmlFor="password_confirmation"
                                    className="text-sm font-medium"
                                >
                                    Confirm password
                                </Label>
                                <PasswordInput
                                    id="password_confirmation"
                                    required
                                    tabIndex={4}
                                    autoComplete="new-password"
                                    name="password_confirmation"
                                    placeholder="Re-enter password"
                                    passwordrules={passwordRules}
                                    className="h-10 rounded-lg"
                                    value={passwordConfirmation}
                                    onChange={(e) =>
                                        setPasswordConfirmation(e.target.value)
                                    }
                                    onKeyUp={(e) =>
                                        setPasswordConfirmation(
                                            e.currentTarget.value,
                                        )
                                    }
                                />
                                <PasswordMatchIndicator
                                    password={password}
                                    confirmation={passwordConfirmation}
                                />
                                <InputError
                                    message={errors.password_confirmation}
                                />
                            </div>

                            <Button
                                type="submit"
                                className="mt-2 flex h-10 w-full items-center justify-center gap-2 rounded-lg bg-[var(--brand)] font-medium text-white transition-colors duration-150 hover:bg-[var(--brand-hover)]"
                                tabIndex={5}
                                disabled={processing}
                                data-test="register-user-button"
                            >
                                {processing ? (
                                    <Spinner />
                                ) : (
                                    <>
                                        Create account
                                        <ArrowRight
                                            className="h-4 w-4"
                                            strokeWidth={1.5}
                                        />
                                    </>
                                )}
                            </Button>
                        </div>

                        <div className="pt-1 text-center text-xs text-muted-foreground">
                            Already have an account?{' '}
                            <TextLink
                                href={login()}
                                className="font-medium text-[var(--brand-ink)] hover:underline"
                                tabIndex={6}
                            >
                                Log in
                            </TextLink>
                        </div>
                    </>
                )}
            </Form>
        </>
    );
}

Register.layout = {
    title: 'Create your account',
    description:
        'Shorten URLs, generate QR codes, and track traffic without cookies',
};
