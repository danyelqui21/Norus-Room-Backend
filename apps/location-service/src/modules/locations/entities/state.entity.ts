import { Entity, Column, OneToMany } from 'typeorm';
import { BaseEntity } from '@app/database';
import { Municipality } from './municipality.entity';

@Entity('state')
export class State extends BaseEntity {
  @Column({ type: 'varchar', length: 100 })
  name: string;

  @Column({ type: 'varchar', length: 10, unique: true })
  code: string;

  @Column({ type: 'boolean', default: true })
  available: boolean;

  @OneToMany(() => Municipality, (m) => m.state)
  municipalities: Municipality[];
}
