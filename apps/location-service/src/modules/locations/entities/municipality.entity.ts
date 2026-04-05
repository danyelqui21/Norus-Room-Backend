import { Entity, Column, ManyToOne, JoinColumn, Index } from 'typeorm';
import { BaseEntity } from '@app/database';
import { State } from './state.entity';

@Entity('municipality')
export class Municipality extends BaseEntity {
  @Column({ type: 'varchar', length: 150 })
  name: string;

  @Column({ type: 'boolean', default: true })
  available: boolean;

  @Column({ name: 'state_id', type: 'uuid' })
  @Index()
  stateId: string;

  @ManyToOne(() => State, (s) => s.municipalities)
  @JoinColumn({ name: 'state_id' })
  state: State;
}
