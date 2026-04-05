import { Entity, Column, Index } from 'typeorm';
import { PrimaryGeneratedColumn, CreateDateColumn } from 'typeorm';

@Entity('product_audit')
export class ProductAudit {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'product_id', type: 'uuid', nullable: true })
  productId: string | null;

  @Column({ type: 'varchar', length: 50 })
  action: string;

  @Column({ name: 'employee_username', type: 'varchar', length: 100 })
  employeeUsername: string;

  @Column({ type: 'jsonb' })
  snapshot: Record<string, any>;

  @CreateDateColumn({ name: 'action_at', type: 'timestamptz' })
  actionAt: Date;
}
