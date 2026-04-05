import { Entity, Column, Index, ManyToOne, JoinColumn } from 'typeorm';
import { BaseEntity } from '@app/database';
import { Role } from './role.entity';

@Entity('user')
export class User extends BaseEntity {
  @Column({ name: 'google_id', type: 'varchar', length: 200, nullable: true, unique: true })
  @Index()
  googleId: string | null;

  @Column({ name: 'first_name', type: 'varchar', length: 100 })
  firstName: string;

  @Column({ name: 'paternal_surname', type: 'varchar', length: 100 })
  paternalSurname: string;

  @Column({ name: 'maternal_surname', type: 'varchar', length: 100, nullable: true })
  maternalSurname: string | null;

  @Column({ type: 'varchar', length: 20, nullable: true })
  gender: string | null;

  @Column({ type: 'varchar', length: 255, unique: true })
  @Index()
  email: string;

  @Column({ name: 'password_hash', type: 'varchar', length: 255, nullable: true })
  passwordHash: string | null;

  @Column({ name: 'role_id', type: 'uuid' })
  roleId: string;

  @Column({ type: 'boolean', default: true })
  status: boolean;

  @ManyToOne(() => Role, (r) => r.users, { eager: true })
  @JoinColumn({ name: 'role_id' })
  role: Role;
}
