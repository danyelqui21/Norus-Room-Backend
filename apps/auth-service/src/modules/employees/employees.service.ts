import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, Repository } from 'typeorm';
import * as bcrypt from 'bcrypt';
import { User } from '../users/entities/user.entity';
import { Role } from '../users/entities/role.entity';
import { CreateStaffDto } from './dto/create-employee.dto';
import { CustomError } from '@app/common';

const STAFF_ROLES = ['admin', 'standard'];

@Injectable()
export class EmployeesService {
  constructor(
    @InjectRepository(User) private readonly userRepo: Repository<User>,
    @InjectRepository(Role) private readonly roleRepo: Repository<Role>,
  ) {}

  async create(dto: CreateStaffDto): Promise<Omit<User, 'passwordHash'>> {
    const exists = await this.userRepo.findOne({ where: { email: dto.email.toLowerCase() } });
    if (exists) throw CustomError.conflict('Email already registered');

    const role = await this.roleRepo.findOne({ where: { name: dto.role } });
    if (!role) throw CustomError.badRequest(`Role '${dto.role}' not found`);

    const passwordHash = await bcrypt.hash(dto.password, 12);
    const user = this.userRepo.create({
      firstName: dto.firstName,
      paternalSurname: dto.paternalSurname,
      maternalSurname: dto.maternalSurname,
      email: dto.email.toLowerCase(),
      passwordHash,
      roleId: role.id,
    });

    const saved: User = await this.userRepo.save(user);
    const { passwordHash: _, ...result } = saved;
    return result as Omit<User, 'passwordHash'>;
  }

  async findAll(page = 1, limit = 20) {
    const staffRoles = await this.roleRepo.find({ where: { name: In(STAFF_ROLES) } });
    const roleIds = staffRoles.map((r) => r.id);

    const [users, total] = await this.userRepo.findAndCount({
      where: roleIds.map((id) => ({ roleId: id })),
      relations: ['role'],
      skip: (page - 1) * limit,
      take: limit,
      order: { createdAt: 'DESC' },
    });

    return { staff: users.map((u) => { const { passwordHash: _, ...rest } = u as User & { passwordHash: string }; return rest; }), total, page, limit };
  }

  async deactivate(id: string): Promise<void> {
    const user = await this.userRepo.findOne({ where: { id }, relations: ['role'] });
    if (!user) throw CustomError.notFound('Staff user not found');
    if (!STAFF_ROLES.includes(user.role.name)) throw CustomError.badRequest('User is not a staff member');
    user.status = false;
    await this.userRepo.save(user);
  }
}
