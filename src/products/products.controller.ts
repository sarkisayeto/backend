import {
	Body,
	Controller,
	Delete,
	Get,
	Param,
	ParseIntPipe,
	Post,
	Put,
	UseGuards,
} from '@nestjs/common';
import { Role } from '@prisma/client';
import { ProductsService } from './products.service';
import { CreateProductDto } from './dto/create-product.dto';
import { UpdateProductDto } from './dto/update-product.dto';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { Roles } from '../common/decorators/roles.decorator';

@Controller('products')
export class ProductsController {
	constructor(private readonly productsService: ProductsService) {}

	private mapProduct(product: any) {
		return {
			...product,
			price: Number(product.price),
		};
	}

	@Get()
	async findAll() {
		const products = await this.productsService.findAll();
		return products.map((product) => this.mapProduct(product));
	}

	@Get(':id')
	async findOne(@Param('id', ParseIntPipe) id: number) {
		const product = await this.productsService.findOne(id);
		return this.mapProduct(product);
	}

	@UseGuards(JwtAuthGuard, RolesGuard)
	@Roles(Role.ADMIN)
	@Post()
	async create(@Body() payload: CreateProductDto) {
		const product = await this.productsService.create(payload);
		return this.mapProduct(product);
	}

	@UseGuards(JwtAuthGuard, RolesGuard)
	@Roles(Role.ADMIN)
	@Put(':id')
	async update(@Param('id', ParseIntPipe) id: number, @Body() payload: UpdateProductDto) {
		const product = await this.productsService.update(id, payload);
		return this.mapProduct(product);
	}

	@UseGuards(JwtAuthGuard, RolesGuard)
	@Roles(Role.ADMIN)
	@Delete(':id')
	remove(@Param('id', ParseIntPipe) id: number) {
		return this.productsService.remove(id);
	}
}
