import { Link, usePage } from '@inertiajs/react';
import {
    KeyRound,
    LayoutGrid,
    Users,
    FileCheck,
    Link2,
    QrCode,
    BarChart3,
} from 'lucide-react';
import AppLogo from '@/components/app-logo';
import { NavMain } from '@/components/nav-main';
import { NavUser } from '@/components/nav-user';
import {
    Sidebar,
    SidebarContent,
    SidebarFooter,
    SidebarHeader,
    SidebarMenu,
    SidebarMenuButton,
    SidebarMenuItem,
} from '@/components/ui/sidebar';
import { dashboard } from '@/routes';
import type { NavItem, User as AuthUser } from '@/types';

const mainNavItems: NavItem[] = [
    {
        title: 'Dashboard',
        href: dashboard(),
        icon: LayoutGrid,
    },
    {
        title: 'Links',
        href: '/links',
        icon: Link2,
    },
    {
        title: 'QR Codes',
        href: '/qr-codes',
        icon: QrCode,
    },
    {
        title: 'Analytics',
        href: '/websites',
        icon: BarChart3,
    },
    {
        title: 'Developer Access',
        href: '/api-keys',
        icon: KeyRound,
    },
];

const adminNavItems: NavItem[] = [
    {
        title: 'Clients',
        href: '/admin/clients',
        icon: Users,
    },
    {
        title: 'Limit Requests',
        href: '/admin/limit-requests',
        icon: FileCheck,
    },
];

export function AppSidebar() {
    const { auth } = usePage<{ auth: { user: AuthUser } }>().props;
    const isAdmin = Boolean(auth?.user?.is_admin);

    return (
        <Sidebar collapsible="icon" variant="inset">
            <SidebarHeader>
                <SidebarMenu>
                    <SidebarMenuItem>
                        <SidebarMenuButton size="lg" asChild>
                            <Link href={dashboard()} prefetch>
                                <AppLogo />
                            </Link>
                        </SidebarMenuButton>
                    </SidebarMenuItem>
                </SidebarMenu>
            </SidebarHeader>

            <SidebarContent>
                <NavMain items={mainNavItems} />
                {isAdmin && (
                    <NavMain items={adminNavItems} label="Administration" />
                )}
            </SidebarContent>

            <SidebarFooter>
                <NavUser />
            </SidebarFooter>
        </Sidebar>
    );
}
