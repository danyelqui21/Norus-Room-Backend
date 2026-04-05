import { Entity, Column } from 'typeorm';
import { BaseEntity } from '@app/database';

@Entity('distributor')
export class Distributor extends BaseEntity {
  @Column({ type: 'varchar', length: 150 })
  name: string;

  @Column({ type: 'varchar', length: 50, nullable: true })
  phone: string | null;

  @Column({ type: 'text', nullable: true })
  address: string | null;
}
