import { NativeModules } from 'react-native';

export type ScanResult =
  | { status: 'ok'; code: string }
  | { status: 'cancelled' }
  | { status: 'unsupported' };

/** Opens the camera scanner; 'unsupported' means type the code instead. */
export async function scanBarcode(): Promise<ScanResult> {
  const native = NativeModules.GainlyScanner;
  if (!native) {
    return { status: 'unsupported' };
  }
  try {
    const r = await native.scan();
    return r?.status === 'ok' && r.code
      ? { status: 'ok', code: String(r.code) }
      : r?.status === 'cancelled'
      ? { status: 'cancelled' }
      : { status: 'unsupported' };
  } catch {
    return { status: 'unsupported' };
  }
}
