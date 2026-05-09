import {
  Body,
  Controller,
  Delete,
  HttpCode,
  HttpStatus,
  Param,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiParam,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { DevicesService } from './devices.service';
import { RegisterDeviceDto } from './dto/register-device.dto';
import { DeviceResponseDto } from './dto/device-response.dto';
import { JwtAccessGuard } from '../common/guards/jwt-access.guard';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { ErrorResponseDto } from '../common/dto/error-response.dto';

@ApiTags('devices')
@ApiBearerAuth('access-token')
@UseGuards(JwtAccessGuard)
@Controller('notifications/devices')
export class DevicesController {
  constructor(private readonly devicesService: DevicesService) {}

  @Post()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Register or refresh an FCM device token' })
  @ApiResponse({ status: 200, type: DeviceResponseDto })
  @ApiResponse({ status: 401, type: ErrorResponseDto })
  register(
    @CurrentUser('sub') userId: string,
    @Body() dto: RegisterDeviceDto,
  ): Promise<DeviceResponseDto> {
    return this.devicesService.register(userId, dto);
  }

  @Patch(':id/deactivate')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Deactivate a device token (sign-out)' })
  @ApiParam({ name: 'id', description: 'Device token ID' })
  @ApiResponse({ status: 204 })
  @ApiResponse({ status: 403, type: ErrorResponseDto, description: 'NOTIF_002 — not your token' })
  @ApiResponse({ status: 404, type: ErrorResponseDto, description: 'NOTIF_001 — token not found' })
  deactivate(
    @CurrentUser('sub') userId: string,
    @Param('id') tokenId: string,
  ): Promise<void> {
    return this.devicesService.deactivateOwned(userId, tokenId);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Remove a device token' })
  @ApiParam({ name: 'id', description: 'Device token ID' })
  @ApiResponse({ status: 204 })
  @ApiResponse({ status: 403, type: ErrorResponseDto, description: 'NOTIF_002 — not your token' })
  @ApiResponse({ status: 404, type: ErrorResponseDto, description: 'NOTIF_001 — token not found' })
  remove(
    @CurrentUser('sub') userId: string,
    @Param('id') tokenId: string,
  ): Promise<void> {
    return this.devicesService.remove(userId, tokenId);
  }
}
