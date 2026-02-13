import { Controller, Post, Get, Param, Body, UseGuards, Request } from '@nestjs/common';
import { ShiftService } from './shift.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { UserRole } from '../user/user.entity';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { IsNumber, Min } from 'class-validator';

class OpenShiftDto {
  @IsNumber({}, { message: 'เงินเริ่มต้นต้องเป็นตัวเลข' })
  @Min(0, { message: 'เงินเริ่มต้นต้องไม่ติดลบ' })
  opening_cash: number;
}

class CloseShiftDto {
  @IsNumber({}, { message: 'เงินปิดกะต้องเป็นตัวเลข' })
  @Min(0, { message: 'เงินปิดกะต้องไม่ติดลบ' })
  closing_cash: number;
}

@ApiTags('Shifts')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('shifts')
export class ShiftController {
  constructor(private shiftService: ShiftService) {}

  @Post('open')
  async openShift(@Request() req: any, @Body() dto: OpenShiftDto) {
    return this.shiftService.openShift(req.user.id, dto.opening_cash);
  }

  @Post(':id/close')
  async closeShift(@Param('id') id: number, @Body() dto: CloseShiftDto) {
    return this.shiftService.closeShift(id, dto.closing_cash);
  }

  @Get('current')
  async getCurrentShift(@Request() req: any) {
    return this.shiftService.getCurrentShift(req.user.id);
  }

  @Get(':id/summary')
  async getShiftSummary(@Param('id') id: number) {
    return this.shiftService.getShiftSummary(id);
  }

  @Get()
  @UseGuards(RolesGuard)
  @Roles(UserRole.MANAGER)
  async getAllShifts() {
    return this.shiftService.getAllShifts();
  }
}
