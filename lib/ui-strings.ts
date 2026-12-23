const S: Record<string, Partial<typeof primary>> = {};

const primary = {
  innerBackTitle: "Work out a crop", innerBackLine: "Type your video's size and read the crop in pixels.", innerBackAction: "Open the crop calculator",
  contactName: "Name", contactEmail: "Email for the reply", contactMessage: "Message", contactSend: "Send message", contactSending: "Sending…", contactSent: "Your message was stored. We reply within two working days.", contactFailed: "The message could not be sent. Check your connection and try again.", contactRetention: "Messages are kept for 90 days, then deleted.",
  menuOpen: "Open menu", menuClose: "Close menu", skipToContent: "Skip to content",
  cropWidth: "Video width (px)", cropHeight: "Video height (px)", cropTarget: "Target shape", cropPosition: "Subject position",
  cropCustomX: "Custom X (% of room)", cropToolLabel: "Crop calculator",
  cropCustomHint: "0 keeps the subject at the left edge, 100 at the right edge.",
  homeBackTitle: "Crop another frame", homeBackLine: "Type its size and read the crop in pixels.", homeBackAction: "Open the crop calculator",
  cropOpt916: "9:16 Shorts/Reels", cropOpt45: "4:5 feed post", cropOpt11: "1:1 square",
  cropPosCenter: "Center", cropPosLeft: "Left", cropPosRight: "Right", cropPosCustom: "Custom",
  cropSize: "Crop size", cropOffsetX: "Offset X from left", cropOffsetY: "Offset Y from top", cropKept: "Frame kept", cropLost: "Frame cropped away",
  cropCopy: "Copy crop figures", cropCopied: "Copied",
  cropDiagramAlt: "The landscape frame with the vertical crop window drawn in it",
  cropDiagramCaption: "Your frame, with the crop window drawn where it lands",
  cropErrorWider: "This crop is wider than your video. Pick a wider shape or check the width and height: the height may be the width.",
  cropErrorInvalid: "Enter a whole number of pixels for the width and height.",
  cropErrorCustom: "Enter a percentage from 0 to 100 for the custom position.",
} satisfies Record<string, string>;

export type UiStringKey = keyof typeof primary;
export type UiStrings = Record<UiStringKey, string>;

export function uiStringsFor(language: string): UiStrings {
  const code = (language || "").trim().toLowerCase();
  const own = S[code] ?? S[code.split("-")[0]] ?? {};
  return { ...primary, ...own } as UiStrings;
}

export function formatMessage(template: string, values: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (slot, name: string) => (name in values ? String(values[name]) : slot));
}

export function formatNumber(value: number, language: string, options?: Intl.NumberFormatOptions): string {
  return new Intl.NumberFormat(language || "en", options).format(value);
}

export function formatPrice(amount: number, currency: string, language: string): string {
  return new Intl.NumberFormat(language || "en", { style: "currency", currency }).format(amount);
}
