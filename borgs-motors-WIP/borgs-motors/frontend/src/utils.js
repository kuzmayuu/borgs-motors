export const peso = (n) =>
  "₱" + Number(n).toLocaleString("en-PH", { minimumFractionDigits: Number(n) % 1 ? 2 : 0, maximumFractionDigits: 2 });

export const specLine = (p) => [p.fits && `Fits ${p.fits}`, p.size, p.measurements].filter(Boolean).join(" · ");

export const STATUS = { new: "New", contacted: "Contacted", completed: "Completed", cancelled: "Cancelled" };

export const fmtDate = (s) => {
  const d = new Date(String(s).replace(" ", "T"));
  return isNaN(d) ? s : d.toLocaleString("en-PH", { dateStyle: "medium", timeStyle: "short" });
};

// same rule as backend/lib/bootstrap.php normalize_phone()
export const validPhone = (raw) => {
  const p = String(raw).replace(/[\s\-().]/g, "");
  return /^(\+63|63|0)9\d{9}$/.test(p) || /^0\d{7,10}$/.test(p);
};
