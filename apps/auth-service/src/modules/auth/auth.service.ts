import { Injectable, Inject } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { ClientProxy } from '@nestjs/microservices';
import * as bcrypt from 'bcrypt';
import * as crypto from 'crypto';
import { User } from '../users/entities/user.entity';
import { Role } from '../users/entities/role.entity';
import { PasswordResetToken } from './entities/password-reset-token.entity';
import { LoginDto } from './dto/login.dto';
import { RegisterDto } from './dto/register.dto';
import { AdminLoginDto } from './dto/admin-login.dto';
import { ForgotPasswordDto } from './dto/forgot-password.dto';
import { ResetPasswordDto } from './dto/reset-password.dto';
import { RefreshTokenDto } from './dto/refresh-token.dto';
import { CustomError } from '@app/common';
import { EventPatterns, PasswordResetRequestedEvent } from '@app/events';

const BCRYPT_ROUNDS = 12;
const STAFF_ROLES = ['admin', 'standard'];

@Injectable()
export class AuthService {
  constructor(
    @InjectRepository(User) private readonly userRepo: Repository<User>,
    @InjectRepository(Role) private readonly roleRepo: Repository<Role>,
    @InjectRepository(PasswordResetToken) private readonly tokenRepo: Repository<PasswordResetToken>,
    private readonly jwtService: JwtService,
    private readonly config: ConfigService,
    @Inject('EVENTS_SERVICE') private readonly eventClient: ClientProxy,
  ) {}

  async register(dto: RegisterDto) {
    if (dto.password !== dto.confirmPassword) {
      throw CustomError.badRequest('Passwords do not match');
    }

    const exists = await this.userRepo.findOne({
      where: { email: dto.email.toLowerCase().trim() },
    });
    if (exists) throw CustomError.conflict('Email already registered');

    const customerRole = await this.roleRepo.findOne({ where: { name: 'customer' } });
    if (!customerRole) throw CustomError.internalError('Customer role not found. Run seeds first.');

    const passwordHash = await bcrypt.hash(dto.password, BCRYPT_ROUNDS);
    const user = this.userRepo.create({
      ...dto,
      email: dto.email.toLowerCase().trim(),
      passwordHash,
      roleId: customerRole.id,
    });

    const saved = await this.userRepo.save(user);
    return this.issueCustomerTokens(saved);
  }

  async login(dto: LoginDto) {
    const user = await this.userRepo.findOne({
      where: { email: dto.email.toLowerCase().trim() },
      relations: ['role'],
    });

    if (!user || !user.passwordHash) throw CustomError.unauthorized('Invalid credentials');
    if (!user.status) throw CustomError.unauthorized('Account is disabled');
    if (STAFF_ROLES.includes(user.role.name)) throw CustomError.unauthorized('Use the admin login endpoint');

    const valid = await bcrypt.compare(dto.password, user.passwordHash);
    if (!valid) throw CustomError.unauthorized('Invalid credentials');

    return this.issueCustomerTokens(user);
  }

  async loginAdmin(dto: AdminLoginDto) {
    const user = await this.userRepo.findOne({
      where: { email: dto.email.toLowerCase().trim() },
      relations: ['role'],
    });

    if (!user || !user.passwordHash) throw CustomError.unauthorized('Invalid credentials');
    if (!user.status) throw CustomError.unauthorized('Account is disabled');
    if (!STAFF_ROLES.includes(user.role.name)) throw CustomError.unauthorized('Access denied');

    const valid = await bcrypt.compare(dto.password, user.passwordHash);
    if (!valid) throw CustomError.unauthorized('Invalid credentials');

    return this.issueAdminToken(user);
  }

  async googleCallback(googleId: string, email: string, firstName: string, paternalSurname: string) {
    let user = await this.userRepo.findOne({ where: { googleId }, relations: ['role'] });

    if (!user) {
      user = await this.userRepo.findOne({ where: { email: email.toLowerCase() }, relations: ['role'] });

      if (user) {
        user.googleId = googleId;
        await this.userRepo.save(user);
      } else {
        const customerRole = await this.roleRepo.findOne({ where: { name: 'customer' } });
        if (!customerRole) throw CustomError.internalError('Customer role not found');

        user = await this.userRepo.save(
          this.userRepo.create({
            googleId,
            email: email.toLowerCase(),
            firstName,
            paternalSurname,
            passwordHash: null,
            roleId: customerRole.id,
          }),
        );
        user = await this.userRepo.findOne({ where: { id: user.id }, relations: ['role'] });
      }
    }

    if (!user.status) throw CustomError.unauthorized('Account is disabled');

    return this.issueCustomerTokens(user);
  }

