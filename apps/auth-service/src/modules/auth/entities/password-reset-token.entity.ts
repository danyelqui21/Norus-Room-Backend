import { Entity, Column, Index } from 'typeorm';
import { BaseEntity } from '@app/database';

@Entity('password_reset_token')
export class PasswordResetToken extends BaseEntity {
  @Column({ type: 'varchar', length: 255 })
  email: string;

  @Column({ type: 'varchar', length: 255, unique: true })
  @Index()
  token: string;

  @Column({ name: 'used_count', type: 'int', default: 0 })
  usedCount: number;

  @Column({ name: 'expires_at', type: 'timestamptz' })
  expiresAt: Date;
}
