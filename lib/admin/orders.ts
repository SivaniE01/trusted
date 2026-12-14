export const ORDER_STATUSES = ["PENDING", "PAID", "FAILED", "EXPIRED", "REFUNDED"] as const;
export type OrderStatus = (typeof ORDER_STATUSES)[number];

/** Reads the list's URL parameters, ignoring anything unexpected. */
export function orderFilters(params: Record<string, string | string[] | undefined>) {
  const q = typeof params.q === "string" ? params.q.trim().slice(0, 100) : "";
  const status = ORDER_STATUSES.find((s) => s === params.status);
  return { q, status };
}

export function orderQuery({ q, status }: ReturnType<typeof orderFilters>) {
  return {
    where: {
      status,
      ...(q && {
        user: {
          OR: [
            { name: { contains: q, mode: "insensitive" as const } },
            { email: { contains: q, mode: "insensitive" as const } },
          ],
        },
      }),
    },
    include: { items: true, user: { select: { name: true, email: true } } },
    orderBy: { createdAt: "desc" as const },
  };
}
