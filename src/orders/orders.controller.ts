import {
	Body,
	Controller,
	Get,
	Param,
	ParseIntPipe,
	Post,
	Put,
	UseGuards,
} from '@nestjs/common';
import { Role } from '@prisma/client';
import { OrdersService } from './orders.service';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { Roles } from '../common/decorators/roles.decorator';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import type { AuthenticatedUser } from '../common/decorators/current-user.decorator';
import { CreateOrderDto } from './dto/create-order.dto';
import { UpdateOrderStatusDto } from './dto/update-order-status.dto';

@Controller('orders')
@UseGuards(JwtAuthGuard)
export class OrdersController {
	constructor(private readonly ordersService: OrdersService) { }

	@Post()
	create(@CurrentUser() user: AuthenticatedUser, @Body() payload: CreateOrderDto) {
		return this.ordersService.create(user.sub, payload);
	}

	@Get('me')
	findMine(@CurrentUser() user: AuthenticatedUser) {
		return this.ordersService.findAllForUser(user.sub);
	}

	@UseGuards(RolesGuard)
	@Roles(Role.ADMIN)
	@Get()
	findAll() {
		return this.ordersService.findAll();
	}

	@Get(':id')
	findOne(@CurrentUser() user: AuthenticatedUser, @Param('id', ParseIntPipe) id: number) {
		return this.ordersService.findOne(id, { id: user.sub, role: user.role as Role });
	}

	@UseGuards(RolesGuard)
	@Roles(Role.ADMIN)
	@Put(':id/status')
	updateStatus(@Param('id', ParseIntPipe) id: number, @Body() payload: UpdateOrderStatusDto) {
		return this.ordersService.updateStatus(id, payload);
	}
}
