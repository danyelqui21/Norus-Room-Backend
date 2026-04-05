import { Entity, Column, OneToMany } from 'typeorm';
import { BaseEntity } from '@app/database';
import { User } from './user.entity';

@Entity('role')
export class Role extends BaseEntity {
  @Column({ type: 'varchar', length: 50, unique: true })
  name: string;

  @OneToMany(() => User, (u) => u.role)
  users: User[];
}
