import mongoose, { Schema, type Model as MongooseModel } from "mongoose"
import { randomUUID } from "node:crypto"

const userSchema = new Schema(
  {
    _id: { type: String, default: () => randomUUID() },
    email: { type: String, unique: true, sparse: true, lowercase: true, trim: true },
    phone: { type: String, unique: true, sparse: true, trim: true },
    displayName: { type: String, trim: true },
    role: {
      type: String,
      enum: ["CUSTOMER", "RETAILER", "MANAGER", "ADMIN"],
      default: "CUSTOMER",
    },
    passwordHash: { type: String },
  },
  { timestamps: true, _id: false }
)

const retailerProfileSchema = new Schema(
  {
    _id: { type: String, default: () => randomUUID() },
    userId: { type: String, required: true, unique: true, ref: "User" },
    businessName: { type: String, required: true },
    gstin: { type: String },
    kycStatus: {
      type: String,
      enum: ["PENDING", "APPROVED", "REJECTED"],
      default: "PENDING",
    },
    kycNotes: { type: String },
  },
  { timestamps: true, _id: false }
)

const localManagerProfileSchema = new Schema(
  {
    _id: { type: String, default: () => randomUUID() },
    userId: { type: String, required: true, unique: true, ref: "User" },
    areaCode: { type: String, required: true },
    areaLabel: { type: String },
  },
  { timestamps: true, _id: false }
)

const categorySchema = new Schema(
  {
    _id: { type: String, default: () => randomUUID() },
    slug: { type: String, required: true, unique: true },
    name: { type: String, required: true },
    icon: { type: String },
  },
  { timestamps: false, _id: false }
)

const productSchema = new Schema(
  {
    _id: { type: String, default: () => randomUUID() },
    retailerId: { type: String, required: true, ref: "RetailerProfile" },
    categoryId: { type: String, ref: "Category" },
    title: { type: String, required: true },
    description: { type: String },
    image: { type: String },
    mrp: { type: Number, required: true },
    purchasePrice: { type: Number, required: true },
    sellingPrice: { type: Number, required: true },
    stock: { type: Number, default: 0 },
    city: { type: String, default: "Mumbai" },
    verifiedFlag: { type: Boolean, default: false },
    verifyStatus: {
      type: String,
      enum: ["PENDING", "APPROVED", "REJECTED"],
      default: "PENDING",
    },
    billAssetKey: { type: String },
    ocrJson: { type: String },
    fraudFlags: { type: String },
  },
  { timestamps: true, _id: false }
)

const orderItemSub = new Schema(
  {
    productId: { type: String, required: true },
    quantity: { type: Number, required: true },
    unitPrice: { type: Number, required: true },
  },
  { _id: false }
)

const orderSchema = new Schema(
  {
    _id: { type: String, default: () => randomUUID() },
    customerId: { type: String, required: true, ref: "User" },
    status: {
      type: String,
      enum: ["PENDING", "CONFIRMED", "PACKED", "SHIPPED", "DELIVERED", "CANCELLED"],
      default: "PENDING",
    },
    packingDeadline: { type: Date },
    totalAmount: { type: Number, required: true },
    deliveryFee: { type: Number, default: 0 },
    shippingAddress: { type: String },
    razorpayOrderId: { type: String, sparse: true, unique: true },
    items: { type: [orderItemSub], required: true },
  },
  { timestamps: true, _id: false }
)

const paymentSchema = new Schema(
  {
    _id: { type: String, default: () => randomUUID() },
    orderId: { type: String, required: true, ref: "Order" },
    provider: { type: String, default: "razorpay" },
    providerPaymentId: { type: String, sparse: true, unique: true },
    providerOrderId: { type: String },
    amount: { type: Number, required: true },
    currency: { type: String, default: "INR" },
    status: { type: String, required: true },
    method: { type: String },
  },
  { timestamps: true, _id: false }
)

const otpChallengeSchema = new Schema(
  {
    _id: { type: String, default: () => randomUUID() },
    destination: { type: String, required: true, index: true },
    channel: { type: String, required: true },
    code: { type: String, required: true },
    expiresAt: { type: Date, required: true, index: true },
  },
  { timestamps: true, _id: false }
)

const ocrLogSchema = new Schema(
  {
    _id: { type: String, default: () => randomUUID() },
    productId: { type: String, ref: "Product" },
    fileName: { type: String, required: true },
    fileSize: { type: Number, required: true },
    extractedJson: { type: String },
    ocrConfidence: { type: Number, default: 0 },
    authenticityScore: { type: Number, default: 0 },
    anomalySeverity: { type: String },
    anomalyMessage: { type: String },
  },
  { timestamps: true, _id: false }
)

const commissionRuleSchema = new Schema(
  {
    _id: { type: String, default: () => randomUUID() },
    categoryId: { type: String },
    percent: { type: Number, required: true },
    active: { type: Boolean, default: true },
  },
  { timestamps: true, _id: false }
)

export type UserDoc = mongoose.InferSchemaType<typeof userSchema>
export type OrderDoc = mongoose.InferSchemaType<typeof orderSchema>

function model<T>(name: string, schema: Schema): MongooseModel<T> {
  return (mongoose.models[name] as MongooseModel<T>) || mongoose.model<T>(name, schema)
}

export const User = model<UserDoc>("User", userSchema)
export const RetailerProfile = model("RetailerProfile", retailerProfileSchema)
export const LocalManagerProfile = model("LocalManagerProfile", localManagerProfileSchema)
export const Category = model("Category", categorySchema)
export const Product = model("Product", productSchema)
export const Order = model("Order", orderSchema)
export const Payment = model("Payment", paymentSchema)
export const OtpChallenge = model("OtpChallenge", otpChallengeSchema)
export const OcrLog = model("OcrLog", ocrLogSchema)
export const CommissionRule = model("CommissionRule", commissionRuleSchema)
