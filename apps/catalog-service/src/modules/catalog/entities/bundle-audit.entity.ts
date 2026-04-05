import { Entity, Column, PrimaryGeneratedColumn, CreateDateColumn } from 'typeorm';

@Entity('bundle_audit')
export class BundleAudit {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'bundle_id', type: 'uuid', nullable: true })
  bundleId: string | null;

  @Column({ type: 'varchar', length: 50 })
  action: string;

  @Column({ name: 'employee_username', type: 'varchar', length: 100 })
  employeeUsername: string;

  @Column({ type: 'jsonb' })
  snapshot: Record<string, any>;

  @CreateDateColumn({ name: 'action_at', type: 'timestamptz' })
  actionAt: Date;
}
