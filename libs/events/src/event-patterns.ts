export const EventPatterns = {
  PASSWORD_RESET_REQUESTED: 'password.reset.requested',
  ORDER_CONFIRMED:          'order.confirmed',
  ORDER_CANCELLED:          'order.cancelled',
} as const;

export type EventPattern = typeof EventPatterns[keyof typeof EventPatterns];
