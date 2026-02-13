"use client";
import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import api from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { toast } from "sonner";
import {
  Plus,
  Search,
  Pencil,
  Trash2,
  Package,
  Loader2,
  Camera,
  ImagePlus,
} from "lucide-react";
import { useRef } from "react";

interface Product {
  id: number;
  barcode: string;
  name: string;
  price: number;
  stock_quantity: number;
  image_url?: string;
}

export default function ProductsPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [search, setSearch] = useState("");
  const [showDialog, setShowDialog] = useState(false);
  const [editing, setEditing] = useState<Product | null>(null);
  const [form, setForm] = useState({
    barcode: "",
    name: "",
    price: "",
    stock_quantity: "",
  });
  const [loading, setLoading] = useState(false);
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [barcodeChecking, setBarcodeChecking] = useState(false);
  const [nameChecking, setNameChecking] = useState(false);
  const [noBarcode, setNoBarcode] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const cameraInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    loadProducts();
  }, []);

  const loadProducts = async (q?: string) => {
    try {
      const res = await api.get("/products", { params: { search: q } });
      setProducts(res.data);
    } catch {}
  };

  const handleSearch = (val: string) => {
    setSearch(val);
    loadProducts(val);
  };

  const openNew = () => {
    setEditing(null);
    setNoBarcode(false);
    setForm({ barcode: "", name: "", price: "", stock_quantity: "" });
    setImageFile(null);
    setImagePreview(null);
    setShowDialog(true);
  };

  const openNewNoBarcode = () => {
    setEditing(null);
    setNoBarcode(true);
    setForm({ barcode: "", name: "", price: "", stock_quantity: "" });
    setImageFile(null);
    setImagePreview(null);
    setShowDialog(true);
  };

  const handleImageSelect = (file: File | null) => {
    setImageFile(file);
    if (file) {
      const reader = new FileReader();
      reader.onload = (e) => setImagePreview(e.target?.result as string);
      reader.readAsDataURL(file);
    } else {
      setImagePreview(null);
    }
  };

  const openEdit = (p: Product) => {
    setEditing(p);
    setForm({
      barcode: p.barcode,
      name: p.name,
      price: String(p.price),
      stock_quantity: String(p.stock_quantity),
    });
    setImageFile(null);
    setShowDialog(true);
  };

  const lookupBarcode = async (barcode: string) => {
    if (!barcode || editing) return;
    setBarcodeChecking(true);
    try {
      const res = await api.get(`/products/barcode/${barcode}`);
      if (res.data) {
        setEditing(res.data);
        setForm({
          barcode: res.data.barcode,
          name: res.data.name,
          price: String(res.data.price),
          stock_quantity: String(res.data.stock_quantity),
        });
        toast.info(`พบสินค้า "${res.data.name}" — จะอัปเดตแทนการเพิ่มใหม่`);
      }
    } catch {}
    setBarcodeChecking(false);
  };

  const lookupName = async (name: string) => {
    if (!name || editing) return;
    setNameChecking(true);
    try {
      const res = await api.get(`/products/name/${encodeURIComponent(name)}`);
      if (res.data) {
        setEditing(res.data);
        setForm({
          barcode: res.data.barcode || "",
          name: res.data.name,
          price: String(res.data.price),
          stock_quantity: String(res.data.stock_quantity),
        });
        toast.info(`พบสินค้า "${res.data.name}" — จะอัปเดตแทนการเพิ่มใหม่`);
      }
    } catch {}
    setNameChecking(false);
  };

  const validateProduct = () => {
    const e: Record<string, string> = {};
    if (!form.name.trim()) e.name = "กรุณากรอกชื่อสินค้า";
    else if (form.name.length > 200)
      e.name = "ชื่อสินค้าต้องไม่เกิน 200 ตัวอักษร";
    if (
      !form.price ||
      isNaN(parseFloat(form.price)) ||
      parseFloat(form.price) <= 0
    )
      e.price = "ราคาต้องมากกว่า 0";
    if (
      form.stock_quantity &&
      (isNaN(parseInt(form.stock_quantity)) ||
        parseInt(form.stock_quantity) < 0)
    )
      e.stock_quantity = "จำนวนสต็อกต้องไม่ติดลบ";
    return e;
  };

  const [formErrors, setFormErrors] = useState<
    Record<string, string | undefined>
  >({});

  const handleSubmit = async () => {
    const errs = validateProduct();
    setFormErrors(errs);
    if (Object.keys(errs).length > 0) return;

    setLoading(true);
    try {
      const data: any = {
        name: form.name,
        price: parseFloat(form.price),
        stock_quantity: parseInt(form.stock_quantity) || 0,
      };
      if (form.barcode) data.barcode = form.barcode;
      let productId: number;

      if (editing) {
        const res = await api.patch(`/products/${editing.id}`, data);
        productId = editing.id;
        toast.success("แก้ไขสินค้าสำเร็จ");
      } else {
        const res = await api.post("/products", data);
        productId = res.data.id;
        toast.success("เพิ่มสินค้าสำเร็จ");
      }

      if (imageFile) {
        const formData = new FormData();
        formData.append("image", imageFile);
        await api.post(`/products/${productId}/image`, formData, {
          headers: { "Content-Type": "multipart/form-data" },
        });
      }

      setShowDialog(false);
      loadProducts(search);
    } catch (err: any) {
      toast.error(err.response?.data?.message || "เกิดข้อผิดพลาด");
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id: number) => {
    if (!confirm("ต้องการลบสินค้านี้?")) return;
    try {
      await api.delete(`/products/${id}`);
      toast.success("ลบสินค้าสำเร็จ");
      loadProducts(search);
    } catch {
      toast.error("ลบไม่สำเร็จ");
    }
  };

  return (
    <div className="p-4 lg:p-6 space-y-4">
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <h1 className="text-2xl font-bold">🏪 จัดการสินค้า</h1>
        <div className="flex gap-2">
          <Button
            onClick={openNew}
            className="bg-linear-to-r from-blue-600 to-purple-600 gap-2"
          >
            <Plus className="w-4 h-4" /> เพิ่ม (มี Barcode)
          </Button>
          <Button
            onClick={openNewNoBarcode}
            variant="outline"
            className="gap-2 border-slate-600 hover:bg-slate-700"
          >
            <Plus className="w-4 h-4" /> เพิ่ม (ไม่มี Barcode)
          </Button>
        </div>
      </div>

      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
        <Input
          value={search}
          onChange={(e) => handleSearch(e.target.value)}
          placeholder="ค้นหาชื่อสินค้าหรือ barcode..."
          className="pl-9 bg-slate-800/50 border-slate-700"
        />
      </div>

      <div className="bg-slate-800/30 rounded-xl border border-slate-700/50 overflow-hidden">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-slate-700/50 text-slate-400">
              <th className="px-4 py-3 text-left">สินค้า</th>
              <th className="px-4 py-3 text-left hidden sm:table-cell">
                Barcode
              </th>
              <th className="px-4 py-3 text-right">ราคา</th>
              <th className="px-4 py-3 text-right">สต็อก</th>
              <th className="px-4 py-3 text-right">จัดการ</th>
            </tr>
          </thead>
          <tbody>
            {products.map((p) => (
              <tr
                key={p.id}
                className="border-b border-slate-700/30 hover:bg-slate-700/20"
              >
                <td className="px-4 py-3">
                  <div className="flex items-center gap-3">
                    {p.image_url ? (
                      <img
                        src={`http://localhost:3001${p.image_url}`}
                        className="w-10 h-10 rounded-lg object-cover bg-slate-700"
                      />
                    ) : (
                      <div className="w-10 h-10 bg-slate-700/50 rounded-lg flex items-center justify-center">
                        <Package className="w-4 h-4 text-slate-500" />
                      </div>
                    )}
                    <span className="font-medium">{p.name}</span>
                  </div>
                </td>
                <td className="px-4 py-3 hidden sm:table-cell font-mono text-slate-400">
                  {p.barcode}
                </td>
                <td className="px-4 py-3 text-right text-blue-400 font-bold">
                  ฿{Number(p.price).toLocaleString()}
                </td>
                <td className="px-4 py-3 text-right">
                  <Badge
                    variant={
                      p.stock_quantity > 10
                        ? "default"
                        : p.stock_quantity > 0
                          ? "secondary"
                          : "destructive"
                    }
                  >
                    {p.stock_quantity}
                  </Badge>
                </td>
                <td className="px-4 py-3 text-right">
                  <div className="flex gap-1 justify-end">
                    <Button
                      size="icon"
                      variant="ghost"
                      onClick={() => openEdit(p)}
                      className="h-8 w-8"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                    </Button>
                    <Button
                      size="icon"
                      variant="ghost"
                      onClick={() => handleDelete(p.id)}
                      className="h-8 w-8 text-red-400 hover:text-red-300"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </Button>
                  </div>
                </td>
              </tr>
            ))}
            {products.length === 0 && (
              <tr>
                <td
                  colSpan={5}
                  className="px-4 py-12 text-center text-slate-500"
                >
                  ไม่พบสินค้า
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <Dialog open={showDialog} onOpenChange={setShowDialog}>
        <DialogContent className="bg-slate-800 border-slate-700">
          <DialogHeader>
            <DialogTitle>
              {editing ? "แก้ไขสินค้า" : "เพิ่มสินค้าใหม่"}
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-3">
            {/* Barcode section - only show if not noBarcode mode */}
            {!noBarcode && (
              <div>
                <label className="text-sm text-slate-400 flex items-center gap-2">
                  Barcode
                  {barcodeChecking && (
                    <Loader2 className="w-3 h-3 animate-spin text-blue-400" />
                  )}
                  {editing && !barcodeChecking && (
                    <Badge
                      variant="secondary"
                      className="text-[10px] px-1.5 py-0 bg-yellow-500/20 text-yellow-400"
                    >
                      แก้ไขสินค้าที่มีอยู่
                    </Badge>
                  )}
                </label>
                <Input
                  value={form.barcode}
                  onChange={(e) => {
                    setForm({ ...form, barcode: e.target.value });
                    if (editing) setEditing(null);
                  }}
                  onBlur={() => lookupBarcode(form.barcode)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") lookupBarcode(form.barcode);
                  }}
                  placeholder="สแกนหรือพิมพ์ barcode..."
                  className="bg-slate-700/50 border-slate-600"
                  autoFocus
                />
              </div>
            )}
            {noBarcode && (
              <div className="bg-slate-700/20 rounded-lg p-2 text-xs text-slate-400 text-center">
                📦 เพิ่มสินค้าแบบไม่มี Barcode
              </div>
            )}
            <div>
              <label className="text-sm text-slate-400 flex items-center gap-2">
                ชื่อสินค้า
                {nameChecking && (
                  <Loader2 className="w-3 h-3 animate-spin text-blue-400" />
                )}
                {editing && !nameChecking && noBarcode && (
                  <Badge
                    variant="secondary"
                    className="text-[10px] px-1.5 py-0 bg-yellow-500/20 text-yellow-400"
                  >
                    แก้ไขสินค้าที่มีอยู่
                  </Badge>
                )}
              </label>
              <Input
                value={form.name}
                onChange={(e) => {
                  setForm({ ...form, name: e.target.value });
                  setFormErrors((p) => ({ ...p, name: undefined }));
                  if (editing && noBarcode) setEditing(null);
                }}
                onBlur={() => {
                  if (noBarcode) lookupName(form.name);
                }}
                className={`bg-slate-700/50 border-slate-600 ${formErrors.name ? "border-red-500" : ""}`}
                autoFocus={noBarcode}
              />
              {formErrors.name && (
                <p className="text-xs text-red-400 mt-1">{formErrors.name}</p>
              )}
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-sm text-slate-400">ราคา (บาท)</label>
                <Input
                  type="number"
                  min="0.01"
                  step="0.01"
                  value={form.price}
                  onChange={(e) => {
                    setForm({ ...form, price: e.target.value });
                    setFormErrors((p) => ({ ...p, price: undefined }));
                  }}
                  className={`bg-slate-700/50 border-slate-600 ${formErrors.price ? "border-red-500" : ""}`}
                />
                {formErrors.price && (
                  <p className="text-xs text-red-400 mt-1">
                    {formErrors.price}
                  </p>
                )}
              </div>
              <div>
                <label className="text-sm text-slate-400">จำนวนสต็อก</label>
                <Input
                  type="number"
                  min="0"
                  value={form.stock_quantity}
                  onChange={(e) => {
                    setForm({ ...form, stock_quantity: e.target.value });
                    setFormErrors((p) => ({ ...p, stock_quantity: undefined }));
                  }}
                  className={`bg-slate-700/50 border-slate-600 ${formErrors.stock_quantity ? "border-red-500" : ""}`}
                />
                {formErrors.stock_quantity && (
                  <p className="text-xs text-red-400 mt-1">
                    {formErrors.stock_quantity}
                  </p>
                )}
              </div>
            </div>
            {/* Image upload — file + camera */}
            <div>
              <label className="text-sm text-slate-400 mb-2 block">
                รูปสินค้า
              </label>
              {imagePreview && (
                <div className="mb-2 relative w-20 h-20">
                  <img
                    src={imagePreview}
                    className="w-20 h-20 rounded-lg object-cover border border-slate-600"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      setImageFile(null);
                      setImagePreview(null);
                    }}
                    className="absolute -top-1.5 -right-1.5 bg-red-500 text-white rounded-full w-5 h-5 text-xs flex items-center justify-center hover:bg-red-600"
                  >
                    ×
                  </button>
                </div>
              )}
              <div className="flex gap-2">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) =>
                    handleImageSelect(e.target.files?.[0] || null)
                  }
                />
                <input
                  ref={cameraInputRef}
                  type="file"
                  accept="image/*"
                  capture="environment"
                  className="hidden"
                  onChange={(e) =>
                    handleImageSelect(e.target.files?.[0] || null)
                  }
                />
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="gap-2 border-slate-600 flex-1"
                  onClick={() => fileInputRef.current?.click()}
                >
                  <ImagePlus className="w-4 h-4" /> เลือกไฟล์
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="gap-2 border-slate-600 flex-1"
                  onClick={() => cameraInputRef.current?.click()}
                >
                  <Camera className="w-4 h-4" /> ถ่ายรูป
                </Button>
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setShowDialog(false)}>
              ยกเลิก
            </Button>
            <Button
              onClick={handleSubmit}
              disabled={loading || !form.name || !form.price}
              className="bg-blue-600 hover:bg-blue-700"
            >
              {loading ? "กำลังบันทึก..." : editing ? "บันทึก" : "เพิ่มสินค้า"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
