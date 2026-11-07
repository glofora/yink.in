import { Form, Head, Link } from '@inertiajs/react';
import TextLink from '@/components/text-link';
import { Button } from '@/components/ui/button';
import { Spinner } from '@/components/ui/spinner';
import { dashboard, logout } from '@/routes';
import { send } from '@/routes/verification';
import { Mail, ArrowRight, LogOut, LayoutDashboard } from 'lucide-react';

export default function VerifyEmail({ status }: { status?: string }) {
    return (
        <>
            <Head title="Verify Email" />

            <div className="flex flex-col items-center text-center space-y-4">
                <div className="h-12 w-12 rounded-2xl bg-indigo-500/10 text-indigo-600 flex items-center justify-center">
                    <Mail className="h-6 w-6" />
                </div>

                <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
                    Thanks for signing up! We've sent a verification link to your email address.
                    If you didn't receive it, click below and we'll gladly send you another.
                </p>

                {status === 'verification-link-sent' && (
                    <div className="w-full p-3 bg-emerald-500/10 border border-emerald-500/20 rounded-xl text-center text-xs font-medium text-emerald-600 dark:text-emerald-400">
                        A new verification link has been sent to your email address.
                    </div>
                )}

                <Form {...send.form()} className="w-full space-y-3 pt-2">
                    {({ processing }) => (
                        <>
                            <Button
                                type="submit"
                                disabled={processing}
                                className="w-full h-11 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-semibold shadow-md shadow-indigo-500/20 transition-all flex items-center justify-center gap-2"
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

                            <Link href={dashboard()} className="block w-full">
                                <Button
                                    type="button"
                                    variant="outline"
                                    className="w-full h-11 rounded-xl font-medium gap-2"
                                >
                                    <LayoutDashboard className="h-4 w-4" />
                                    Continue to Dashboard
                                </Button>
                            </Link>

                            <div className="pt-2 text-center">
                                <TextLink
                                    href={logout()}
                                    className="text-xs text-muted-foreground hover:text-foreground inline-flex items-center gap-1.5"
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
