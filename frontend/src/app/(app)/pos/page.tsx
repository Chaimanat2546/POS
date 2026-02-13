"use client";
import { useState, useEffect, useRef, useCallback } from "react";
import { useAuth } from "@/lib/auth";
import api from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Separator } from "@/components/ui/separator";
import { toast } from "sonner";
import {
  Search,
  Plus,
  Minus,
  Trash2,
  CreditCard,
  Banknote,
  QrCode,
  X,
  ShoppingCart,
} from "lucide-react";

interface Product {
  id: number;
  barcode: string;
  name: string;
  price: number;
  image_url?: string;
  stock_quantity: number;
}

interface CartItem {
  product: Product;
  quantity: number;
}

export default function POSPage() {
  const { user } = useAuth();
  const [cart, setCart] = useState<CartItem[]>([]);
  const [barcodeInput, setBarcodeInput] = useState("");
  const [products, setProducts] = useState<Product[]>([]);
  const [search, setSearch] = useState("");
  const [shift, setShift] = useState<any>(null);
  const [showCashDialog, setShowCashDialog] = useState(false);
  const [showPromptPayDialog, setShowPromptPayDialog] = useState(false);
  const [cashReceived, setCashReceived] = useState("");
  const [promptPayQR, setPromptPayQR] = useState("");
  const [processing, setProcessing] = useState(false);
  const barcodeRef = useRef<HTMLInputElement>(null);

  const total = cart.reduce(
    (sum, item) => sum + Number(item.product.price) * item.quantity,
    0,
  );

  useEffect(() => {
    loadProducts();
    loadCurrentShift();
  }, []);

  // Listen for barcode scanner (keyboard input)
  useEffect(() => {
    let buffer = "";
    let timeout: NodeJS.Timeout;
    const handler = (e: KeyboardEvent) => {
      if (document.activeElement?.tagName === "INPUT") return;
      if (e.key === "Enter" && buffer.length > 3) {
        handleBarcodeScan(buffer);
        buffer = "";
      } else if (e.key.length === 1) {
        buffer += e.key;
        clearTimeout(timeout);
        timeout = setTimeout(() => {
          buffer = "";
        }, 200);
      }
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [cart]);

  const loadProducts = async (q?: string) => {
    try {
      const res = await api.get("/products", { params: { search: q } });
      setProducts(res.data);
    } catch {}
  };

  const loadCurrentShift = async () => {
    try {
      const res = await api.get("/shifts/current");
      setShift(res.data);
    } catch {}
  };

  const handleBarcodeScan = async (code: string) => {
    try {
      const res = await api.get(`/products/barcode/${code}`);
      if (res.data) addToCart(res.data);
      else toast.error("ไม่พบสินค้า");
    } catch {
      toast.error("ไม่พบสินค้า");
    }
  };

  const handleBarcodeSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (barcodeInput.trim()) {
      handleBarcodeScan(barcodeInput.trim());
      setBarcodeInput("");
      barcodeRef.current?.focus();
    }
  };

  const addToCart = (product: Product) => {
    setCart((prev) => {
      const existing = prev.find((i) => i.product.id === product.id);
      if (existing) {
        if (existing.quantity >= product.stock_quantity) {
          toast.error("สินค้าในสต็อกไม่เพียงพอ");
          return prev;
        }
        return prev.map((i) =>
          i.product.id === product.id ? { ...i, quantity: i.quantity + 1 } : i,
        );
      }
      return [...prev, { product, quantity: 1 }];
    });
  };

  const updateQuantity = (productId: number, delta: number) => {
    setCart((prev) =>
      prev.map((i) => {
        if (i.product.id !== productId) return i;
        const newQty = i.quantity + delta;
        if (newQty <= 0) return i;
        if (newQty > i.product.stock_quantity) {
          toast.error("สินค้าในสต็อกไม่เพียงพอ");
          return i;
        }
        return { ...i, quantity: newQty };
      }),
    );
  };

  const removeFromCart = (productId: number) => {
    setCart((prev) => prev.filter((i) => i.product.id !== productId));
  };

  const handleCashPayment = async () => {
    if (!shift) {
      toast.error("กรุณาเปิดกะก่อน");
      return;
    }
    const received = parseFloat(cashReceived);
    if (isNaN(received) || received < total) {
      toast.error("จำนวนเงินไม่เพียงพอ");
      return;
    }

    setProcessing(true);
    try {
      await api.post("/sales", {
        shift_id: shift.id,
        items: cart.map((i) => ({
          product_id: i.product.id,
          quantity: i.quantity,
        })),
        payment_method: "CASH",
        amount_paid: received,
      });
      const change = received - total;
      toast.success(`ชำระเงินสำเร็จ — เงินทอน ฿${change.toLocaleString()}`);
      setCart([]);
      setCashReceived("");
      setShowCashDialog(false);
      loadProducts();
    } catch (err: any) {
      toast.error(err.response?.data?.message || "เกิดข้อผิดพลาด");
    } finally {
      setProcessing(false);
    }
  };

  const handlePromptPay = async () => {
    if (!shift) {
      toast.error("กรุณาเปิดกะก่อน");
      return;
    }
    try {
      const res = await api.post("/sales/promptpay-qr", { amount: total });
      setPromptPayQR(res.data.qr);
      setShowPromptPayDialog(true);
    } catch (err: any) {
      toast.error(err.response?.data?.message || "ไม่สามารถสร้าง QR ได้");
    }
  };

  const confirmPromptPay = async () => {
    setProcessing(true);
    try {
      await api.post("/sales", {
        shift_id: shift.id,
        items: cart.map((i) => ({
          product_id: i.product.id,
          quantity: i.quantity,
        })),
        payment_method: "PROMPTPAY",
        amount_paid: total,
      });
      toast.success("ชำระเงิน PromptPay สำเร็จ");
      setCart([]);
      setShowPromptPayDialog(false);
      setPromptPayQR("");
      loadProducts();
    } catch (err: any) {
      toast.error(err.response?.data?.message || "เกิดข้อผิดพลาด");
    } finally {
      setProcessing(false);
    }
  };

  const quickAmounts = [20, 50, 100, 500, 1000];

  return (
    <div className="flex h-[calc(100vh-49px)] lg:h-screen">
      {/* Left: Products */}
      <div className="flex-1 flex flex-col p-4 overflow-hidden">
        {/* Barcode input */}
        <form onSubmit={handleBarcodeSubmit} className="flex gap-2 mb-4">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <Input
              ref={barcodeRef}
              value={barcodeInput}
              onChange={(e) => {
                setBarcodeInput(e.target.value);
                loadProducts(e.target.value);
              }}
              placeholder="🔍 สแกน Barcode หรือค้นหาสินค้า..."
              className="pl-9 bg-slate-800/50 border-slate-700"
              autoFocus
            />
          </div>
          <Button type="submit" variant="secondary">
            สแกน
          </Button>
        </form>

        {!shift && (
          <div className="bg-amber-500/10 border border-amber-500/30 rounded-lg p-3 mb-4 text-amber-400 text-sm">
            ⚠️ คุณยังไม่ได้เปิดกะ — กรุณา
            <a href="/shift/open" className="underline font-medium ml-1">
              เปิดกะก่อน
            </a>
          </div>
        )}

        {/* Product grid */}
        <div className="flex-1 overflow-auto">
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-5 gap-3">
            {products.map((product) => (
              <button
                key={product.id}
                onClick={() => addToCart(product)}
                className="group bg-slate-800/50 border border-slate-700/50 rounded-xl p-3 text-left hover:border-blue-500/50 hover:bg-slate-700/50 transition-all duration-200"
              >
                {product.image_url ? (
                  <img
                    src={`http://localhost:3001${product.image_url}`}
                    alt={product.name}
                    className="w-full h-20 object-cover rounded-lg mb-2 bg-slate-700"
                  />
                ) : (
                  <div className="w-full h-20 bg-slate-700/50 rounded-lg mb-2 flex items-center justify-center">
                    <Package className="w-8 h-8 text-slate-500" />
                  </div>
                )}
                <p className="text-sm font-medium truncate">{product.name}</p>
                <div className="flex justify-between items-center mt-1">
                  <span className="text-blue-400 font-bold text-sm">
                    ฿{Number(product.price).toLocaleString()}
                  </span>
                  <Badge variant="outline" className="text-xs">
                    {product.stock_quantity}
                  </Badge>
                </div>
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Right: Cart */}
      <div className="w-80 lg:w-96 border-l border-slate-700/50 bg-slate-800/30 flex flex-col">
        <div className="p-4 border-b border-slate-700/50">
          <div className="flex items-center gap-2">
            <ShoppingCart className="w-5 h-5 text-blue-400" />
            <h3 className="font-bold text-lg">ตะกร้า</h3>
            <Badge className="ml-auto">{cart.length} รายการ</Badge>
          </div>
        </div>

        <div className="flex-1 overflow-auto p-3 space-y-2">
          {cart.length === 0 ? (
            <div className="text-center text-slate-500 py-12">
              <ShoppingCart className="w-12 h-12 mx-auto mb-2 opacity-30" />
              <p className="text-sm">ยังไม่มีสินค้าในตะกร้า</p>
            </div>
          ) : (
            cart.map((item) => (
              <div
                key={item.product.id}
                className="bg-slate-800/50 rounded-lg p-3 border border-slate-700/30"
              >
                <div className="flex justify-between mb-2">
                  <span className="text-sm font-medium truncate flex-1">
                    {item.product.name}
                  </span>
                  <button
                    onClick={() => removeFromCart(item.product.id)}
                    className="text-slate-500 hover:text-red-400 ml-2"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Button
                      size="icon"
                      variant="outline"
                      className="h-7 w-7"
                      onClick={() => updateQuantity(item.product.id, -1)}
                    >
                      <Minus className="w-3 h-3" />
                    </Button>
                    <span className="text-sm font-bold w-8 text-center">
                      {item.quantity}
                    </span>
                    <Button
                      size="icon"
                      variant="outline"
                      className="h-7 w-7"
                      onClick={() => updateQuantity(item.product.id, 1)}
                    >
                      <Plus className="w-3 h-3" />
                    </Button>
                  </div>
                  <span className="text-sm font-bold text-blue-400">
                    ฿
                    {(
                      Number(item.product.price) * item.quantity
                    ).toLocaleString()}
                  </span>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Total + Payment */}
        <div className="p-4 border-t border-slate-700/50 space-y-3">
          <div className="flex justify-between items-center">
            <span className="text-slate-400">รวมทั้งหมด</span>
            <span className="text-2xl font-bold text-green-400">
              ฿{total.toLocaleString()}
            </span>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <Button
              onClick={() => {
                setCashReceived("");
                setShowCashDialog(true);
              }}
              disabled={cart.length === 0 || !shift}
              className="bg-green-600 hover:bg-green-700 gap-2"
            >
              <Banknote className="w-4 h-4" /> เงินสด
            </Button>
            <Button
              onClick={handlePromptPay}
              disabled={cart.length === 0 || !shift}
              className="bg-blue-600 hover:bg-blue-700 gap-2"
            >
              <QrCode className="w-4 h-4" /> PromptPay
            </Button>
          </div>
        </div>
      </div>

      {/* Cash Dialog */}
      <Dialog open={showCashDialog} onOpenChange={setShowCashDialog}>
        <DialogContent className="bg-slate-800 border-slate-700">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Banknote className="w-5 h-5" /> ชำระเงินสด
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="text-center">
              <p className="text-slate-400 text-sm">ยอดรวม</p>
              <p className="text-3xl font-bold text-green-400">
                ฿{total.toLocaleString()}
              </p>
            </div>
            <div>
              <label className="text-sm text-slate-400">เงินที่รับ</label>
              <Input
                type="number"
                value={cashReceived}
                onChange={(e) => setCashReceived(e.target.value)}
                placeholder="กรอกจำนวนเงิน"
                className="text-center text-xl h-14 bg-slate-700/50 border-slate-600"
                autoFocus
              />
            </div>
            <div className="flex flex-wrap gap-2 justify-center">
              {quickAmounts.map((amt) => (
                <Button
                  key={amt}
                  variant="outline"
                  size="sm"
                  onClick={() => setCashReceived(String(amt))}
                  className="border-slate-600"
                >
                  ฿{amt}
                </Button>
              ))}
              <Button
                variant="outline"
                size="sm"
                onClick={() => setCashReceived(String(total))}
                className="border-green-600 text-green-400"
              >
                พอดี
              </Button>
            </div>
            {cashReceived && parseFloat(cashReceived) >= total && (
              <div className="text-center bg-green-500/10 rounded-lg p-3 border border-green-500/30">
                <p className="text-sm text-slate-400">เงินทอน</p>
                <p className="text-2xl font-bold text-green-400">
                  ฿{(parseFloat(cashReceived) - total).toLocaleString()}
                </p>
              </div>
            )}
          </div>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setShowCashDialog(false)}>
              ยกเลิก
            </Button>
            <Button
              onClick={handleCashPayment}
              disabled={
                processing || !cashReceived || parseFloat(cashReceived) < total
              }
              className="bg-green-600 hover:bg-green-700"
            >
              {processing ? "กำลังบันทึก..." : "ยืนยันชำระเงิน"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* PromptPay Dialog */}
      <Dialog open={showPromptPayDialog} onOpenChange={setShowPromptPayDialog}>
        <DialogContent className="bg-slate-800 border-slate-700 max-w-sm">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <QrCode className="w-5 h-5" /> PromptPay
            </DialogTitle>
          </DialogHeader>
          <div className="text-center space-y-4">
            <p className="text-3xl font-bold text-blue-400">
              ฿{total.toLocaleString()}
            </p>
            {promptPayQR && (
              <div className="bg-white rounded-xl p-4 inline-block mx-auto">
                <img
                  src={promptPayQR}
                  alt="PromptPay QR"
                  className="w-64 h-64"
                />
              </div>
            )}
            <p className="text-sm text-slate-400">
              ให้ลูกค้าสแกน QR Code เพื่อชำระเงิน
            </p>
          </div>
          <DialogFooter className="flex gap-2">
            <Button
              variant="ghost"
              onClick={() => setShowPromptPayDialog(false)}
            >
              ยกเลิก
            </Button>
            <Button
              onClick={confirmPromptPay}
              disabled={processing}
              className="bg-blue-600 hover:bg-blue-700"
            >
              {processing ? "กำลังบันทึก..." : "✅ ยืนยันรับเงินแล้ว"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function Package(props: any) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      {...props}
    >
      <path d="M16.5 9.4 7.55 4.24" />
      <path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z" />
      <polyline points="3.29 7 12 12 20.71 7" />
      <line x1="12" x2="12" y1="22" y2="12" />
    </svg>
  );
}
