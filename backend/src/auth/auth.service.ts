import { Injectable, UnauthorizedException, ConflictException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
import { UserService } from '../user/user.service';
import { User, UserRole } from '../user/user.entity';

@Injectable()
export class AuthService {
  constructor(
    private userService: UserService,
    private jwtService: JwtService,
  ) {}

  async register(data: { username: string; email: string; password: string; full_name: string; role?: UserRole }) {
    const existing = await this.userService.findByUsername(data.username);
    if (existing) {
      throw new ConflictException('Username already exists');
    }

    const password_hash = await bcrypt.hash(data.password, 10);
    const user = await this.userService.create({
      username: data.username,
      email: data.email,
      password_hash,
      full_name: data.full_name,
      role: data.role || UserRole.EMPLOYEE,
    });

    const { password_hash: _, ...result } = user;
    return result;
  }

  async login(username: string, password: string) {
    const user = await this.userService.findByUsername(username);
    if (!user || !user.is_active) {
      throw new UnauthorizedException('Invalid credentials');
    }

    const isMatch = await bcrypt.compare(password, user.password_hash);
    if (!isMatch) {
      throw new UnauthorizedException('Invalid credentials');
    }

    const payload = { sub: user.id, username: user.username, role: user.role };
    return {
      access_token: this.jwtService.sign(payload),
      user: {
        id: user.id,
        username: user.username,
        email: user.email,
        full_name: user.full_name,
        role: user.role,
      },
    };
  }
}
