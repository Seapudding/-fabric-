import { Controller, Post, Body, UseGuards, Req, Get } from '@nestjs/common';
import { DevicesService } from './devices.service';
import { BindDeviceDto, VerifyDeviceDto } from './dto/device.dto';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { RolesGuard } from '../auth/roles.guard';
import { Roles } from '../auth/roles.decorator';

@Controller('devices')
export class DevicesController {
  constructor(private readonly devicesService: DevicesService) {}

  @Post('bind')
  @UseGuards(JwtAuthGuard)
  async bindDevice(@Req() req: any, @Body() dto: BindDeviceDto) {
    return this.devicesService.bindDevice(req.user.userId, dto);
  }

  @Post('verify')
  @UseGuards(JwtAuthGuard)
  async verifyDevice(@Req() req: any, @Body() dto: VerifyDeviceDto) {
    return this.devicesService.verifyDevice(req.user.userId, dto);
  }

  @Get('status')
  @UseGuards(JwtAuthGuard)
  async getDeviceStatus(@Req() req: any) {
    const binding = await this.devicesService.getDeviceBinding(req.user.userId);
    return {
      needBindDevice: !binding,
      deviceName: binding?.deviceName,
      status: binding?.status,
    };
  }

  @Post('request-rebind')
  @UseGuards(JwtAuthGuard)
  async requestRebind(@Req() req: any) {
    return this.devicesService.requestRebind(req.user.userId);
  }

  @Post('approve-rebind')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('admin')
  async approveRebind(@Body('bindingId') bindingId: string) {
    await this.devicesService.approveRebind(bindingId);
    return { success: true };
  }
}
