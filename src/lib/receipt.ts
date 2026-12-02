import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';

// Receipt photos are stored in Firestore itself (Firebase Storage needs the paid Blaze plan), as
// JPEG data URIs ("data:image/jpeg;base64,...").
//
// Each purchase gets two copies:
//   - a full photo in receipts/{expenseId}, big enough to read the line items. It's only
//     downloaded when someone opens that purchase.
//   - a tiny thumbnail in the expense itself, so the expenses list stays fast and cheap.
//
// A Firestore document can hold at most 1 MiB, and the security rules cap the photo at 900,000
// characters. We aim for 700,000 (about 520 KB of JPEG) and shrink further when a photo is too
// detailed to fit.

export const RECEIPT_PREFIX = 'data:image/jpeg;base64,';
const TARGET_CHARS = 700_000;

// Longest side in pixels and JPEG quality, tried in order until the photo fits.
const ATTEMPTS = [
  { side: 1600, compress: 0.6 },
  { side: 1400, compress: 0.5 },
  { side: 1200, compress: 0.45 },
  { side: 1000, compress: 0.4 },
  { side: 800, compress: 0.35 },
];
const THUMB = { side: 160, compress: 0.5 };

export type PreparedReceipt = {
  image: string; // full photo as a data URI
  thumb: string; // small preview as a data URI
  width: number;
  height: number;
  bytes: number; // size of the JPEG itself (the base64 text is about a third bigger)
};

// True for a photo that is already in Firestore (as opposed to a new one on the phone).
export const isStoredReceipt = (uri: string) => uri.startsWith('data:') || uri.startsWith('http');

// Shrink the photo so the longest side is at most `side` (never enlarge it), then encode it.
async function encode(uri: string, srcWidth: number, srcHeight: number, side: number, compress: number) {
  const scale = Math.min(1, side / Math.max(srcWidth, srcHeight));
  const width = Math.round(srcWidth * scale);
  const height = Math.round(srcHeight * scale);
  const context = ImageManipulator.manipulate(uri).resize({ width, height });
  const image = await context.renderAsync();
  try {
    const saved = await image.saveAsync({ format: SaveFormat.JPEG, compress, base64: true });
    if (!saved.base64) throw new Error('Could not read the receipt photo');
    return { dataUri: RECEIPT_PREFIX + saved.base64, width: saved.width, height: saved.height };
  } finally {
    image.release();
    context.release();
  }
}

// Turns a photo from the camera or photo library into what gets saved to Firestore.
export async function prepareReceipt(uri: string): Promise<PreparedReceipt> {
  const context = ImageManipulator.manipulate(uri);
  const original = await context.renderAsync();
  const { width: srcWidth, height: srcHeight } = original;
  original.release();
  context.release();
  if (!srcWidth || !srcHeight) throw new Error('Could not read the receipt photo');

  let full: Awaited<ReturnType<typeof encode>> | null = null;
  for (const { side, compress } of ATTEMPTS) {
    full = await encode(uri, srcWidth, srcHeight, side, compress);
    if (full.dataUri.length <= TARGET_CHARS) break;
  }
  if (!full || full.dataUri.length > TARGET_CHARS) {
    throw new Error('That photo is too large to save. Try taking it again a little further away.');
  }

  const thumb = await encode(uri, srcWidth, srcHeight, THUMB.side, THUMB.compress);
  const base64Length = full.dataUri.length - RECEIPT_PREFIX.length;
  return {
    image: full.dataUri,
    thumb: thumb.dataUri,
    width: full.width,
    height: full.height,
    bytes: Math.floor((base64Length * 3) / 4),
  };
}
