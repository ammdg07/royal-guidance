export function letterProtection(paid: boolean) {
  return { blurred: !paid, selectable: paid, canExport: paid, canPrint: paid, clearLines: paid ? null : 3 };
}