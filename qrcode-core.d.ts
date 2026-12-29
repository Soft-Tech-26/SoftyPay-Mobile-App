declare module 'qrcode/lib/core/qrcode' {
  type QrOptions = { errorCorrectionLevel?: 'L' | 'M' | 'Q' | 'H' };
  type QrModules = { size: number; get: (row: number, column: number) => number };
  type QrCode = { modules: QrModules };
  export function create(value: string, options?: QrOptions): QrCode;
}
