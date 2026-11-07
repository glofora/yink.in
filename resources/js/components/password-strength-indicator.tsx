import React from 'react';
import { Check, XCircle, ShieldCheck } from 'lucide-react';
import { cn } from '@/lib/utils';

interface PasswordStrengthIndicatorProps {
    password?: string;
    confirmation?: string;
    showConfirmation?: boolean;
    minChars?: number;
    className?: string;
}

export function evaluatePassword(password: string, minChars = 8) {
    const hasMinLength = password.length >= minChars;
    const hasStrongLength = password.length >= 12;
    const hasUpper = /[A-Z]/.test(password);
    const hasLower = /[a-z]/.test(password);
    const hasNumber = /[0-9]/.test(password);
    const hasSpecial = /[^A-Za-z0-9]/.test(password);

    let score = 0;
    if (hasMinLength) score++;
    if (hasUpper) score++;
    if (hasLower) score++;
    if (hasNumber) score++;
    if (hasSpecial) score++;

    let label = 'Too Short';
    let colorClass = 'bg-rose-500';
    let textColorClass = 'text-rose-600 dark:text-rose-400';

    if (score === 0 || password.length === 0) {
        label = 'Empty';
        colorClass = 'bg-muted';
        textColorClass = 'text-muted-foreground';
    } else if (score <= 2) {
        label = 'Weak';
        colorClass = 'bg-rose-500';
        textColorClass = 'text-rose-600 dark:text-rose-400';
    } else if (score === 3) {
        label = 'Fair';
        colorClass = 'bg-amber-500';
        textColorClass = 'text-amber-600 dark:text-amber-400';
    } else if (score === 4) {
        label = 'Good';
        colorClass = 'bg-indigo-600 dark:bg-indigo-400';
        textColorClass = 'text-indigo-600 dark:text-indigo-400';
    } else {
        label = 'Strong';
        colorClass = 'bg-emerald-500';
        textColorClass = 'text-emerald-600 dark:text-emerald-400';
    }

    const isValid =
        hasMinLength && hasUpper && hasLower && hasNumber && hasSpecial;

    return {
        hasMinLength,
        hasStrongLength,
        hasUpper,
        hasLower,
        hasNumber,
        hasSpecial,
        score,
        label,
        colorClass,
        textColorClass,
        isValid,
    };
}

export function PasswordMatchIndicator({
    password = '',
    confirmation = '',
    className,
}: {
    password?: string;
    confirmation?: string;
    className?: string;
}) {
    if (!confirmation || confirmation.length === 0) {
        return null;
    }

    const matches = password.length > 0 && password === confirmation;

    return (
        <div className={cn('pt-1', className)}>
            {matches ? (
                <div className="flex items-center gap-1.5 rounded-lg border border-emerald-500/20 bg-emerald-500/10 px-2.5 py-1.5 text-[11px] font-medium text-emerald-600 dark:text-emerald-400">
                    <Check className="size-3.5 shrink-0 text-emerald-600 dark:text-emerald-400" />
                    <span>Passwords match</span>
                </div>
            ) : (
                <div className="flex items-center gap-1.5 rounded-lg border border-rose-500/20 bg-rose-500/10 px-2.5 py-1.5 text-[11px] font-medium text-rose-600 dark:text-rose-400">
                    <XCircle className="size-3.5 shrink-0 text-rose-600 dark:text-rose-400" />
                    <span>Passwords do not match</span>
                </div>
            )}
        </div>
    );
}

