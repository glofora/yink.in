// Credit: https://usehooks-ts.com/
import { copyToClipboard } from '@/lib/clipboard';
import { useState } from 'react';

export type CopiedValue = string | null;
export type CopyFn = (text: string) => Promise<boolean>;
export type UseClipboardReturn = [CopiedValue, CopyFn];

export function useClipboard(): UseClipboardReturn {
    const [copiedText, setCopiedText] = useState<CopiedValue>(null);

    const copy: CopyFn = async (text) => {
        const copied = await copyToClipboard(text);
        setCopiedText(copied ? text : null);
        return copied;
    };

    return [copiedText, copy];
}
