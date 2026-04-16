"use client"

import { useEffect, useRef, useState } from "react"
import Image from "next/image"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { Loader2, Package, Plus, AlertTriangle, ShieldCheck, Info } from "lucide-react"
import { retailerNavItems } from "@/lib/retailer-nav"
import { DashboardShell } from "@/components/revival/dashboard-shell"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Separator } from "@/components/ui/separator"
import { toast } from "sonner"
import { BillOcrPanel } from "@/features/bill/bill-ocr-panel"
import { CATALOG_API_REFRESH_EVENT } from "@/hooks/use-catalog-products"

const PRODUCT_IMAGE_SLOTS = 4

export default function AddProductPage() {
  const router = useRouter()
  const [submitting, setSubmitting] = useState(false)
  const [form, setForm] = useState({
    productName: "",
    category: "",
    quantity: "",
    mrp: "",
    purchasePrice: "",
    sellingPrice: "",
    description: "",
  })

  const [productImageFiles, setProductImageFiles] = useState<(File | null)[]>(
    () => Array.from({ length: PRODUCT_IMAGE_SLOTS }, () => null)
  )
  const [productImagePreviews, setProductImagePreviews] = useState<(string | null)[]>(
    () => Array.from({ length: PRODUCT_IMAGE_SLOTS }, () => null)
  )
  const previewsRef = useRef(productImagePreviews)
  previewsRef.current = productImagePreviews

  useEffect(() => {
    return () => {
      previewsRef.current.forEach((url) => {
        if (url) URL.revokeObjectURL(url)
      })
    }
  }, [])

  const onProductImageSelected = (slotIndex: number, file: File | null) => {
    if (!file) return
    if (!file.type.startsWith("image/")) {
      toast.error("Please choose an image (JPG, PNG, WebP, etc.)")
      return
    }
    setProductImageFiles((prev) => {
      const n = [...prev]
      n[slotIndex] = file
      return n
    })
    setProductImagePreviews((prev) => {
      const next = [...prev]
      if (next[slotIndex]) URL.revokeObjectURL(next[slotIndex]!)
      next[slotIndex] = URL.createObjectURL(file)
      return next
    })
  }

  const handleSubmit = async () => {
    if (!form.productName.trim()) {
      toast.error("Product name is required.")
      return
    }
    if (!form.category) {
      toast.error("Please select a category.")
      return
    }
    const mrp = Number(form.mrp)
    const sp = Number(form.sellingPrice)
    let pp = Number(form.purchasePrice)
    if (!(mrp > 0) || !(sp > 0)) {
      toast.error("Enter valid MRP and selling price.")
      return
    }
    if (sp > mrp) {
      toast.error("Selling price cannot exceed MRP.")
      return
    }
    if (!Number.isFinite(pp) || pp <= 0) {
      pp = Math.round(sp * 0.65)
    }

    setSubmitting(true)
    try {
      const fd = new FormData()
      fd.set("title", form.productName.trim())
      fd.set("description", form.description.trim())
      fd.set("categorySlug", form.category)
      fd.set("mrp", String(mrp))
      fd.set("purchasePrice", String(pp))
      fd.set("sellingPrice", String(sp))
      fd.set(
        "stock",
        String(Math.max(0, Math.floor(Number(form.quantity) || 0)))
      )
      productImageFiles.forEach((f, i) => {
        if (f) fd.set(`image${i}`, f)
      })

      const res = await fetch("/api/retailer/products", {
        method: "POST",
        body: fd,
        credentials: "include",
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) {
        toast.error(
          typeof data.error === "string" ? data.error : "Could not add product."
        )
        return
      }
      if (typeof window !== "undefined") {
        window.dispatchEvent(new Event(CATALOG_API_REFRESH_EVENT))
      }
      toast.success("Product live on the website. Track it under My Products.")
      router.push("/retailer/products")
    } catch {
      toast.error("Network error — try again.")
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <DashboardShell title="Add New Product" role="retailer" navItems={retailerNavItems}>
      {/* Info banner */}
      <div className="mb-6 flex items-start gap-3 rounded-xl border border-revival-deep-blue/20 bg-revival-deep-blue/5 p-4">
        <Info className="mt-0.5 h-5 w-5 shrink-0 text-revival-deep-blue" />
        <div>
          <p className="text-sm font-medium text-foreground">Verification process</p>
          <p className="mt-0.5 text-xs text-muted-foreground">
            Upload your purchase bill and product details. OCR and fraud checks run when that pipeline is connected;
            managers can complete approval in your process.
          </p>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2 space-y-6">
          <BillOcrPanel
            form={{
              mrp: form.mrp,
              purchasePrice: form.purchasePrice,
              sellingPrice: form.sellingPrice,
            }}
          />

          <div className="flex items-start gap-2 rounded-lg bg-revival-orange/5 p-3">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-revival-orange" />
            <div className="text-xs text-muted-foreground">
              <p className="font-medium text-foreground">Important:</p>
              <ul className="mt-1 list-disc pl-4 space-y-0.5">
                <li>Bill must be original, not AI-generated</li>
                <li>Product name and price must match the bill</li>
                <li>Fake bills will result in account suspension</li>
              </ul>
            </div>
          </div>

          {/* Product Details */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <Package className="h-4 w-4 text-revival-deep-blue" />
                Step 2: Product Details
              </CardTitle>
              <CardDescription>
                Enter accurate product information matching your purchase bill
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-2 sm:col-span-2">
                  <Label htmlFor="productName">Product Name</Label>
                  <Input
                    id="productName"
                    placeholder="e.g., boAt Rockerz 450 Bluetooth Headphone"
                    value={form.productName}
                    onChange={(e) =>
                      setForm({ ...form, productName: e.target.value })
                    }
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="category">Category</Label>
                  <Select
                    value={form.category}
                    onValueChange={(v) => setForm({ ...form, category: v })}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select category" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="electronics">Electronics</SelectItem>
                      <SelectItem value="fashion">Fashion</SelectItem>
                      <SelectItem value="home-kitchen">Home & Kitchen</SelectItem>
                      <SelectItem value="beauty-personal-care">
                        Beauty & Personal Care
                      </SelectItem>
                      <SelectItem value="sports-fitness">Sports & Fitness</SelectItem>
                      <SelectItem value="books-stationery">Books & Stationery</SelectItem>
                      <SelectItem value="toys-games">Toys & Games</SelectItem>
                      <SelectItem value="footwear">Footwear</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="quantity">Quantity Available</Label>
                  <Input
                    id="quantity"
                    type="number"
                    placeholder="e.g., 50"
                    value={form.quantity}
                    onChange={(e) =>
                      setForm({ ...form, quantity: e.target.value })
                    }
                  />
                </div>
              </div>

              <Separator />

              <div className="grid gap-4 sm:grid-cols-3">
                <div className="space-y-2">
                  <Label htmlFor="mrp">MRP ({"₹"})</Label>
                  <Input
                    id="mrp"
                    type="number"
                    placeholder="e.g., 3990"
                    value={form.mrp}
                    onChange={(e) => setForm({ ...form, mrp: e.target.value })}
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="purchasePrice">Purchase Price ({"₹"})</Label>
                  <Input
                    id="purchasePrice"
                    type="number"
                    placeholder="As on bill"
                    value={form.purchasePrice}
                    onChange={(e) =>
                      setForm({ ...form, purchasePrice: e.target.value })
                    }
                  />
                  <p className="text-[10px] text-muted-foreground">
                    Must match the bill amount
                  </p>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="sellingPrice">Selling Price on Revival ({"₹"})</Label>
                  <Input
                    id="sellingPrice"
                    type="number"
                    placeholder="Your selling price"
                    value={form.sellingPrice}
                    onChange={(e) =>
                      setForm({ ...form, sellingPrice: e.target.value })
                    }
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="description">Product Description</Label>
                <Textarea
                  id="description"
                  placeholder="Describe your product in detail..."
                  rows={4}
                  value={form.description}
                  onChange={(e) =>
                    setForm({ ...form, description: e.target.value })
                  }
                />
              </div>

              {/* Product Images */}
              <div className="space-y-2">
                <Label>Product Images</Label>
                <div className="grid grid-cols-4 gap-3">
                  {Array.from({ length: PRODUCT_IMAGE_SLOTS }, (_, i) => {
                    const slot = i + 1
                    const id = `product-image-${i}`
                    const preview = productImagePreviews[i]
                    return (
                      <div key={id} className="relative">
                        <input
                          type="file"
                          id={id}
                          accept="image/jpeg,image/png,image/webp,image/gif,image/heic"
                          className="sr-only"
                          onChange={(e) => {
                            onProductImageSelected(i, e.target.files?.[0] ?? null)
                            e.target.value = ""
                          }}
                        />
                        <label
                          htmlFor={id}
                          className="flex aspect-square cursor-pointer items-center justify-center overflow-hidden rounded-lg border-2 border-dashed border-border bg-secondary/30 transition-colors hover:border-revival-deep-blue/30"
                        >
                          {preview ? (
                            <Image
                              src={preview}
                              alt={`Product ${slot}`}
                              width={200}
                              height={200}
                              className="h-full w-full object-cover"
                              unoptimized
                            />
                          ) : (
                            <div className="text-center px-1">
                              <Plus className="mx-auto h-5 w-5 text-muted-foreground" />
                              <span className="mt-1 block text-[10px] text-muted-foreground">
                                Image {slot}
                              </span>
                            </div>
                          )}
                        </label>
                      </div>
                    )
                  })}
                </div>
              </div>

              <Separator />

              <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
                <p className="text-xs text-muted-foreground">
                  Submit to publish this listing — it appears on the main website for customers.
                  Bill verification can still update the verified badge later.
                </p>
                <div className="flex flex-wrap gap-2">
                  {submitting ? (
                    <Button variant="outline" type="button" disabled>
                      My products
                    </Button>
                  ) : (
                    <Button variant="outline" type="button" asChild>
                      <Link href="/retailer/products">My products</Link>
                    </Button>
                  )}
                  <Button
                    type="button"
                    className="bg-revival-deep-blue text-primary-foreground hover:bg-revival-deep-blue/90"
                    onClick={handleSubmit}
                    disabled={submitting}
                  >
                    {submitting ? (
                      <>
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                        Saving…
                      </>
                    ) : (
                      <>
                        <Plus className="mr-2 h-4 w-4" />
                        Add product
                      </>
                    )}
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Sidebar */}
        <div className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Verification Preview</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-3 text-sm">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Product</span>
                  <span className="text-foreground">
                    {form.productName || "Not entered"}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Category</span>
                  <span className="text-foreground capitalize">
                    {form.category || "Not selected"}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Quantity</span>
                  <span className="text-foreground">
                    {form.quantity || "0"}
                  </span>
                </div>
                <Separator />
                <div className="flex justify-between">
                  <span className="text-muted-foreground">MRP</span>
                  <span className="text-foreground">
                    {"₹"}{form.mrp || "0"}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Purchase Price</span>
                  <span className="text-foreground">
                    {"₹"}{form.purchasePrice || "0"}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Selling Price</span>
                  <span className="font-medium text-revival-orange">
                    {"₹"}{form.sellingPrice || "0"}
                  </span>
                </div>
                {form.mrp && form.sellingPrice && (
                  <>
                    <Separator />
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Discount</span>
                      <span className="font-bold text-revival-badge-green">
                        {Math.round(
                          ((Number(form.mrp) - Number(form.sellingPrice)) /
                            Number(form.mrp)) *
                            100
                        )}
                        % OFF
                      </span>
                    </div>
                  </>
                )}
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-4">
              <div className="flex items-center gap-2 text-sm">
                <ShieldCheck className="h-4 w-4 text-revival-badge-green" />
                <span className="font-medium text-foreground">Checks you can enable</span>
              </div>
              <ul className="mt-2 space-y-1 text-xs text-muted-foreground">
                <li>OCR bill reading (when connected)</li>
                <li>Bill consistency checks</li>
                <li>Price anomaly hints</li>
                <li>Risk score (when configured)</li>
              </ul>
            </CardContent>
          </Card>

          <Button
            className="w-full bg-revival-orange text-accent-foreground hover:bg-revival-orange/90"
            size="lg"
            type="button"
            onClick={handleSubmit}
            disabled={submitting}
          >
            {submitting ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Submitting…
              </>
            ) : (
              "Submit for verification"
            )}
          </Button>
        </div>
      </div>
    </DashboardShell>
  )
}
