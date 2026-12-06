import "server-only";
import type { Prisma } from "@/generated/prisma/client";
import { db } from "@/lib/database/client";

/** Admin reads are always fresh (never cached) and run inside Suspense. */
export const ADMIN_PAGE_SIZE = 25;

export function pageOf(raw: string | string[] | undefined) {
  const n = Number(Array.isArray(raw) ? raw[0] : raw);
  return Number.isInteger(n) && n > 0 ? n : 1;
}

export function str(raw: string | string[] | undefined) {
  const v = Array.isArray(raw) ? raw[0] : raw;
  return v?.trim() ?? "";
}

export async function catalogueOptions() {
  const [categories, collections, sizes, colours] = await Promise.all([
    db.category.findMany({ orderBy: [{ sortOrder: "asc" }, { name: "asc" }], select: { id: true, name: true } }),
    db.collection.findMany({ orderBy: [{ sortOrder: "asc" }, { name: "asc" }], select: { id: true, name: true } }),
    db.size.findMany({ orderBy: { sortOrder: "asc" }, select: { id: true, name: true } }),
    db.colour.findMany({ orderBy: { name: "asc" }, select: { id: true, name: true } }),
  ]);
  return { categories, collections, sizes, colours };
}

export async function listAdminProducts({ q, status, page }: { q: string; status: string; page: number }) {
  const where: Prisma.ProductWhereInput = {
    deletedAt: null,
    ...(status === "DRAFT" || status === "ACTIVE" || status === "ARCHIVED" ? { status } : {}),
    ...(q ? { OR: [{ name: { contains: q, mode: "insensitive" } }, { sku: { contains: q, mode: "insensitive" } }, { variants: { some: { sku: { contains: q, mode: "insensitive" } } } }] } : {}),
  };
  const [total, rows] = await Promise.all([
    db.product.count({ where }),
    db.product.findMany({
      where,
      orderBy: { updatedAt: "desc" },
      skip: (page - 1) * ADMIN_PAGE_SIZE,
      take: ADMIN_PAGE_SIZE,
      select: {
        id: true,
        name: true,
        sku: true,
        slug: true,
        price: true,
        salePrice: true,
        status: true,
        isDemo: true,
        updatedAt: true,
        primaryCategory: { select: { name: true } },
        images: { orderBy: { sortOrder: "asc" }, take: 1, select: { url: true } },
        variants: { where: { isActive: true }, select: { stockOnHand: true, stockReserved: true, lowStockThreshold: true } },
      },
    }),
  ]);
  return { total, pageCount: Math.ceil(total / ADMIN_PAGE_SIZE), rows };
}

export async function getAdminProduct(id: string) {
  return db.product.findFirst({
    where: { id, deletedAt: null },
    include: {
      categories: { select: { categoryId: true } },
      collections: { select: { collectionId: true } },
      images: { orderBy: { sortOrder: "asc" } },
      variants: {
        orderBy: [{ colour: { name: "asc" } }, { size: { sortOrder: "asc" } }],
        include: { size: { select: { name: true } }, colour: { select: { name: true } } },
      },
    },
  });
}

export async function listInventory({ q, low, page }: { q: string; low: boolean; page: number }) {
  const search = q ? `%${q.replace(/[%_\\]/g, "\\$&")}%` : null;
  const rows = await db.$queryRaw<
    { id: string; sku: string; productId: string; productName: string; size: string; colour: string; stockOnHand: number; stockReserved: number; lowStockThreshold: number; isActive: boolean; total: bigint }[]
  >`
    SELECT v.id, v.sku, p.id AS "productId", p.name AS "productName", s.name AS size, c.name AS colour,
           v."stockOnHand", v."stockReserved", v."lowStockThreshold", v."isActive", count(*) OVER () AS total
    FROM "ProductVariant" v
    JOIN "Product" p ON p.id = v."productId" AND p."deletedAt" IS NULL
    JOIN "Size" s ON s.id = v."sizeId"
    JOIN "Colour" c ON c.id = v."colourId"
    WHERE (${search}::text IS NULL OR v.sku ILIKE ${search} OR p.name ILIKE ${search})
      AND (${low} = false OR (v."isActive" AND v."stockOnHand" - v."stockReserved" <= v."lowStockThreshold"))
    ORDER BY (v."stockOnHand" - v."stockReserved") - v."lowStockThreshold" ASC, p.name, c.name, s."sortOrder"
    LIMIT ${ADMIN_PAGE_SIZE} OFFSET ${(page - 1) * ADMIN_PAGE_SIZE}`;
  const total = Number(rows[0]?.total ?? 0);
  return { rows, total, pageCount: Math.ceil(total / ADMIN_PAGE_SIZE) };
}

