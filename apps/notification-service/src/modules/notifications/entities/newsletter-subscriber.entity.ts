import { Entity, Column } from 'typeorm';
import { BaseEntity } from '@app/database';

@Entity('newsletter_subscriber')
export class NewsletterSubscriber extends BaseEntity {
  @Column({ type: 'varchar', length: 255, unique: true })
  email: string;

  @Column({ name: 'subscribed_at', type: 'timestamptz', default: () => 'NOW()' })
  subscribedAt: Date;

  @Column({ name: 'unsubscribed_at', type: 'timestamptz', nullable: true })
  unsubscribedAt: Date | null;
}
