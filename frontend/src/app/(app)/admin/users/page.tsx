"use client";
import { useState, useEffect } from "react";
import api from "@/lib/api";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Separator } from "@/components/ui/separator";
import {
  Users,
  ChevronRight,
  Clock,
  TrendingUp,
  TrendingDown,
  CheckCircle,
  Banknote,
  CreditCard,
} from "lucide-react";

interface User {
  id: number;
  username: string;
  email: string;
  full_name: string;
  role: string;
  is_active: boolean;
}

interface ShiftHistory {
  id: number;
  opening_cash: number;
  closing_cash: number;
  expected_cash: number;
  cash_difference: number;
  status: string;
  opened_at: string;
  closed_at: string;
  summary: {
    transactions: number;
    total_sales: number;
    cash_sales: number;
    promptpay_sales: number;
  };
}

export default function AdminUsersPage() {
  const [users, setUsers] = useState<User[]>([]);
  const [selectedUser, setSelectedUser] = useState<User | null>(null);
  const [shifts, setShifts] = useState<ShiftHistory[]>([]);
  const [loading, setLoading] = useState(false);
  const [showDialog, setShowDialog] = useState(false);

  useEffect(() => {
    loadUsers();
  }, []);

  const loadUsers = async () => {
    try {
      const res = await api.get("/users");
      setUsers(res.data);
    } catch {}
  };

  const viewShifts = async (user: User) => {
    setSelectedUser(user);
    setLoading(true);
    setShowDialog(true);
    try {
      const res = await api.get(`/users/${user.id}/shifts`);
      setShifts(res.data);
    } catch {
    } finally {
      setLoading(false);
    }
  };

  const getDiffIcon = (diff: number | null) => {
    if (diff === null || diff === undefined) return null;
    if (diff === 0) return <CheckCircle className="w-4 h-4 text-green-400" />;
    if (diff > 0) return <TrendingUp className="w-4 h-4 text-blue-400" />;
    return <TrendingDown className="w-4 h-4 text-red-400" />;
  };

  const getDiffColor = (diff: number | null) => {
    if (diff === null || diff === undefined) return "text-slate-400";
    if (diff === 0) return "text-green-400";
    if (diff > 0) return "text-blue-400";
    return "text-red-400";
  };

  const getDiffLabel = (diff: number | null) => {
    if (diff === null || diff === undefined) return "-";
    if (diff === 0) return "พอดี ✓";
    if (diff > 0) return `+฿${diff.toLocaleString()} (เกิน)`;
    return `฿${diff.toLocaleString()} (ขาด)`;
  };

  // Calculate totals for a user's shifts
  const totalStats = shifts.reduce(
    (acc, s) => ({
      totalSales: acc.totalSales + (s.summary?.total_sales || 0),
      cashSales: acc.cashSales + (s.summary?.cash_sales || 0),
      promptpaySales: acc.promptpaySales + (s.summary?.promptpay_sales || 0),
      transactions: acc.transactions + (s.summary?.transactions || 0),
      shifts: acc.shifts + 1,
    }),
    {
      totalSales: 0,
      cashSales: 0,
      promptpaySales: 0,
      transactions: 0,
      shifts: 0,
    },
  );

  return (
    <div className="p-4 lg:p-6 space-y-6">
      <h1 className="text-2xl font-bold flex items-center gap-2">
        <Users className="w-6 h-6 text-blue-400" /> จัดการพนักงาน
      </h1>

      {/* User Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {users.map((user) => (
          <Card
            key={user.id}
            className="border-slate-700/50 bg-slate-800/50 hover:border-blue-500/30 transition-colors"
          >
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div
                    className={`w-10 h-10 rounded-full flex items-center justify-center text-sm font-bold ${user.role === "MANAGER" ? "bg-purple-500/20 text-purple-400" : "bg-blue-500/20 text-blue-400"}`}
                  >
                    {user.full_name.charAt(0)}
                  </div>
                  <div>
                    <p className="font-medium">{user.full_name}</p>
                    <div className="flex items-center gap-2 text-xs text-slate-400">
                      <span>@{user.username}</span>
                      <Badge
                        variant="outline"
                        className="text-[10px] px-1.5 py-0"
                      >
                        {user.role === "MANAGER" ? "ผู้จัดการ" : "ลูกจ้าง"}
                      </Badge>
                    </div>
                  </div>
                </div>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => viewShifts(user)}
                  className="gap-1 text-blue-400 hover:text-blue-300"
                >
                  ดูกะ <ChevronRight className="w-3 h-3" />
                </Button>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Shift History Dialog */}
      <Dialog open={showDialog} onOpenChange={setShowDialog}>
        <DialogContent className="bg-slate-800 border-slate-700 max-w-2xl max-h-[85vh] overflow-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Clock className="w-5 h-5 text-blue-400" />
              ประวัติกะ — {selectedUser?.full_name}
            </DialogTitle>
          </DialogHeader>

          {loading ? (
            <div className="flex justify-center py-8">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-500" />
            </div>
          ) : shifts.length === 0 ? (
            <p className="text-center text-slate-500 py-8">ยังไม่มีประวัติกะ</p>
          ) : (
            <div className="space-y-4">
              {/* Summary stats */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="bg-slate-700/30 rounded-lg p-3 text-center">
                  <p className="text-xs text-slate-400">กะทั้งหมด</p>
                  <p className="text-lg font-bold text-blue-400">
                    {totalStats.shifts}
                  </p>
                </div>
                <div className="bg-slate-700/30 rounded-lg p-3 text-center">
                  <p className="text-xs text-slate-400">ยอดขายรวม</p>
                  <p className="text-lg font-bold text-green-400">
                    ฿{totalStats.totalSales.toLocaleString()}
                  </p>
                </div>
                <div className="bg-slate-700/30 rounded-lg p-3 text-center">
                  <p className="text-xs text-slate-400">เงินสด</p>
                  <p className="text-lg font-bold text-yellow-400">
                    ฿{totalStats.cashSales.toLocaleString()}
                  </p>
                </div>
                <div className="bg-slate-700/30 rounded-lg p-3 text-center">
                  <p className="text-xs text-slate-400">PromptPay</p>
                  <p className="text-lg font-bold text-purple-400">
                    ฿{totalStats.promptpaySales.toLocaleString()}
                  </p>
                </div>
              </div>

              <Separator className="bg-slate-700" />

              {/* Shift list */}
              <div className="space-y-3">
                {shifts.map((shift) => (
                  <div
                    key={shift.id}
                    className="bg-slate-700/20 rounded-xl p-4 border border-slate-700/30"
                  >
                    {/* Header */}
                    <div className="flex items-center justify-between mb-3">
                      <div className="flex items-center gap-2">
                        <Badge
                          variant={
                            shift.status === "OPEN" ? "default" : "secondary"
                          }
                          className="text-xs"
                        >
                          {shift.status === "OPEN"
                            ? "🟢 เปิดอยู่"
                            : "⚪ ปิดแล้ว"}
                        </Badge>
                        <span className="text-xs text-slate-400">
                          {new Date(shift.opened_at).toLocaleDateString(
                            "th-TH",
                            { day: "numeric", month: "short", year: "2-digit" },
                          )}{" "}
                          {new Date(shift.opened_at).toLocaleTimeString(
                            "th-TH",
                            { hour: "2-digit", minute: "2-digit" },
                          )}
                        </span>
                      </div>
                      {shift.status === "CLOSED" && (
                        <div
                          className={`flex items-center gap-1 text-sm font-bold ${getDiffColor(shift.cash_difference)}`}
                        >
                          {getDiffIcon(shift.cash_difference)}
                          {getDiffLabel(shift.cash_difference)}
                        </div>
                      )}
                    </div>

                    {/* Details grid */}
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-sm">
                      <div>
                        <p className="text-slate-400 text-xs">ยอดขาย</p>
                        <p className="font-bold text-green-400">
                          ฿{shift.summary?.total_sales?.toLocaleString() || 0}
                        </p>
                      </div>
                      <div>
                        <p className="text-slate-400 text-xs flex items-center gap-1">
                          <Banknote className="w-3 h-3" /> เงินสด
                        </p>
                        <p className="font-bold text-yellow-400">
                          ฿{shift.summary?.cash_sales?.toLocaleString() || 0}
                        </p>
                      </div>
                      <div>
                        <p className="text-slate-400 text-xs flex items-center gap-1">
                          <CreditCard className="w-3 h-3" /> PromptPay
                        </p>
                        <p className="font-bold text-purple-400">
                          ฿
                          {shift.summary?.promptpay_sales?.toLocaleString() ||
                            0}
                        </p>
                      </div>
                      <div>
                        <p className="text-slate-400 text-xs">รายการ</p>
                        <p className="font-bold">
                          {shift.summary?.transactions || 0}
                        </p>
                      </div>
                    </div>

                    {/* Cash details for closed shifts */}
                    {shift.status === "CLOSED" && (
                      <div className="mt-3 pt-3 border-t border-slate-700/30 flex gap-4 text-xs text-slate-400">
                        <span>
                          เริ่ม: ฿{Number(shift.opening_cash).toLocaleString()}
                        </span>
                        <span>
                          ควรมี: ฿{Number(shift.expected_cash).toLocaleString()}
                        </span>
                        <span>
                          จริง: ฿{Number(shift.closing_cash).toLocaleString()}
                        </span>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
