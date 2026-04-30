import { HttpException, HttpStatus } from '@nestjs/common';

export class DomainException extends HttpException {
  constructor(
    message: string,
    statusCode: HttpStatus,
    public readonly code: string,
  ) {
    super({ message, code, statusCode }, statusCode);
  }
}

// ─── Device token exceptions ──────────────────────────────────────────────────

export class DeviceTokenNotFoundException extends DomainException {
  constructor() {
    super('Device token not found', HttpStatus.NOT_FOUND, 'NOTIF_001');
  }
}

export class DeviceTokenOwnershipException extends DomainException {
  constructor() {
    super('Device token does not belong to this user', HttpStatus.FORBIDDEN, 'NOTIF_002');
  }
}

// ─── Notification exceptions ──────────────────────────────────────────────────

export class NotificationNotFoundException extends DomainException {
  constructor() {
    super('Notification not found', HttpStatus.NOT_FOUND, 'NOTIF_010');
  }
}

export class NotificationOwnershipException extends DomainException {
  constructor() {
    super('Notification does not belong to this user', HttpStatus.FORBIDDEN, 'NOTIF_011');
  }
}

// ─── Template exceptions ──────────────────────────────────────────────────────

export class TemplateNotFoundException extends DomainException {
  constructor(key: string) {
    super(`Notification template '${key}' not found`, HttpStatus.NOT_FOUND, 'NOTIF_020');
  }
}
