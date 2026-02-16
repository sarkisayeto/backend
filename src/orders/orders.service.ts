import {
	Injectable,
	NotFoundException,
	BadRequestException,
	ForbiddenException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateOrderDto } from './dto/create-order.dto';
import { UpdateOrderStatusDto } from './dto/update-order-status.dto';
import { OrderStatus, Role } from '@prisma/client';
import { ProductsService } from '../products/products.service';

@Injectable()
export class OrdersService {
	constructor(
		private readonly prisma: PrismaService,
		private readonly productsService: ProductsService,
	) { }

	async create(userId: number, payload: CreateOrderDto) {
		const { items, deliveryAddress } = payload;

		let totalAmount = 0;
		const orderItemsData: any[] = [];

		for (const item of items) {
			const product = await this.productsService.assertStock(item.productId, item.quantity);
			totalAmount += Number(product.price) * item.quantity;
			orderItemsData.push({
				productId: item.productId,
				quantity: item.quantity,
				price: product.price,
				productName: product.name,
			});
		}

		return this.prisma.$transaction(async (tx) => {
			for (const item of items) {
				await tx.product.update({
					where: { id: item.productId },
					data: { stock: { decrement: item.quantity } },
				});
			}

			const order = await tx.order.create({
				data: {
					orderNumber: `CMD-${Date.now()}`,
					userId,
					totalAmount,
					deliveryAddress,
					status: OrderStatus.EN_ATTENTE,
					items: {
						create: orderItemsData,
					},
					history: {
						create: { status: OrderStatus.EN_ATTENTE },
					},
				},
				include: { items: true },
			});

			return order;
		});
	}

	findAll() {
		return this.prisma.order.findMany({
			include: { user: { select: { name: true, email: true, phone: true } }, items: true },
			orderBy: { createdAt: 'desc' },
		});
	}

	findAllForUser(userId: number) {
		return this.prisma.order.findMany({
			where: { userId },
			include: { items: true },
			orderBy: { createdAt: 'desc' },
		});
	}

	async findOne(id: number, userContext?: { id: number; role: Role }) {
		const order = await this.prisma.order.findUnique({
			where: { id },
			include: { items: true, history: { orderBy: { changedAt: 'desc' } }, user: true },
		});

		if (!order) throw new NotFoundException('Commande introuvable');

		if (userContext && userContext.role !== Role.ADMIN && order.userId !== userContext.id) {
			throw new ForbiddenException('Acces interdit a cette commande');
		}

		return order;
	}

	async updateStatus(id: number, payload: UpdateOrderStatusDto) {
		const { status } = payload;
		const order = await this.findOne(id);
		if (order.status === status) return order;

		return this.prisma.order.update({
			where: { id },
			data: {
				status,
				history: {
					create: { status },
				},
			},
			include: { items: true, history: true },
		});
	}
}
