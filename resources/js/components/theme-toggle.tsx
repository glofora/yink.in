import { Moon, Sun } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useAppearance } from '@/hooks/use-appearance';
import { cn } from '@/lib/utils';

export function ThemeToggle({ className }: { className?: string }) {
    const { resolvedAppearance, updateAppearance } = useAppearance();
    const isDark = resolvedAppearance === 'dark';

    return (
        <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={() => updateAppearance(isDark ? 'light' : 'dark')}
            aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
            title={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
            className={cn(
                'h-9 w-9 rounded-lg text-foreground/75 transition-colors duration-150 hover:text-foreground',
                className,
            )}
        >
            {isDark ? (
                <Sun className="h-4 w-4" strokeWidth={1.85} />
            ) : (
                <Moon className="h-4 w-4" strokeWidth={1.85} />
            )}
        </Button>
    );
}
