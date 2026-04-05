import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import * as nodemailer from 'nodemailer';
import { ConfigService } from '@nestjs/config';
import { NewsletterSubscriber } from './entities/newsletter-subscriber.entity';
import { CustomError } from '@app/common';

@Injectable()
export class NotificationsService {
  private readonly logger = new Logger(NotificationsService.name);
  private transporter: nodemailer.Transporter;

  constructor(
    @InjectRepository(NewsletterSubscriber)
    private readonly subscriberRepo: Repository<NewsletterSubscriber>,
    private readonly config: ConfigService,
  ) {
    this.transporter = nodemailer.createTransport({
      host: config.get('MAIL_HOST', 'smtp.gmail.com'),
      port: config.get<number>('MAIL_PORT', 587),
      secure: false,
      auth: {
        user: config.get('MAIL_USER'),
        pass: config.get('MAIL_PASS'),
      },
    });
  }

  async sendPasswordResetEmail(email: string, name: string, token: string) {
    const frontendUrl = this.config.get('FRONTEND_URL', 'http://localhost:4000');
    const resetUrl = `${frontendUrl}/reset-password?token=${token}`;

    await this.sendMail({
      to: email,
      subject: 'Reset your password — Norus Room',
      html: `
        <p>Hello ${name},</p>
        <p>Click the link below to reset your password. This link expires in 2 hours.</p>
        <p><a href="${resetUrl}">${resetUrl}</a></p>
        <p>If you did not request this, ignore this email.</p>
      `,
    });
  }

  async sendOrderConfirmationEmail(email: string, name: string, orderId: string, total: number) {
    await this.sendMail({
      to: email,
      subject: `Order confirmed — Norus Room`,
      html: `
        <p>Hello ${name},</p>
        <p>Your order <strong>${orderId}</strong> has been confirmed.</p>
        <p>Total: $${total} MXN</p>
        <p>Thank you for shopping with us!</p>
      `,
    });
  }

  async subscribe(email: string) {
    const normalized = email.toLowerCase().trim();
    const existing = await this.subscriberRepo.findOne({ where: { email: normalized } });

    if (existing) {
      if (existing.unsubscribedAt) {
        existing.unsubscribedAt = null;
        await this.subscriberRepo.save(existing);
      }
      return { ok: true, message: 'Subscribed successfully' };
    }

    await this.subscriberRepo.save(
      this.subscriberRepo.create({ email: normalized }),
    );
    return { ok: true, message: 'Subscribed successfully' };
  }

  async unsubscribe(email: string) {
    const normalized = email.toLowerCase().trim();
    const subscriber = await this.subscriberRepo.findOne({ where: { email: normalized } });

    if (subscriber) {
      subscriber.unsubscribedAt = new Date();
      await this.subscriberRepo.save(subscriber);
    }

    return { ok: true, message: 'Unsubscribed successfully' };
  }

  async getSubscribers(page = 1, limit = 50) {
    const [subscribers, total] = await this.subscriberRepo.findAndCount({
      where: { unsubscribedAt: null },
      skip: (page - 1) * limit,
      take: limit,
      order: { subscribedAt: 'DESC' },
    });
    return { subscribers, total, page, limit };
  }

  private async sendMail(options: { to: string; subject: string; html: string }) {
    try {
      await this.transporter.sendMail({
        from: this.config.get('MAIL_FROM', 'noreply@norusroom.com.mx'),
        ...options,
      });
    } catch (error) {
      this.logger.error(`Failed to send email to ${options.to}`, error);
    }
  }
}
