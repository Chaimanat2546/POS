"use client";
import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import api from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { toast } from "sonner";
import {
  Clock,
  TrendingUp,
  TrendingDown,
  CheckCircle,
  AlertTriangle,
} from "lucide-react";

export default function CloseShiftPage() {
  const [shift, setShift] = useState<any>(null);
  const [summary, setSummary] = useState<any>(null);
  const [closingCash, setClosingCash] = useState("");
  const [loading, setLoading] = useState(false);
  const [closed, setClosed] = useState(false);
  const [result, setResult] = useState<any>(null);
  const router = useRouter();

  useEffect(() => {
    loadShift();
  }, []);

  const loadShift = async () => {
    try {
      const res = await api.get("/shifts/current");
      if (!res.data) {
        toast.error("ไม่มีกะที่เปิดอยู่");
        router.push("/shift/open");
        return;
      }
      setShift(res.data);
      const summaryRes = await api.get(`/shifts/${res.data.id}/summary`);
      setSummary(summaryRes.data.summary);
    } catch {
      toast.error("โหลดข้อมูลกะไม่สำเร็จ");
    }
  };

  const handleClose = async () => {
    const cash = parseFloat(closingCash);
    if (isNaN(cash) || cash < 0) {
      toast.error("กรุณากรอกจำนวนเงินที่ถูกต้อง");
      return;
    }

    setLoading(true);
    try {
      const res = await api.post(`/shifts/${shift.id}/close`, {
        closing_cash: cash,
      });
      setResult(res.data);
      setClosed(true);
      toast.success("ปิดกะสำเร็จ");
    } catch (err: any) {
      toast.error(err.response?.data?.message || "ปิดกะไม่สำเร็จ");
    } finally {
      setLoading(false);
    }
  };

  if (!shift)
    return (
      <div className="flex items-center justify-center min-h-[80vh]">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-500" />
      </div>
    );

  if (closed && result) {
    const diff = Number(result.cash_difference);
    return (
      <div className="flex items-center justify-center min-h-[80vh] p-4">
        <Card className="w-full max-w-md border-slate-700/50 bg-slate-800/80">
          <CardHeader className="text-center">
            <div
              className={`mx-auto w-14 h-14 rounded-full flex items-center justify-center mb-2 ${diff === 0 ? "bg-green-500/10" : diff > 0 ? "bg-blue-500/10" : "bg-red-500/10"}`}
            >
              {diff === 0 ? (
                <CheckCircle className="w-7 h-7 text-green-400" />
              ) : diff > 0 ? (
                <TrendingUp className="w-7 h-7 text-blue-400" />
              ) : (
                <TrendingDown className="w-7 h-7 text-red-400" />
              )}
            </div>
            <CardTitle>ปิดกะสำเร็จ</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-slate-400">เงินเริ่มต้น</span>
                <span>฿{Number(result.opening_cash).toLocaleString()}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">เงินที่ควรมี</span>
                <span>฿{Number(result.expected_cash).toLocaleString()}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">เงินจริง</span>
                <span>฿{Number(result.closing_cash).toLocaleString()}</span>
              </div>
              <Separator className="bg-slate-700" />
              <div className="flex justify-between items-center font-bold text-lg">
                <span>ส่วนต่าง</span>
                <span
                  className={
                    diff === 0
                      ? "text-green-400"
                      : diff > 0
                        ? "text-blue-400"
                        : "text-red-400"
                  }
                >
                  {diff > 0 ? "+" : ""}฿{diff.toLocaleString()}{" "}
                  {diff === 0 ? "✓" : diff > 0 ? "(เกิน)" : "(ขาด)"}
                </span>
              </div>
            </div>
            <Button
              className="w-full"
              onClick={() => router.push("/shift/open")}
            >
              เปิดกะใหม่
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="flex items-center justify-center min-h-[80vh] p-4">
      <Card className="w-full max-w-md border-slate-700/50 bg-slate-800/80">
        <CardHeader className="text-center">
          <div className="mx-auto w-12 h-12 bg-orange-500/10 rounded-full flex items-center justify-center mb-2">
            <Clock className="w-6 h-6 text-orange-400" />
          </div>
          <CardTitle>ปิดกะทำงาน</CardTitle>
          <CardDescription>สรุปยอดขายและนับเงินในลิ้นชัก</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {summary && (
            <div className="bg-slate-700/30 rounded-xl p-4 space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-slate-400">เงินเริ่มต้น</span>
                <span>฿{Number(shift.opening_cash).toLocaleString()}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">ยอดขายเงินสด</span>
                <span className="text-green-400">
                  ฿{summary.cash_sales.toLocaleString()}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">ยอดขาย PromptPay</span>
                <span className="text-blue-400">
                  ฿{summary.promptpay_sales.toLocaleString()}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">จำนวนรายการ</span>
                <span>{summary.total_transactions}</span>
              </div>
              <Separator className="bg-slate-600" />
              <div className="flex justify-between font-bold">
                <span>ยอดขายรวม</span>
                <span className="text-green-400">
                  ฿{summary.total_sales.toLocaleString()}
                </span>
              </div>
            </div>
          )}

          <div>
            <label className="text-sm text-slate-400 mb-1 block">
              เงินสดจริงในลิ้นชัก (บาท)
            </label>
            <Input
              type="number"
              value={closingCash}
              onChange={(e) => setClosingCash(e.target.value)}
              placeholder="กรอกจำนวนเงินจริง"
              className="text-center text-xl h-14 bg-slate-700/50 border-slate-600"
              autoFocus
            />
          </div>

          <Button
            onClick={handleClose}
            className="w-full bg-orange-600 hover:bg-orange-700 h-12"
            disabled={loading || !closingCash}
          >
            {loading ? "กำลังปิดกะ..." : "ยืนยันปิดกะ"}
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
