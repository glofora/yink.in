import { Form, Head } from '@inertiajs/react';
import TextLink from '@/components/text-link';
import { Button } from '@/components/ui/button';
import { Spinner } from '@/components/ui/spinner';
import { logout } from '@/routes';
import { send } from '@/routes/verification';
import { Mail, ArrowRight, LogOut, ShieldAlert } from 'lucide-react';

export default function VerifyEmail({ status }: { status?: string }) {
    return (
        <>
            <Head title="Verify Email" />

            <div className="flex flex-col items-center space-y-4 text-center">
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-indigo-500/10 text-indigo-600">
                    <Mail className="h-6 w-6" />
                </div>

                <p className="text-xs leading-relaxed text-muted-foreground sm:text-sm">
                    Thanks for signing up! We've sent a verification link to
                    your email address. If you didn't receive it, click below
                    and we'll gladly send you another.
                </p>

                {status === 'verification-link-sent' && (
                    <div className="w-full rounded-xl border border-emerald-500/20 bg-emerald-500/10 p-3 text-center text-xs font-medium text-emerald-600 dark:text-emerald-400">
                        A new verification link has been sent to your email
                        address.
                    </div>
                )}

                <Form {...send.form()} className="w-full space-y-3 pt-2">
                    {({ processing }) => (
                        <>
                            <Button
                                type="submit"
                                disabled={processing}
                                className="flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 font-semibold text-white shadow-md shadow-indigo-500/20 transition-all hover:bg-indigo-700"
                            >
                                {processing ? (
                                    <Spinner />
                                ) : (
                                    <>
                                        Resend Verification Email
                                        <ArrowRight className="h-4 w-4" />
                                    </>
                                )}
                            </Button>

                            <div className="pt-2 text-center">
                                <TextLink
                                    href={logout()}
                                    className="inline-flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground"
                                >
                                    <LogOut className="h-3.5 w-3.5" />
                                    Log out of account
                                </TextLink>
                            </div>
                        </>
                    )}
                </Form>
            </div>
        </>
    );
}

VerifyEmail.layout = {
    title: 'Verify your email address',
    description: 'Check your inbox to confirm your account',
};
