export type OrderRow = {
  id: number;
  status: 'NEW' | 'PAID' | 'CANCELLED';
  totalCents: number;
  lines: { id?: number; name: string; quantity: number; priceCents: number }[];
  receive: 'PICKUP' | 'DELIVERY';
  // '2030-01-05T00:00:00.000Z', or null when the customer did not say
  neededOn: string | null;
  // Empty after the customer deleted their account
  customerName: string | null;
  phone: string | null;
  address: string | null;
  note: string | null;
};

export const orderDay = (order: OrderRow) => order.neededOn?.slice(0, 10);

// An item without a price makes the whole total unknown until the shop answers
export const hasTotal = (order: OrderRow) => order.lines.every((line) => line.priceCents > 0);
