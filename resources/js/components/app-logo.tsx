import { Link } from '@inertiajs/react';
import { Link2 } from 'lucide-react';

export default function AppLogo() {
    return (
        <div className="flex items-center gap-2.5 font-bold tracking-tight">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-600 text-white shadow-xs">
                <Link2 className="h-4 w-4" />
            </div>
            <span className="font-extrabold text-foreground text-sm">
                yink<span className="text-indigo-600">.in</span>
            </span>
        </div>
    );
}
