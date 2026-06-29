import { OrderResponse } from '../../../services/prism-api.service';

type OrderStatus = OrderResponse['status'];
type PaymentMethod = NonNullable<OrderResponse['paymentMethod']>;

const VALID: OrderStatus[] = ['PENDING', 'PAID', 'CANCELLED', 'REFUNDED'];
const VALID_PAYMENT_METHODS: PaymentMethod[] = ['CASH', 'STRIPE', 'PAYPAL', 'BANK_TRANSFER', 'OFFLINE'];

function parseStatus(raw: unknown): OrderStatus {
  const s = String(raw ?? 'PENDING').toUpperCase();
  return (VALID.includes(s as OrderStatus) ? s : 'PENDING') as OrderStatus;
}

function parsePaymentMethod(raw: unknown): PaymentMethod {
  const method = String(raw ?? 'OFFLINE').toUpperCase();
  return (VALID_PAYMENT_METHODS.includes(method as PaymentMethod) ? method : 'OFFLINE') as PaymentMethod;
}

export function parseOrderCreatedAt(val: unknown): string {
  if (val == null) {
    return '';
  }
  if (typeof val === 'string') {
    return val;
  }
  if (Array.isArray(val) && val.length >= 3) {
    const y = Number(val[0]);
    const m = Number(val[1]);
    const d = Number(val[2]);
    const h = Number(val[3] ?? 0);
    const min = Number(val[4] ?? 0);
    const sec = Number(val[5] ?? 0);
    if ([y, m, d].every((n) => Number.isFinite(n))) {
      return new Date(y, m - 1, d, h, min, sec).toISOString();
    }
  }
  return '';
}

function parseItems(raw: unknown): OrderResponse['items'] {
  if (!Array.isArray(raw)) {
    return [];
  }
  return raw
    .map((it) => {
      if (it == null || typeof it !== 'object') {
        return null;
      }
      const o = it as Record<string, unknown>;
      const id = Number(o['id'] ?? 0);
      const produitId = Number(o['produitId'] ?? o['produit_id'] ?? 0);
      const libelle = String(o['libelle'] ?? '');
      const prix = Number(o['prix'] ?? 0);
      const quantite = Number(o['quantite'] ?? o['quantity'] ?? 0);
      return { id, produitId, libelle, prix, quantite };
    })
    .filter((x) => x != null) as NonNullable<OrderResponse['items']>;
}

export function normalizeOrderRow(raw: unknown): OrderResponse | null {
  if (raw == null || typeof raw !== 'object') {
    return null;
  }
  const r = raw as Record<string, unknown>;
  const id = Number(r['id']);
  if (!Number.isFinite(id)) {
    return null;
  }
  const total = Number(r['total'] ?? r['totalAmount'] ?? 0);
  const createdAt = parseOrderCreatedAt(r['createdAt'] ?? r['created_at']);
  const status = parseStatus(r['status']);
  const items = parseItems(r['items']);
  return {
    id,
    total: Number.isFinite(total) ? total : 0,
    status,
    createdAt: createdAt || new Date(0).toISOString(),
    firstname: r['firstname'] != null ? String(r['firstname']) : undefined,
    lastname: r['lastname'] != null ? String(r['lastname']) : undefined,
    email: r['email'] != null ? String(r['email']) : undefined,
    tel: r['tel'] != null ? String(r['tel']) : undefined,
    city: r['city'] != null ? String(r['city']) : undefined,
    adresse: r['adresse'] != null ? String(r['adresse']) : undefined,
    paymentMethod: parsePaymentMethod(r['paymentMethod'] ?? r['payment_method']),
    invoiceFileName: r['invoiceFileName'] != null ? String(r['invoiceFileName']) : undefined,
    items,
  };
}

export function normalizeOrdersPayload(payload: unknown): OrderResponse[] {
  if (payload == null) {
    return [];
  }
  if (Array.isArray(payload)) {
    return payload.map(normalizeOrderRow).filter((o): o is OrderResponse => o != null);
  }
  const content = (payload as { content?: unknown }).content;
  if (Array.isArray(content)) {
    return content.map(normalizeOrderRow).filter((o): o is OrderResponse => o != null);
  }
  return [];
}
