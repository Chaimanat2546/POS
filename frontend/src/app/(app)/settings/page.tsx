"use client";
import { useState, useEffect } from "react";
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
import { Settings, Save } from "lucide-react";

interface Setting {
  key: string;
  value: string;
}

export default function SettingsPage() {
  const [settings, setSettings] = useState<Record<string, string>>({
    shop_name: "",
    promptpay_id: "",
    promptpay_name: "",
  });
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    loadSettings();
  }, []);

  const loadSettings = async () => {
    try {
      const res = await api.get("/settings");
      const map: Record<string, string> = {
        shop_name: "",
        promptpay_id: "",
        promptpay_name: "",
      };
      res.data.forEach((s: Setting) => {
        map[s.key] = s.value;
      });
      setSettings(map);
    } catch {}
  };

  const handleSave = async () => {
    const e: Record<string, string> = {};
    if (!settings.shop_name.trim()) e.shop_name = "กรุณากรอกชื่อร้าน";
    if (
      settings.promptpay_id &&
      !/^\d{10}$|^\d{13}$/.test(settings.promptpay_id)
    )
      e.promptpay_id =
        "หมายเลข PromptPay ต้องเป็นเบอร์โทร (10 หลัก) หรือเลขบัตรประชาชน (13 หลัก)";
    setErrors(e);
    if (Object.keys(e).length > 0) return;

    setLoading(true);
    try {
      await api.patch("/settings", settings);
      toast.success("บันทึกการตั้งค่าสำเร็จ");
    } catch (err: any) {
      toast.error(err.response?.data?.message || "บันทึกไม่สำเร็จ");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="p-4 lg:p-6 max-w-2xl mx-auto space-y-6">
      <h1 className="text-2xl font-bold flex items-center gap-2">
        <Settings className="w-6 h-6 text-blue-400" /> ตั้งค่าร้าน
      </h1>

      <Card className="border-slate-700/50 bg-slate-800/50">
        <CardHeader>
          <CardTitle className="text-lg">ข้อมูลร้านค้า</CardTitle>
          <CardDescription>กำหนดชื่อร้านและข้อมูลพื้นฐาน</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <label className="text-sm text-slate-400 mb-1 block">
              ชื่อร้าน
            </label>
            <Input
              value={settings.shop_name}
              onChange={(e) => {
                setSettings({ ...settings, shop_name: e.target.value });
                setErrors((p) => ({ ...p, shop_name: "" }));
              }}
              placeholder="เช่น ร้านแม่ค้า"
              className={`bg-slate-700/50 border-slate-600 ${errors.shop_name ? "border-red-500" : ""}`}
            />
            {errors.shop_name && (
              <p className="text-xs text-red-400 mt-1">{errors.shop_name}</p>
            )}
          </div>
        </CardContent>
      </Card>

      <Card className="border-slate-700/50 bg-slate-800/50">
        <CardHeader>
          <CardTitle className="text-lg">PromptPay</CardTitle>
          <CardDescription>
            กำหนดหมายเลข PromptPay สำหรับสร้าง QR Code รับเงิน
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <label className="text-sm text-slate-400 mb-1 block">
              หมายเลข PromptPay (เบอร์โทร หรือ เลขบัตรประชาชน)
            </label>
            <Input
              value={settings.promptpay_id}
              onChange={(e) => {
                setSettings({
                  ...settings,
                  promptpay_id: e.target.value.replace(/\D/g, ""),
                });
                setErrors((p) => ({ ...p, promptpay_id: "" }));
              }}
              placeholder="เช่น 0812345678"
              maxLength={13}
              className={`bg-slate-700/50 border-slate-600 font-mono ${errors.promptpay_id ? "border-red-500" : ""}`}
            />
            {errors.promptpay_id && (
              <p className="text-xs text-red-400 mt-1">{errors.promptpay_id}</p>
            )}
          </div>
          <div>
            <label className="text-sm text-slate-400 mb-1 block">
              ชื่อบัญชี PromptPay
            </label>
            <Input
              value={settings.promptpay_name}
              onChange={(e) =>
                setSettings({ ...settings, promptpay_name: e.target.value })
              }
              placeholder="เช่น นายสมชาย ใจดี"
              className="bg-slate-700/50 border-slate-600"
            />
          </div>
        </CardContent>
      </Card>

      <Button
        onClick={handleSave}
        disabled={loading}
        className="w-full bg-linear-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 h-12 gap-2"
      >
        <Save className="w-4 h-4" />{" "}
        {loading ? "กำลังบันทึก..." : "บันทึกการตั้งค่า"}
      </Button>
    </div>
  );
}
