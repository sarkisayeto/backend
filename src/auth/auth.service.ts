import { ConflictException, Injectable, UnauthorizedException } from '@nestjs/common';
import * as bcrypt from 'bcrypt';
import { JwtService } from '@nestjs/jwt';
import { UsersService } from '../users/users.service';
import { RegisterDto } from './dto/register.dto';
import { LoginDto } from './dto/login.dto';

@Injectable()
export class AuthService {
	constructor(
		private readonly usersService: UsersService,
		private readonly jwtService: JwtService,
	) {}

	async register(payload: RegisterDto) {
		const existing = await this.usersService.findByEmail(payload.email);
		if (existing) {
			throw new ConflictException('Un compte existe deja avec cet email');
		}

		const hashedPassword = await bcrypt.hash(payload.password, 10);
		const user = await this.usersService.create({
			name: payload.name,
			email: payload.email,
			password: hashedPassword,
			phone: payload.phone,
			address: payload.address,
		});

		await this.usersService.ensureCart(user.id);
		return this.buildAuthResponse(user);
	}

	async login(credentials: LoginDto) {
		const user = await this.usersService.findByEmail(credentials.email);
		if (!user) {
			throw new UnauthorizedException('Identifiants invalides');
		}

		const passwordMatch = await bcrypt.compare(credentials.password, user.password);
		if (!passwordMatch) {
			throw new UnauthorizedException('Identifiants invalides');
		}

		return this.buildAuthResponse(user);
	}

	private async buildAuthResponse(user: { id: number; email: string; role: string; name: string }) {
		const payload = { sub: user.id, email: user.email, role: user.role, name: user.name };
		const accessToken = await this.jwtService.signAsync(payload);
		const { role, ...rest } = user;
		return {
			accessToken,
			user: {
				id: user.id,
				email: user.email,
				role: user.role,
				name: user.name,
			},
		};
	}
}
