import { Entity, Column } from 'typeorm';
import { BaseEntity } from '@app/database';

@Entity('filter')
export class Filter extends BaseEntity {
  @Column({ type: 'varchar', length: 150 })
  name: string;

  @Column({ type: 'simple-array', default: '' })
  tags: string[];
}
