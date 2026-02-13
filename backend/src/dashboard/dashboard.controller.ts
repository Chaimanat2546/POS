import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import { DashboardService } from './dashboard.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { UserRole } from '../user/user.entity';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';

@ApiTags('Dashboard')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(UserRole.MANAGER)
@Controller('dashboard')
export class DashboardController {
  constructor(private dashboardService: DashboardService) {}

  @Get('summary')
  async getSummary() {
    return this.dashboardService.getSummary();
  }

  @Get('daily')
  async getDailySales(@Query('date') date: string) {
    return this.dashboardService.getDailySales(date || new Date().toISOString().slice(0, 10));
  }

  @Get('monthly')
  async getMonthlySales(@Query('year') year: number, @Query('month') month: number) {
    const now = new Date();
    return this.dashboardService.getMonthlySales(year || now.getFullYear(), month || now.getMonth() + 1);
  }

  @Get('yearly')
  async getYearlySales(@Query('year') year: number) {
    return this.dashboardService.getYearlySales(year || new Date().getFullYear());
  }
}
