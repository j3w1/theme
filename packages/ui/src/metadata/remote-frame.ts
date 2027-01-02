import type { J3Selectable } from "../config";
import type { ComponentMetadata } from "./component";
import type { J3StatusState } from "./display";

export type J3RemoteFrameState = "connected" | "connecting" | "lost" | "paused" | "disconnected";
export type J3RemoteFrameDevice = "phone" | "desktop" | "none";
export type J3RemoteFrameQuality = "good" | "fair" | "poor";

export interface J3RemoteFrameProps {
  /** Connection state supplied by the app; an unknown value shows as disconnected (default "disconnected"). */
  state?: J3RemoteFrameState;
  /** Device name shown in the bar; it also names the frame and the image. */
  label?: string;
  /** Device frame around the screen: a phone bezel, a desktop frame, or none (default "none"). */
  device?: J3RemoteFrameDevice;
  /** Current frame of the remote screen (relative path, http(s), blob, or a PNG, JPEG, WebP, GIF, AVIF or SVG data URL); an unsafe URL is not rendered. */
  src?: string;
  /** Connection quality, drawn as signal bars and a word while connected or paused. */
  quality?: J3RemoteFrameQuality;
  /** Round-trip latency in milliseconds, shown while connected. */
  latency?: number;
  /** Remote resolution text, shown while connected. */
  resolution?: string;
  /** Step text shown while connecting (default "Opening the session"). */
  step?: string;
  /** Explanation shown while lost (default "Check the network.") or disconnected (default "Ready to connect."). */
  reason?: string;
  /** The device's own status line, start then end, drawn at the top of the screen while connected or paused. */
  status?: string | readonly string[];
  selectable?: J3Selectable;
}

export interface J3RemoteFrameEvents {
  /** Connect was pressed while disconnected. */
  connect: [];
  /** Reconnect was pressed while lost, or Resume while paused. */
  reconnect: [];
  /** Pause was pressed while connected. */
  pause: [];
  /** Full screen was pressed; the app owns the full-screen view. */
  fullscreen: [];
  /** Rotate was pressed on a connected phone. */
  rotate: [];
  /** Send keys was pressed; the app decides what to send. */
  keyboard: [];
}

export interface J3RemoteFrameSlots {
  /** The live screen, such as a video or canvas; replaces the src image. */
  default?(): unknown;
  /** Replaces the toolbar buttons in every state. */
  actions?(): unknown;
  /** Short message layered over the top of the screen without moving the frame. */
  notice?(): unknown;
}

export const remoteFrameDefaults = {
  state: "disconnected",
  label: undefined,
  device: "none",
  src: undefined,
  quality: undefined,
  latency: undefined,
  resolution: undefined,
  step: undefined,
  reason: undefined,
  status: undefined,
  selectable: undefined,
} as const satisfies Partial<J3RemoteFrameProps>;

export const REMOTE_FRAME_STATES: Readonly<Record<J3RemoteFrameState, { status: J3StatusState; word: string }>> = {
  connected: { status: "ok", word: "Connected" },
  connecting: { status: "working", word: "Connecting" },
  lost: { status: "failed", word: "Connection lost" },
  paused: { status: "waiting", word: "Paused" },
  disconnected: { status: "absent", word: "Disconnected" },
};

export const REMOTE_FRAME_QUALITY: Readonly<Record<J3RemoteFrameQuality, { word: string; bars: number }>> = {
  good: { word: "Good", bars: 4 },
  fair: { word: "Fair", bars: 3 },
  poor: { word: "Poor", bars: 1 },
};

export const remoteFrameMetadata = {
  props: {
    state: { required: false, type: '"connected" | "connecting" | "lost" | "paused" | "disconnected"', default: remoteFrameDefaults.state },
    label: { required: false, type: "string" },
    device: { required: false, type: '"phone" | "desktop" | "none"', default: remoteFrameDefaults.device },
    src: { required: false, type: "string" },
    quality: { required: false, type: '"good" | "fair" | "poor"' },
    latency: { required: false, type: "number" },
    resolution: { required: false, type: "string" },
    step: { required: false, type: "string" },
    reason: { required: false, type: "string" },
    status: { required: false, type: "string | readonly string[]" },
    selectable: { required: false, type: 'boolean | "all"' },
  },
  slots: {
    default: { props: [] },
    actions: { props: [] },
    notice: { props: [] },
  },
  events: {
    connect: { payload: [] },
    reconnect: { payload: [] },
    pause: { payload: [] },
    fullscreen: { payload: [] },
    rotate: { payload: [] },
    keyboard: { payload: [] },
  },
  methods: {},
} satisfies ComponentMetadata<J3RemoteFrameProps, J3RemoteFrameSlots, J3RemoteFrameEvents>;
