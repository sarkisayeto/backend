import { Injectable, OnModuleInit, INestApplication } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PrismaClient } from '@prisma/client';
import { PrismaMariaDb } from '@prisma/adapter-mariadb';

@Injectable()
export class PrismaService extends PrismaClient implements OnModuleInit {
	constructor(configService: ConfigService) {
		const databaseUrl = configService.get<string>('DATABASE_URL') ?? process.env.DATABASE_URL;
		if (!databaseUrl) {
			throw new Error('DATABASE_URL env variable is not set.');
		}
		super({ adapter: new PrismaMariaDb(databaseUrl) });
	}

	async onModuleInit() {
		await this.$connect();
	}

	async enableShutdownHooks(app: INestApplication) {
		process.on('beforeExit', async () => {
			await app.close();
		});
	}
}
