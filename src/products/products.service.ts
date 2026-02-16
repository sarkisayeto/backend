import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateProductDto } from './dto/create-product.dto';
import { UpdateProductDto } from './dto/update-product.dto';

@Injectable()
export class ProductsService {
	constructor(private readonly prisma: PrismaService) {}

	async create(payload: CreateProductDto) {
		return this.prisma.product.create({ data: payload });
	}

	findAll() {
		return this.prisma.product.findMany({ orderBy: { createdAt: 'desc' } });
	}

	async findOne(id: number) {
		const product = await this.prisma.product.findUnique({ where: { id } });
		if (!product) {
			throw new NotFoundException('Produit introuvable');
		}
		return product;
	}

	async update(id: number, payload: UpdateProductDto) {
		await this.findOne(id);
		return this.prisma.product.update({ where: { id }, data: payload });
	}

	async remove(id: number) {
		await this.findOne(id);
		await this.prisma.product.delete({ where: { id } });
		return { message: 'Produit supprime' };
	}

	async assertStock(productId: number, quantity: number) {
		const product = await this.findOne(productId);
		if (product.stock < quantity) {
			throw new BadRequestException(`Stock insuffisant pour ${product.name}`);
		}
		return product;
	}

	async decrementStock(productId: number, quantity: number) {
		await this.assertStock(productId, quantity);
		await this.prisma.product.update({
			where: { id: productId },
			data: { stock: { decrement: quantity } },
		});
	}
}
