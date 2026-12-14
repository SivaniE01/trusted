const gbp = new Intl.NumberFormat("en-GB", { style: "currency", currency: "GBP" });

/** 109500 -> "£1,095.00" */
export const formatPence = (pence: number) => gbp.format(pence / 100);
