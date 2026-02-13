"use client";
import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/lib/auth";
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
import { toast } from "sonner";
import { Clock, DollarSign, ArrowRight } from "lucide-react";

export default function OpenShiftPage() {
  const { user } = useAuth();
  const [openingCash, setOpeningCash] = useState("");
  const [loading, setLoading] = useState(false);
  const [currentShift, setCurrentShift] = useState<any>(null);
  const router = useRouter();

  useEffect(() => {
    checkCurrentShift();
  }, []);

  const checkCurrentShift = async () => {
    try {
      const res = await api.get("/shifts/current");
      if (res.data) setCurrentShift(res.data);
    } catch {}
  };

  const [cashError, setCashError] = useState("");

  const handleOpen = async (e: React.FormEvent) => {
    e.preventDefault();
    const cash = parseFloat(openingCash);
    if (!openingCash || isNaN(cash)) {
      setCashError("กรุณากรอกจำนวนเงิน");
      return;
    }
    if (cash < 0) {
      setCashError("จำนวนเงินต้องไม่ติดลบ");
      return;
    }
    setCashError("");

    setLoading(true);
    try {
      await api.post("/shifts/open", { opening_cash: cash });
      toast.success("เปิดกะสำเร็จ");
      router.push("/pos");
    } catch (err: any) {
      toast.error(err.response?.data?.message || "เปิดกะไม่สำเร็จ");
    } finally {
      setLoading(false);
    }
  };

  if (currentShift) {
    return (
      <div className="flex items-center justify-center min-h-[80vh] p-4">
        <Card className="w-full max-w-md border-slate-700/50 bg-slate-800/80">
          <CardHeader className="text-center">
            <div className="mx-auto w-12 h-12 bg-green-500/10 rounded-full flex items-center justify-center mb-2">
              <Clock className="w-6 h-6 text-green-400" />
            </div>
            <CardTitle>กะเปิดอยู่แล้ว</CardTitle>
            <CardDescription>
              เงินเริ่มต้น: ฿
              {Number(currentShift.opening_cash).toLocaleString()}
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <Button
              className="w-full bg-blue-600 hover:bg-blue-700"
              onClick={() => router.push("/pos")}
            >
              ไปหน้าขาย <ArrowRight className="w-4 h-4 ml-2" />
            </Button>
            <Button
              className="w-full"
              variant="outline"
              onClick={() => router.push(`/shift/close`)}
            >
              ปิดกะ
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
          <div className="mx-auto w-12 h-12 bg-blue-500/10 rounded-full flex items-center justify-center mb-2">
            <DollarSign className="w-6 h-6 text-blue-400" />
          </div>
          <CardTitle>เปิดกะทำงาน</CardTitle>
          <CardDescription>กรอกจำนวนเงินสดเริ่มต้นในลิ้นชัก</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleOpen} className="space-y-4">
            <div>
              <label className="text-sm text-slate-400 mb-1 block">
                เงินสดเริ่มต้น (บาท)
              </label>
              <Input
                type="number"
                min="0"
                value={openingCash}
                onChange={(e) => {
                  setOpeningCash(e.target.value);
                  setCashError("");
                }}
                placeholder="เช่น 1000"
                className={`text-center text-xl h-14 bg-slate-700/50 border-slate-600 ${cashError ? "border-red-500" : ""}`}
                autoFocus
              />
              {cashError && (
                <p className="text-xs text-red-400 mt-1 text-center">
                  {cashError}
                </p>
              )}
            </div>
            <div className="flex flex-wrap gap-2 justify-center">
              {[500, 1000, 2000, 5000].map((amt) => (
                <Button
                  key={amt}
                  variant="outline"
                  size="sm"
                  type="button"
                  onClick={() => setOpeningCash(String(amt))}
                  className="border-slate-600"
                >
                  ฿{amt.toLocaleString()}
                </Button>
              ))}
            </div>
            <Button
              type="submit"
              className="w-full bg-linear-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 h-12"
              disabled={loading}
            >
              {loading ? "กำลังเปิดกะ..." : "ยืนยันเปิดกะ"}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
