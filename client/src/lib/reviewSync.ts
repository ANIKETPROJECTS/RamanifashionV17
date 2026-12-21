export interface ReviewUpdateMessage {
  productId: string;
}

const REVIEW_CHANNEL = "ramani-review-updates";
const REVIEW_STORAGE_KEY = "ramani-review-updates";
let reviewChannel: BroadcastChannel | null = null;

function getReviewChannel() {
  if (typeof BroadcastChannel === "undefined") return null;
  if (!reviewChannel) reviewChannel = new BroadcastChannel(REVIEW_CHANNEL);
  return reviewChannel;
}

export function publishReviewUpdate(productId: string) {
  if (typeof window === "undefined") return;

  const message: ReviewUpdateMessage = { productId };
  const channel = getReviewChannel();
  if (channel) {
    channel.postMessage(message);
    return;
  }

  try {
    localStorage.setItem(
      REVIEW_STORAGE_KEY,
      JSON.stringify({ ...message, updatedAt: Date.now() }),
    );
  } catch {
    // Same-tab query invalidation still runs when storage is unavailable.
  }
}

export function subscribeToReviewUpdates(onUpdate: (message: ReviewUpdateMessage) => void) {
  if (typeof window === "undefined") return () => {};

  const channel = getReviewChannel();
  if (channel) {
    const handleMessage = (event: MessageEvent<ReviewUpdateMessage>) => {
      if (event.data?.productId) onUpdate(event.data);
    };
    channel.addEventListener("message", handleMessage);
    return () => channel.removeEventListener("message", handleMessage);
  }

  const handleStorage = (event: StorageEvent) => {
    if (event.key !== REVIEW_STORAGE_KEY || !event.newValue) return;
    try {
      const message = JSON.parse(event.newValue) as ReviewUpdateMessage;
      if (message.productId) onUpdate(message);
    } catch {
      // Ignore malformed storage events; the page can still refetch normally.
    }
  };

  window.addEventListener("storage", handleStorage);
  return () => window.removeEventListener("storage", handleStorage);
}
