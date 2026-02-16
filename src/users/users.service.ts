import { Injectable } from '@nestjs/common';
import { Role } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { Prisma } from '@prisma/client';

@Injectable()
export class UsersService {
	constructor(private readonly prisma: PrismaService) {}

	create(data: Prisma.UserCreateInput) {
		return this.prisma.user.create({ data });
	}

	findByEmail(email: string) {
		return this.prisma.user.findUnique({ where: { email } });
	}

	findById(id: number) {
		return this.prisma.user.findUnique({ where: { id } });
	}

	async ensureCart(userId: number) {
		return this.prisma.cart.upsert({
			where: { userId },
			update: {},
			create: { userId },
		});
	}

	findAllClients() {
		return this.prisma.user.findMany({
			where: { role: Role.CLIENT },
			orderBy: { createdAt: 'desc' },
			select: {
				id: true,
				name: true,
				email: true,
				phone: true,
				address: true,
				createdAt: true,
				role: true,
				orders: {
					select: { id: true, totalAmount: true, status: true, createdAt: true },
				},
			},
		});
	}

	async getMetrics() {
		const [totalClients, totalOrders, revenueAggregate] = await this.prisma.$transaction([
			this.prisma.user.count({ where: { role: Role.CLIENT } }),
			this.prisma.order.count(),
			this.prisma.order.aggregate({ _sum: { totalAmount: true } }),
		]);

		return {
			totalClients,
			totalOrders,
			totalRevenue: Number(revenueAggregate._sum.totalAmount ?? 0),
		};
	}
}
