import { Controller, Get, UseGuards } from '@nestjs/common';
import { Role } from '@prisma/client';
import { UsersService } from './users.service';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { Roles } from '../common/decorators/roles.decorator';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import type { AuthenticatedUser } from '../common/decorators/current-user.decorator';

@Controller('users')
export class UsersController {
	constructor(private readonly usersService: UsersService) {}

	@UseGuards(JwtAuthGuard)
	@Get('me')
	async getMe(@CurrentUser() user: AuthenticatedUser) {
		const dbUser = await this.usersService.findById(user.sub);
		if (!dbUser) {
			return null;
		}
		const { password, ...safeUser } = dbUser;
		return safeUser;
	}

	@UseGuards(JwtAuthGuard, RolesGuard)
	@Roles(Role.ADMIN)
	@Get()
	async findAllClients() {
		const clients = await this.usersService.findAllClients();
		return clients.map((client) => ({
			...client,
			orders: client.orders.map((order) => ({
				...order,
				totalAmount: Number(order.totalAmount),
			})),
		}));
	}

	@UseGuards(JwtAuthGuard, RolesGuard)
	@Roles(Role.ADMIN)
	@Get('metrics')
	async metrics() {
		return this.usersService.getMetrics();
	}
}
