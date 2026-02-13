import { Controller, Get, Patch, Param, Body, UseGuards, Request } from '@nestjs/common';
import { UserService } from './user.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { UserRole } from './user.entity';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';

@ApiTags('Users')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('users')
export class UserController {
  constructor(private userService: UserService) {}

  @Get('me')
  async getMe(@Request() req: any) {
    const user = await this.userService.findById(req.user.id);
    if (!user) return null;
    const { password_hash, ...result } = user;
    return result;
  }

  @Get()
  @UseGuards(RolesGuard)
  @Roles(UserRole.MANAGER)
  async findAll() {
    return this.userService.findAll();
  }

  @Patch(':id')
  @UseGuards(RolesGuard)
  @Roles(UserRole.MANAGER)
  async update(@Param('id') id: number, @Body() body: any) {
    return this.userService.update(id, body);
  }

  @Get(':id/shifts')
  @UseGuards(RolesGuard)
  @Roles(UserRole.MANAGER)
  async getUserShifts(@Param('id') id: number) {
    return this.userService.getUserShiftHistory(id);
  }
}
