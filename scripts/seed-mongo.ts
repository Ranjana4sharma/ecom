import { readFileSync, existsSync } from "node:fs"
import { resolve } from "node:path"
import bcrypt from "bcryptjs"
import { connectMongo } from "../lib/db/connection"

/** Load `.env.local` when running `npx tsx scripts/seed-mongo.ts` (Next.js auto-loads only for `next dev`). */
function loadEnvLocal() {
  const p = resolve(process.cwd(), ".env.local")
  if (!existsSync(p)) return
  const raw = readFileSync(p, "utf8")
  for (const line of raw.split("\n")) {
    const t = line.trim()
    if (!t || t.startsWith("#")) continue
    const i = t.indexOf("=")
    if (i < 1) continue
    const key = t.slice(0, i).trim()
    let val = t.slice(i + 1).trim()
    if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
      val = val.slice(1, -1)
    }
    if (!process.env[key]) process.env[key] = val
  }
}

loadEnvLocal()
import {
  User,
  RetailerProfile,
  LocalManagerProfile,
  Category,
  Product,
  CommissionRule,
  Payment,
  Order,
  OcrLog,
  OtpChallenge,
} from "../lib/db/models"

async function main() {
  await connectMongo()

  await Payment.deleteMany({})
  await Order.deleteMany({})
  await OcrLog.deleteMany({})
  await Product.deleteMany({})
  await CommissionRule.deleteMany({})
  await OtpChallenge.deleteMany({})
  await Category.deleteMany({})
  await LocalManagerProfile.deleteMany({})
  await RetailerProfile.deleteMany({})
  await User.deleteMany({})

  const hash = await bcrypt.hash("ChangeMe123!", 10)

  await User.create({
    email: "admin@revival.local",
    displayName: "Platform Admin",
    role: "ADMIN",
    passwordHash: hash,
  })

  const retailerUser = await User.create({
    email: "retailer@revival.local",
    displayName: "Demo Retailer",
    role: "RETAILER",
    passwordHash: hash,
  })

  const retailer = await RetailerProfile.create({
    userId: retailerUser._id,
    businessName: "Dead Stock Hub Mumbai",
    gstin: "27AAAAA0000A1Z5",
    kycStatus: "APPROVED",
  })

  const managerUser = await User.create({
    email: "manager@revival.local",
    displayName: "Area Manager",
    role: "MANAGER",
    passwordHash: hash,
  })

  await LocalManagerProfile.create({
    userId: managerUser._id,
    areaCode: "400001",
    areaLabel: "Mumbai South",
  })

  const categoryNames = [
    "Electronics",
    "Fashion",
    "Home & Kitchen",
    "Beauty & Personal Care",
    "Sports & Fitness",
    "Books & Stationery",
    "Toys & Games",
    "Footwear",
  ]

  for (const name of categoryNames) {
    const slug = name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "")
    await Category.create({ slug, name, icon: "Package" })
  }

  const electronics = await Category.findOne({ slug: "electronics" })

  await Product.create({
    retailerId: retailer._id,
    categoryId: electronics?._id ?? undefined,
    title: "Demo Verified Headphones",
    description: "Sample dead-stock listing. Bill verification enabled.",
    image: "/images/revival-logo.png",
    mrp: 4999,
    purchasePrice: 2100,
    sellingPrice: 2799,
    stock: 12,
    city: "Mumbai",
    verifiedFlag: true,
    verifyStatus: "APPROVED",
  })

  await CommissionRule.create({
    percent: 8.5,
    active: true,
  })

  console.log("MongoDB seed complete.")
}

main().catch((e) => {
  console.error(e)
  process.exit(1)
})
