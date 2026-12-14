declare module "qrcode" {
  interface QROptions {
    margin?: number;
    width?: number;
    errorCorrectionLevel?: "L" | "M" | "Q" | "H";
    color?: { dark?: string; light?: string };
  }
  const QRCode: {
    toDataURL(text: string, options?: QROptions): Promise<string>;
  };
  export default QRCode;
}
