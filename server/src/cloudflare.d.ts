/** The part of the Workers runtime this relay uses, on top of the web's own types. */
declare module 'cloudflare:workers' {
  export class DurableObject<E = unknown> {
    protected ctx: DurableObjectState;
    protected env: E;
    constructor(ctx: DurableObjectState, env: E);
  }
}

interface DurableObjectState {
  storage: { kv: { get<T>(key: string): T | undefined; put(key: string, value: unknown): void } };
  acceptWebSocket(socket: WebSocket): void;
  getWebSockets(): WebSocket[];
  setWebSocketAutoResponse(pair: WebSocketRequestResponsePair): void;
  getWebSocketAutoResponseTimestamp(socket: WebSocket): Date | null;
}

interface DurableObjectNamespace {
  getByName(name: string): { fetch(request: Request | string): Promise<Response> };
}

interface WebSocket {
  accept(): void;
  serializeAttachment(value: unknown): void;
  deserializeAttachment(): unknown;
}

interface ResponseInit {
  webSocket?: WebSocket;
}

declare class WebSocketRequestResponsePair {
  constructor(request: string, response: string);
}

declare const WebSocketPair: new () => { 0: WebSocket; 1: WebSocket };
