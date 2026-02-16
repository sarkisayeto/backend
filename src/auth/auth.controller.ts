import { Body, Controller, Get, Post, UseGuards } from '@nestjs/common';
import { AuthService } from './auth.service';
import { RegisterDto } from './dto/register.dto';
import { LoginDto } from './dto/login.dto';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import type { AuthenticatedUser } from '../common/decorators/current-user.decorator';
import { UsersService } from '../users/users.service';

@Controller('auth')
export class AuthController {
	constructor(
		private readonly authService: AuthService,
		private readonly usersService: UsersService,
	) {}

	@Post('register')
	register(@Body() payload: RegisterDto) {
		return this.authService.register(payload);
	}

	@Post('login')
	login(@Body() credentials: LoginDto) {
		return this.authService.login(credentials);
	}

	@UseGuards(JwtAuthGuard)
	@Get('profile')
	async profile(@CurrentUser() user: AuthenticatedUser) {
		const dbUser = await this.usersService.findById(user.sub);
		if (!dbUser) {
			return null;
		}
		const { password, ...safeUser } = dbUser;
		return safeUser;
	}
}
