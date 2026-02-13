"use client";
import { ReactNode, useEffect } from "react";
import { useRouter, usePathname } from "next/navigation";
import { useAuth } from "@/lib/auth";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  ShoppingCart,
  Package,
  BarChart3,
  Settings,
  LogOut,
  Clock,
  UserPlus,
  Users,
  Menu,
} from "lucide-react";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import { useState } from "react";

const navItems = [
  {
    href: "/pos",
    label: "ขายสินค้า",
    icon: ShoppingCart,
    roles: ["MANAGER", "EMPLOYEE"],
  },
  {
    href: "/products",
    label: "สินค้า",
    icon: Package,
    roles: ["MANAGER", "EMPLOYEE"],
  },
  {
    href: "/shift/open",
    label: "จัดการกะ",
    icon: Clock,
    roles: ["MANAGER", "EMPLOYEE"],
  },
  {
    href: "/dashboard",
    label: "แดชบอร์ด",
    icon: BarChart3,
    roles: ["MANAGER"],
  },
  {
    href: "/register",
    label: "เพิ่มพนักงาน",
    icon: UserPlus,
    roles: ["MANAGER"],
  },
  {
    href: "/admin/users",
    label: "จัดการพนักงาน",
    icon: Users,
    roles: ["MANAGER"],
  },
  { href: "/settings", label: "ตั้งค่า", icon: Settings, roles: ["MANAGER"] },
];

function Sidebar({
  pathname,
  userRole,
}: {
  pathname: string;
  userRole: string;
}) {
  const filtered = navItems.filter((n) => n.roles.includes(userRole));
  return (
    <div className="flex flex-col gap-1 p-3">
      <div className="px-3 py-4 mb-2">
        <h2 className="text-lg font-bold bg-linear-to-r from-blue-400 to-purple-400 bg-clip-text text-transparent">
          MOM POS
        </h2>
      </div>
      {filtered.map((item) => (
        <Link key={item.href} href={item.href}>
          <Button
            variant={pathname.startsWith(item.href) ? "secondary" : "ghost"}
            className="w-full justify-start gap-3"
          >
            <item.icon className="w-4 h-4" />
            {item.label}
          </Button>
        </Link>
      ))}
    </div>
  );
}

export default function AppLayout({ children }: { children: ReactNode }) {
  const { user, logout, isLoading } = useAuth();
  const router = useRouter();
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!isLoading && !user) router.push("/login");
  }, [user, isLoading, router]);

  if (isLoading || !user) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-900">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-900 text-slate-100 flex">
      {/* Desktop sidebar */}
      <aside className="hidden lg:flex w-56 flex-col border-r border-slate-700/50 bg-slate-800/50">
        <Sidebar pathname={pathname} userRole={user.role} />
        <div className="mt-auto p-3 border-t border-slate-700/50">
          <div className="px-3 py-2 mb-2">
            <p className="text-sm font-medium truncate">{user.full_name}</p>
            <Badge variant="outline" className="text-xs mt-1">
              {user.role === "MANAGER" ? "ผู้จัดการ" : "ลูกจ้าง"}
            </Badge>
          </div>
          <Button
            variant="ghost"
            size="sm"
            onClick={logout}
            className="w-full justify-start gap-2 text-red-400 hover:text-red-300 hover:bg-red-500/10"
          >
            <LogOut className="w-4 h-4" /> ออกจากระบบ
          </Button>
        </div>
      </aside>

      {/* Mobile header */}
      <div className="flex-1 flex flex-col">
        <header className="lg:hidden flex items-center justify-between p-3 border-b border-slate-700/50 bg-slate-800/50">
          <Sheet open={open} onOpenChange={setOpen}>
            <SheetTrigger asChild>
              <Button variant="ghost" size="icon">
                <Menu className="w-5 h-5" />
              </Button>
            </SheetTrigger>
            <SheetContent
              side="left"
              className="w-56 bg-slate-800 border-slate-700 p-0"
            >
              <Sidebar pathname={pathname} userRole={user.role} />
            </SheetContent>
          </Sheet>
          <span className="font-bold text-sm bg-linear-to-r from-blue-400 to-purple-400 bg-clip-text text-transparent">
            MOM POS
          </span>
          <Button
            variant="ghost"
            size="icon"
            onClick={logout}
            className="text-red-400"
          >
            <LogOut className="w-4 h-4" />
          </Button>
        </header>
        <main className="flex-1 overflow-auto">{children}</main>
      </div>
    </div>
  );
}
