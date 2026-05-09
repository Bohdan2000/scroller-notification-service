import { Injectable } from '@nestjs/common';
import { DeviceToken } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { RegisterDeviceDto } from './dto/register-device.dto';
import { DeviceResponseDto } from './dto/device-response.dto';
import {
  DeviceTokenNotFoundException,
  DeviceTokenOwnershipException,
} from '../common/exceptions/domain.exceptions';

@Injectable()
export class DevicesService {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * Upserts a device token for a user.
   * If the token already exists for this user it refreshes metadata.
   * If the token exists for a different user it transfers ownership (token rotation).
   */
  async register(userId: string, dto: RegisterDeviceDto): Promise<DeviceResponseDto> {
    const existing = await this.prisma.deviceToken.findFirst({
      where: { token: dto.token },
    });

    if (existing && existing.userId !== userId) {
      // Token transferred to new user — deactivate old record
      await this.prisma.deviceToken.update({
        where: { id: existing.id },
        data: { isActive: false },
      });
    }

    const token = await this.prisma.deviceToken.upsert({
      where: { userId_token: { userId, token: dto.token } },
      create: {
        userId,
        token:      dto.token,
        platform:   dto.platform,
        deviceId:   dto.deviceId ?? null,
        appVersion: dto.appVersion ?? null,
        isActive:   true,
      },
      update: {
        platform:   dto.platform,
        deviceId:   dto.deviceId ?? null,
        appVersion: dto.appVersion ?? null,
        isActive:   true,
      },
    });

    return this.toDto(token);
  }

  async deactivateOwned(userId: string, tokenId: string): Promise<void> {
    const token = await this.prisma.deviceToken.findUnique({ where: { id: tokenId } });

    if (!token) throw new DeviceTokenNotFoundException();
    if (token.userId !== userId) throw new DeviceTokenOwnershipException();

    await this.prisma.deviceToken.update({
      where: { id: tokenId },
      data: { isActive: false },
    });
  }

  async remove(userId: string, tokenId: string): Promise<void> {
    const token = await this.prisma.deviceToken.findUnique({ where: { id: tokenId } });

    if (!token) throw new DeviceTokenNotFoundException();
    if (token.userId !== userId) throw new DeviceTokenOwnershipException();

    await this.prisma.deviceToken.delete({ where: { id: tokenId } });
  }

  async getActiveTokens(userId: string): Promise<DeviceToken[]> {
    return this.prisma.deviceToken.findMany({
      where: { userId, isActive: true },
    });
  }

  async deactivate(tokenId: string): Promise<void> {
    await this.prisma.deviceToken.update({
      where: { id: tokenId },
      data: { isActive: false },
    });
  }

  private toDto(token: DeviceToken): DeviceResponseDto {
    return {
      id:         token.id,
      token:      token.token,
      platform:   token.platform,
      deviceId:   token.deviceId,
      appVersion: token.appVersion,
      isActive:   token.isActive,
      createdAt:  token.createdAt,
    };
  }
}
