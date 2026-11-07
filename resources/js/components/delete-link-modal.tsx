import React from 'react';
import { useForm } from '@inertiajs/react';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { toast } from 'sonner';
import { AlertTriangle, Trash2 } from 'lucide-react';
import type { LinkItem } from '@/types';

interface DeleteLinkModalProps {
    link: LinkItem | null;
    isOpen: boolean;
    onClose: () => void;
}

export function DeleteLinkModal({
    link,
    isOpen,
    onClose,
}: DeleteLinkModalProps) {
    const { delete: destroy, processing } = useForm();

    if (!link) return null;

    const handleDelete = () => {
        destroy(`/links/${link.id}`, {
            preserveScroll: true,
            onSuccess: () => {
                toast.success('Link deleted successfully');
                onClose();
            },
            onError: () => {
                toast.error('Failed to delete link');
            },
        });
    };

    return (
        <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
            <DialogContent className="sm:max-w-md">
                <DialogHeader>
                    <DialogTitle className="flex items-center gap-2 text-lg font-bold text-destructive">
                        <AlertTriangle className="h-5 w-5" />
                        Delete Short Link
                    </DialogTitle>
                    <DialogDescription className="pt-2 text-sm leading-relaxed">
                        Are you sure you want to permanently delete the short
                        link{' '}
                        <strong className="font-mono text-foreground">
                            {link.short_url}
                        </strong>
                        ? All associated click events and analytics history will
                        be removed. This action cannot be undone.
                    </DialogDescription>
                </DialogHeader>

                <DialogFooter className="gap-2 pt-4 sm:gap-0">
                    <Button
                        type="button"
                        variant="outline"
                        onClick={onClose}
                        disabled={processing}
                    >
                        Cancel
                    </Button>
                    <Button
                        type="button"
                        variant="destructive"
                        onClick={handleDelete}
                        disabled={processing}
                        className="flex items-center gap-1.5"
                    >
                        <Trash2 className="h-4 w-4" />
                        {processing ? 'Deleting...' : 'Delete Permanently'}
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}
