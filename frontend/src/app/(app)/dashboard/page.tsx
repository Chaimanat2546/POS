"use client";
import { useState, useEffect } from "react";
import api from "@/lib/api";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  BarChart3,
  TrendingUp,
  ShoppingCart,
  CreditCard,
  Banknote,
} from "lucide-react";

export default function DashboardPage() {
  const [summary, setSummary] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadSummary();
  }, []);

  const loadSummary = async () => {
    try {
      const res = await api.get("/dashboard/summary");
      setSummary(res.data);
    } catch {
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[80vh]">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-500" />
      </div>
    );
  }

  const stats = [
    {
      label: "ยอดขายวันนี้",
      value: `฿${summary?.today?.total_sales?.toLocaleString() || 0}`,
      icon: TrendingUp,
      color: "text-green-400",
      bg: "bg-green-500/10",
    },
    {
      label: "รายการวันนี้",
      value: summary?.today?.transactions || 0,
      icon: ShoppingCart,
      color: "text-blue-400",
      bg: "bg-blue-500/10",
    },
    {
      label: "เงินสดวันนี้",
      value: `฿${summary?.today?.cash_sales?.toLocaleString() || 0}`,
      icon: Banknote,
      color: "text-yellow-400",
      bg: "bg-yellow-500/10",
    },
    {
      label: "PromptPay วันนี้",
      value: `฿${summary?.today?.promptpay_sales?.toLocaleString() || 0}`,
      icon: CreditCard,
      color: "text-purple-400",
      bg: "bg-purple-500/10",
    },
  ];

  return (
    <div className="p-4 lg:p-6 space-y-6">
      <h1 className="text-2xl font-bold flex items-center gap-2">
        <BarChart3 className="w-6 h-6 text-blue-400" /> แดชบอร์ด
      </h1>

      {/* Stats Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {stats.map((s, i) => (
          <Card key={i} className="border-slate-700/50 bg-slate-800/50">
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <div
                  className={`w-10 h-10 rounded-xl ${s.bg} flex items-center justify-center`}
                >
                  <s.icon className={`w-5 h-5 ${s.color}`} />
                </div>
                <div>
                  <p className="text-xs text-slate-400">{s.label}</p>
                  <p className={`text-lg font-bold ${s.color}`}>{s.value}</p>
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Period Tabs */}
      <Tabs defaultValue="today" className="space-y-4">
        <TabsList className="bg-slate-800/50 border border-slate-700/50">
          <TabsTrigger value="today">วันนี้</TabsTrigger>
          <TabsTrigger value="month">เดือนนี้</TabsTrigger>
          <TabsTrigger value="year">ปีนี้</TabsTrigger>
        </TabsList>

        <TabsContent value="today">
          <Card className="border-slate-700/50 bg-slate-800/50">
            <CardHeader>
              <CardTitle className="text-lg">สรุปยอดขายวันนี้</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-2 gap-4 text-sm">
                <div className="bg-slate-700/30 rounded-lg p-4">
                  <p className="text-slate-400">ยอดขายรวม</p>
                  <p className="text-2xl font-bold text-green-400">
                    ฿{summary?.today?.total_sales?.toLocaleString() || 0}
                  </p>
                </div>
                <div className="bg-slate-700/30 rounded-lg p-4">
                  <p className="text-slate-400">จำนวนรายการ</p>
                  <p className="text-2xl font-bold text-blue-400">
                    {summary?.today?.transactions || 0}
                  </p>
                </div>
                <div className="bg-slate-700/30 rounded-lg p-4">
                  <p className="text-slate-400">เงินสด</p>
                  <p className="text-xl font-bold text-yellow-400">
                    ฿{summary?.today?.cash_sales?.toLocaleString() || 0}
                  </p>
                </div>
                <div className="bg-slate-700/30 rounded-lg p-4">
                  <p className="text-slate-400">PromptPay</p>
                  <p className="text-xl font-bold text-purple-400">
                    ฿{summary?.today?.promptpay_sales?.toLocaleString() || 0}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="month">
          <Card className="border-slate-700/50 bg-slate-800/50">
            <CardHeader>
              <CardTitle className="text-lg">สรุปยอดขายเดือนนี้</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-2 gap-4 text-sm">
                <div className="bg-slate-700/30 rounded-lg p-4">
                  <p className="text-slate-400">ยอดขายรวม</p>
                  <p className="text-2xl font-bold text-green-400">
                    ฿{summary?.month?.total_sales?.toLocaleString() || 0}
                  </p>
                </div>
                <div className="bg-slate-700/30 rounded-lg p-4">
                  <p className="text-slate-400">จำนวนรายการ</p>
                  <p className="text-2xl font-bold text-blue-400">
                    {summary?.month?.transactions || 0}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="year">
          <Card className="border-slate-700/50 bg-slate-800/50">
            <CardHeader>
              <CardTitle className="text-lg">สรุปยอดขายปีนี้</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-2 gap-4 text-sm">
                <div className="bg-slate-700/30 rounded-lg p-4">
                  <p className="text-slate-400">ยอดขายรวม</p>
                  <p className="text-2xl font-bold text-green-400">
                    ฿{summary?.year?.total_sales?.toLocaleString() || 0}
                  </p>
                </div>
                <div className="bg-slate-700/30 rounded-lg p-4">
                  <p className="text-slate-400">จำนวนรายการ</p>
                  <p className="text-2xl font-bold text-blue-400">
                    {summary?.year?.transactions || 0}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Top Products */}
      {summary?.topProducts?.length > 0 && (
        <Card className="border-slate-700/50 bg-slate-800/50">
          <CardHeader>
            <CardTitle className="text-lg">🏆 สินค้าขายดี Top 5</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {summary.topProducts.map((p: any, i: number) => (
                <div
                  key={p.id}
                  className="flex items-center gap-3 bg-slate-700/20 rounded-lg p-3"
                >
                  <div
                    className={`w-8 h-8 rounded-lg flex items-center justify-center font-bold text-sm ${i === 0 ? "bg-yellow-500/20 text-yellow-400" : i === 1 ? "bg-slate-400/20 text-slate-300" : "bg-orange-500/20 text-orange-400"}`}
                  >
                    #{i + 1}
                  </div>
                  <div className="flex-1">
                    <p className="text-sm font-medium">{p.name}</p>
                    <p className="text-xs text-slate-400">{p.barcode}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-sm font-bold text-green-400">
                      ฿{Number(p.total_revenue).toLocaleString()}
                    </p>
                    <p className="text-xs text-slate-400">
                      {p.total_quantity} ชิ้น
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