  async refresh(dto: RefreshTokenDto) {
    try {
      const payload = this.jwtService.verify(dto.refreshToken, {
        secret: this.config.get('JWT_REFRESH_SECRET'),
      });

      if (payload.type !== 'refresh' || payload.aud !== 'customer') throw new Error();

      const user = await this.userRepo.findOne({ where: { id: payload.sub } });
      if (!user || !user.status) throw new Error();

      return this.issueCustomerTokens(user);
    } catch {
      throw CustomError.unauthorized('Invalid or expired refresh token');
    }
  }

  async forgotPassword(dto: ForgotPasswordDto) {
    const email = dto.email.toLowerCase().trim();
    const user = await this.userRepo.findOne({ where: { email } });

    const response = { ok: true, message: 'If the email exists, a reset link has been sent.' };
    if (!user) return response;

    await this.tokenRepo.delete({ email });

    const rawToken = crypto.randomBytes(32).toString('hex');
    const hashedToken = crypto.createHash('sha256').update(rawToken).digest('hex');
    const expiresAt = new Date(Date.now() + 2 * 60 * 60 * 1000);

    await this.tokenRepo.save(this.tokenRepo.create({ email, token: hashedToken, expiresAt }));

    const payload: PasswordResetRequestedEvent = { email, name: user.firstName, token: rawToken };
    this.eventClient.emit(EventPatterns.PASSWORD_RESET_REQUESTED, payload);

    return response;
  }

  async resetPassword(dto: ResetPasswordDto) {
    if (dto.password !== dto.confirmPassword) {
      throw CustomError.badRequest('Passwords do not match');
    }

    const hashedToken = crypto.createHash('sha256').update(dto.token).digest('hex');
    const record = await this.tokenRepo.findOne({ where: { token: hashedToken } });

    if (!record) throw CustomError.badRequest('Invalid or expired token');
    if (record.expiresAt < new Date()) {
      await this.tokenRepo.delete({ id: record.id });
      throw CustomError.badRequest('Token has expired');
    }

    const user = await this.userRepo.findOne({ where: { email: record.email } });
    if (!user) throw CustomError.notFound('User not found');

    user.passwordHash = await bcrypt.hash(dto.password, BCRYPT_ROUNDS);
    await this.userRepo.save(user);
    await this.tokenRepo.delete({ id: record.id });

    return { ok: true, message: 'Password updated successfully' };
  }

  private issueCustomerTokens(user: User) {
    const payload = { sub: user.id, email: user.email, name: user.firstName, aud: 'customer', type: 'access' };

    return {
      accessToken: this.jwtService.sign(payload, {
        secret: this.config.get('JWT_ACCESS_SECRET'),
        expiresIn: this.config.get('JWT_ACCESS_EXPIRES', '15m'),
      }),
      refreshToken: this.jwtService.sign(
        { sub: user.id, aud: 'customer', type: 'refresh' },
        { secret: this.config.get('JWT_REFRESH_SECRET'), expiresIn: this.config.get('JWT_REFRESH_EXPIRES', '30d') },
      ),
      user: { id: user.id, email: user.email, firstName: user.firstName, paternalSurname: user.paternalSurname },
    };
  }

  private issueAdminToken(user: User) {
    const payload = { sub: user.id, email: user.email, name: user.firstName, role: user.role.name, aud: 'admin', type: 'access' };

    return {
      accessToken: this.jwtService.sign(payload, {
        secret: this.config.get('JWT_ADMIN_SECRET'),
        expiresIn: this.config.get('JWT_ADMIN_EXPIRES', '8h'),
      }),
      user: { id: user.id, email: user.email, firstName: user.firstName, role: user.role.name },
    };
  }
}
