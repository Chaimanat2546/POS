"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import api from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { toast } from "sonner";
import { ArrowLeft } from "lucide-react";

interface FormErrors {
  full_name?: string;
  username?: string;
  email?: string;
  password?: string;
}

export default function RegisterPage() {
  const [form, setForm] = useState({
    username: "",
    email: "",
    password: "",
    full_name: "",
    role: "EMPLOYEE",
  });
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState<FormErrors>({});
  const router = useRouter();

  const validate = (): FormErrors => {
    const e: FormErrors = {};
    if (!form.full_name.trim()) e.full_name = "กรุณากรอกชื่อ-นามสกุล";
    else if (form.full_name.length > 100)
      e.full_name = "ชื่อ-นามสกุลต้องไม่เกิน 100 ตัวอักษร";

    if (!form.username.trim()) e.username = "กรุณากรอกชื่อผู้ใช้";
    else if (form.username.length < 3)
      e.username = "ชื่อผู้ใช้ต้องมีอย่างน้อย 3 ตัวอักษร";
    else if (form.username.length > 30)
      e.username = "ชื่อผู้ใช้ต้องไม่เกิน 30 ตัวอักษร";
    else if (!/^[a-zA-Z0-9_]+$/.test(form.username))
      e.username = "ชื่อผู้ใช้ใช้ได้เฉพาะ a-z, 0-9, _";

    if (!form.email.trim()) e.email = "กรุณากรอกอีเมล";
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email))
      e.email = "รูปแบบอีเมลไม่ถูกต้อง";

    if (!form.password) e.password = "กรุณากรอกรหัสผ่าน";
    else if (form.password.length < 6)
      e.password = "รหัสผ่านต้องมีอย่างน้อย 6 ตัวอักษร";

    return e;
  };

  const clearError = (field: keyof FormErrors) => {
    setErrors((prev) => ({ ...prev, [field]: undefined }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const newErrors = validate();
    setErrors(newErrors);
    if (Object.keys(newErrors).length > 0) return;

    setLoading(true);
    try {
      await api.post("/auth/register", form);
      toast.success("สร้างบัญชีสำเร็จ");
      router.push("/pos");
    } catch (err: any) {
      toast.error(err.response?.data?.message || "สร้างบัญชีไม่สำเร็จ");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-linear-to-br from-slate-900 via-slate-800 to-slate-900 p-4">
      <Card className="w-full max-w-md border-slate-700/50 bg-slate-800/80 backdrop-blur-sm shadow-2xl">
        <CardHeader>
          <div className="flex items-center gap-2">
            <Button variant="ghost" size="icon" onClick={() => router.back()}>
              <ArrowLeft className="w-4 h-4" />
            </Button>
            <CardTitle className="text-xl">สร้างบัญชีพนักงานใหม่</CardTitle>
          </div>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label>ชื่อ-นามสกุล</Label>
              <Input
                value={form.full_name}
                onChange={(e) => {
                  setForm({ ...form, full_name: e.target.value });
                  clearError("full_name");
                }}
                placeholder="เช่น สมชาย ใจดี"
                className={`bg-slate-700/50 border-slate-600 ${errors.full_name ? "border-red-500" : ""}`}
              />
              {errors.full_name && (
                <p className="text-xs text-red-400">{errors.full_name}</p>
              )}
            </div>
            <div className="space-y-2">
              <Label>ชื่อผู้ใช้</Label>
              <Input
                value={form.username}
                onChange={(e) => {
                  setForm({ ...form, username: e.target.value });
                  clearError("username");
                }}
                placeholder="เช่น somchai (a-z, 0-9, _)"
                className={`bg-slate-700/50 border-slate-600 ${errors.username ? "border-red-500" : ""}`}
              />
              {errors.username && (
                <p className="text-xs text-red-400">{errors.username}</p>
              )}
            </div>
            <div className="space-y-2">
              <Label>อีเมล</Label>
              <Input
                type="email"
                value={form.email}
                onChange={(e) => {
                  setForm({ ...form, email: e.target.value });
                  clearError("email");
                }}
                placeholder="example@mail.com"
                className={`bg-slate-700/50 border-slate-600 ${errors.email ? "border-red-500" : ""}`}
              />
              {errors.email && (
                <p className="text-xs text-red-400">{errors.email}</p>
              )}
            </div>
            <div className="space-y-2">
              <Label>รหัสผ่าน</Label>
              <Input
                type="password"
                value={form.password}
                onChange={(e) => {
                  setForm({ ...form, password: e.target.value });
                  clearError("password");
                }}
                placeholder="อย่างน้อย 6 ตัวอักษร"
                className={`bg-slate-700/50 border-slate-600 ${errors.password ? "border-red-500" : ""}`}
              />
              {errors.password && (
                <p className="text-xs text-red-400">{errors.password}</p>
              )}
            </div>
            <div className="space-y-2">
              <Label>ตำแหน่ง</Label>
              <select
                value={form.role}
                onChange={(e) => setForm({ ...form, role: e.target.value })}
                className="w-full h-10 rounded-md bg-slate-700/50 border border-slate-600 px-3 text-sm"
              >
                <option value="EMPLOYEE">ลูกจ้าง</option>
                <option value="MANAGER">ผู้จัดการ</option>
              </select>
            </div>
            <Button
              type="submit"
              className="w-full bg-linear-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700"
              disabled={loading}
            >
              {loading ? "กำลังสร้าง..." : "สร้างบัญชี"}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