export async function getVariantWithHistory(id: string) {
  return db.productVariant.findUnique({
    where: { id },
    include: {
      product: { select: { id: true, name: true } },
      size: { select: { name: true } },
      colour: { select: { name: true } },
      inventory: {
        orderBy: { createdAt: "desc" },
        take: 50,
        include: { order: { select: { id: true, orderNumber: true } }, createdBy: { select: { name: true } } },
      },
    },
  });
}

const ORDER_STATUSES = ["PENDING_PAYMENT", "PAID", "PROCESSING", "READY_FOR_DISPATCH", "SHIPPED", "DELIVERED", "CANCELLED", "REFUNDED"] as const;
type OrderStatusValue = (typeof ORDER_STATUSES)[number];
export const isOrderStatus = (s: string): s is OrderStatusValue => (ORDER_STATUSES as readonly string[]).includes(s);

export async function listOrders({ q, status, page }: { q: string; status: string; page: number }) {
  const where: Prisma.OrderWhereInput = {
    ...(isOrderStatus(status) ? { status } : status === "open" ? { status: { in: ["PAID", "PROCESSING", "READY_FOR_DISPATCH", "SHIPPED"] } } : {}),
    ...(q
      ? {
          OR: [
            { orderNumber: { contains: q, mode: "insensitive" } },
            { email: { contains: q, mode: "insensitive" } },
            { phone: { contains: q.replace(/\s/g, "") } },
            { lastName: { contains: q, mode: "insensitive" } },
          ],
        }
      : {}),
  };
  const [total, rows] = await Promise.all([
    db.order.count({ where }),
    db.order.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * ADMIN_PAGE_SIZE,
      take: ADMIN_PAGE_SIZE,
      select: { id: true, orderNumber: true, firstName: true, lastName: true, city: true, status: true, paymentStatus: true, source: true, total: true, createdAt: true, _count: { select: { items: true } } },
    }),
  ]);
  return { total, pageCount: Math.ceil(total / ADMIN_PAGE_SIZE), rows };
}

export async function getOrder(id: string) {
  return db.order.findUnique({
    where: { id },
    include: {
      items: true,
      statusHistory: { orderBy: { createdAt: "desc" }, include: { changedBy: { select: { name: true } } } },
      payments: { orderBy: { createdAt: "desc" }, select: { id: true, provider: true, reference: true, status: true, amount: true, amountRefunded: true, channel: true, channelDetail: true, paidAt: true, verifiedAt: true, failureReason: true, createdAt: true } },
      user: { select: { id: true, name: true } },
      whatsappRequest: { select: { id: true, requestNumber: true } },
    },
  });
}

const WA_STATUSES = ["LINK_OPENED", "IN_CONVERSATION", "AVAILABILITY_CONFIRMED", "CONVERTED", "CANCELLED", "EXPIRED"] as const;

export async function listWhatsAppRequests({ q, status, page }: { q: string; status: string; page: number }) {
  const where: Prisma.WhatsAppOrderRequestWhereInput = {
    ...((WA_STATUSES as readonly string[]).includes(status)
      ? { status: status as (typeof WA_STATUSES)[number] }
      : status === "all"
        ? {}
        : { status: { in: ["LINK_OPENED", "IN_CONVERSATION", "AVAILABILITY_CONFIRMED"] } }),
    ...(q ? { OR: [{ requestNumber: { contains: q, mode: "insensitive" } }, { customerName: { contains: q, mode: "insensitive" } }, { phone: { contains: q.replace(/\s/g, "") } }] } : {}),
  };
  const [total, rows] = await Promise.all([
    db.whatsAppOrderRequest.count({ where }),
    db.whatsAppOrderRequest.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * ADMIN_PAGE_SIZE,
      take: ADMIN_PAGE_SIZE,
      select: { id: true, requestNumber: true, status: true, source: true, customerName: true, phone: true, estimatedSubtotal: true, createdAt: true, _count: { select: { items: true } }, handledBy: { select: { name: true } } },
    }),
  ]);
  return { total, pageCount: Math.ceil(total / ADMIN_PAGE_SIZE), rows };
}

export async function getWhatsAppRequest(id: string) {
  return db.whatsAppOrderRequest.findUnique({
    where: { id },
    include: {
      items: { include: { variant: { select: { id: true, stockOnHand: true, stockReserved: true, isActive: true } } } },
      user: { select: { id: true, name: true, email: true } },
      handledBy: { select: { name: true } },
      convertedOrder: { select: { id: true, orderNumber: true } },
    },
  });
}
