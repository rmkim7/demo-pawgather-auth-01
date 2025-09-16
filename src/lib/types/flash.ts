export type FlashMessageType = 'success' | 'error' | 'warning' | 'info';

export interface FlashMessage {
  type: FlashMessageType;
  message: string;
  description?: string;
}
