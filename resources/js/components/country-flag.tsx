import React, { useState } from 'react';
import { Globe } from 'lucide-react';

interface CountryFlagProps {
    code?: string | null;
    name?: string;
    className?: string;
}

export function CountryFlag({
    code,
    name,
    className = 'h-3.5 w-5 rounded-[2px] object-cover shadow-2xs shrink-0',
}: CountryFlagProps) {
    const [imgError, setImgError] = useState(false);

    const normalized = (code || '').trim().toLowerCase();

    if (
        !normalized ||
        normalized === 'xx' ||
        normalized.length !== 2 ||
        imgError
    ) {
        return (
            <Globe
                className="h-4 w-4 shrink-0 text-muted-foreground"
                aria-label={name || 'Unknown country'}
            />
        );
    }

    return (
        <img
            src={`https://flagcdn.com/w40/${normalized}.png`}
            srcSet={`https://flagcdn.com/w80/${normalized}.png 2x`}
            alt={name || normalized.toUpperCase()}
            title={name || normalized.toUpperCase()}
            onError={() => setImgError(true)}
            loading="lazy"
            className={className}
        />
    );
}