export default function PasswordStrengthIndicator({
    password = '',
    minChars = 8,
    className,
}: PasswordStrengthIndicatorProps) {
    if (!password) {
        return null;
    }

    const {
        hasMinLength,
        hasStrongLength,
        hasUpper,
        hasLower,
        hasNumber,
        hasSpecial,
        score,
        label,
        colorClass,
        textColorClass,
    } = evaluatePassword(password, minChars);

    return (
        <div className={cn('space-y-3 pt-1 text-xs', className)}>
            {/* Strength Meter Bar */}
            <div className="space-y-1.5">
                <div className="flex items-center justify-between text-[11px]">
                    <span className="flex items-center gap-1 font-medium text-muted-foreground">
                        <ShieldCheck className="size-3.5 text-muted-foreground" />
                        Password Strength
                    </span>
                    <span className={cn('font-semibold', textColorClass)}>
                        {label}
                    </span>
                </div>

                <div className="grid h-1.5 grid-cols-5 gap-1.5">
                    {[1, 2, 3, 4, 5].map((step) => (
                        <div
                            key={step}
                            className={cn(
                                'h-full rounded-full transition-all duration-300',
                                step <= score
                                    ? colorClass
                                    : 'bg-muted/60 dark:bg-muted/30',
                            )}
                        />
                    ))}
                </div>
            </div>

            {/* Checklist of rules */}
            <div className="space-y-1.5 rounded-lg border bg-muted/30 p-2.5 dark:bg-muted/15">
                <div className="pb-0.5 text-[11px] font-medium text-foreground">
                    Password Requirements:
                </div>

                <div className="grid grid-cols-1 gap-1.5 text-[11px] sm:grid-cols-2">
                    <div
                        className={cn(
                            'flex items-center gap-1.5 transition-colors',
                            hasMinLength
                                ? 'font-medium text-emerald-600 dark:text-emerald-400'
                                : 'text-muted-foreground',
                        )}
                    >
                        {hasMinLength ? (
                            <Check className="size-3.5 shrink-0 text-emerald-500" />
                        ) : (
                            <span className="mx-1 size-1.5 shrink-0 rounded-full bg-muted-foreground/40" />
                        )}
                        <span>
                            At least {minChars} characters{' '}
                            {hasStrongLength ? '(12+ strong)' : ''}
                        </span>
                    </div>

                    <div
                        className={cn(
                            'flex items-center gap-1.5 transition-colors',
                            hasUpper
                                ? 'font-medium text-emerald-600 dark:text-emerald-400'
                                : 'text-muted-foreground',
                        )}
                    >
                        {hasUpper ? (
                            <Check className="size-3.5 shrink-0 text-emerald-500" />
                        ) : (
                            <span className="mx-1 size-1.5 shrink-0 rounded-full bg-muted-foreground/40" />
                        )}
                        <span>Uppercase letter (A-Z)</span>
                    </div>

                    <div
                        className={cn(
                            'flex items-center gap-1.5 transition-colors',
                            hasLower
                                ? 'font-medium text-emerald-600 dark:text-emerald-400'
                                : 'text-muted-foreground',
                        )}
                    >
                        {hasLower ? (
                            <Check className="size-3.5 shrink-0 text-emerald-500" />
                        ) : (
                            <span className="mx-1 size-1.5 shrink-0 rounded-full bg-muted-foreground/40" />
                        )}
                        <span>Lowercase letter (a-z)</span>
                    </div>

                    <div
                        className={cn(
                            'flex items-center gap-1.5 transition-colors',
                            hasNumber
                                ? 'font-medium text-emerald-600 dark:text-emerald-400'
                                : 'text-muted-foreground',
                        )}
                    >
                        {hasNumber ? (
                            <Check className="size-3.5 shrink-0 text-emerald-500" />
                        ) : (
                            <span className="mx-1 size-1.5 shrink-0 rounded-full bg-muted-foreground/40" />
                        )}
                        <span>At least one number (0-9)</span>
                    </div>

                    <div
                        className={cn(
                            'flex items-center gap-1.5 transition-colors sm:col-span-2',
                            hasSpecial
                                ? 'font-medium text-emerald-600 dark:text-emerald-400'
                                : 'text-muted-foreground',
                        )}
                    >
                        {hasSpecial ? (
                            <Check className="size-3.5 shrink-0 text-emerald-500" />
                        ) : (
                            <span className="mx-1 size-1.5 shrink-0 rounded-full bg-muted-foreground/40" />
                        )}
                        <span>Special character (!@#$%^&*)</span>
                    </div>
                </div>
            </div>
        </div>
    );
}
