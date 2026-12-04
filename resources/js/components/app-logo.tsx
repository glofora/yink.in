import { Link2 } from 'lucide-react';

export default function AppLogo() {
    return (
        <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[var(--brand)] text-white">
                <Link2 className="h-4 w-4" strokeWidth={1.75} />
            </div>
            <span className="text-base font-semibold tracking-tight text-foreground">
                yink<span className="text-muted-foreground">.in</span>
            </span>
        </div>
    );
}
