import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import path from 'node:path';
import { execSync } from 'node:child_process';
import { MySqlContainer, StartedMySqlContainer } from '@testcontainers/mysql';
import { AppModule } from './../src/app.module';

describe('NOCIBE API e2e', () => {
  jest.setTimeout(120000);

  let app: INestApplication;
  let container: StartedMySqlContainer;
  let clientToken: string;
  let adminToken: string;

  beforeAll(async () => {
    container = await new MySqlContainer('mysql:8.0')
      .withDatabase('nocibe_e2e')
      .withUsername('test')
      .withUserPassword('test')
      .start();

    process.env.DATABASE_URL = container.getConnectionUri();
    process.env.JWT_SECRET = process.env.JWT_SECRET ?? 'e2e-secret';
    process.env.JWT_EXPIRES_IN = '1d';

    const backendRoot = path.resolve(__dirname, '..');
    execSync('npx prisma migrate deploy', {
      cwd: backendRoot,
      env: { ...process.env },
      stdio: 'inherit',
    });
    execSync('npx prisma db seed', {
      cwd: backendRoot,
      env: { ...process.env },
      stdio: 'inherit',
    });

    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    await app.init();
  });

  afterAll(async () => {
    await app.close();
    await container.stop();
  });

  it('exposes the product catalogue', async () => {
    const response = await request(app.getHttpServer()).get('/products').expect(200);
    expect(Array.isArray(response.body)).toBe(true);
    expect(response.body.length).toBeGreaterThan(0);
  });

  it('executes a full client-to-admin order workflow', async () => {
    const registerResponse = await request(app.getHttpServer())
      .post('/auth/register')
      .send({
        name: 'Client E2E',
        email: 'client.e2e@nocibe.test',
        password: 'Client123!',
        phone: '+221778889900',
        address: 'Site E2E, Dakar',
      })
      .expect(201);

    clientToken = registerResponse.body.accessToken;
    expect(clientToken).toBeDefined();

    const productsResponse = await request(app.getHttpServer()).get('/products').expect(200);
    const product = productsResponse.body[0];
    expect(product).toBeDefined();

    const createOrderResponse = await request(app.getHttpServer())
      .post('/orders')
      .set('Authorization', `Bearer ${clientToken}`)
      .send({
        deliveryAddress: 'Chantier Principal, Dakar',
        items: [
          {
            productId: product.id,
            quantity: 2,
          },
        ],
      })
      .expect(201);

    const createdOrderId: number = createOrderResponse.body.id;
    expect(createdOrderId).toBeDefined();

    const myOrdersResponse = await request(app.getHttpServer())
      .get('/orders/me')
      .set('Authorization', `Bearer ${clientToken}`)
      .expect(200);

    expect(myOrdersResponse.body.some((order: { id: number }) => order.id === createdOrderId)).toBe(true);

    const loginResponse = await request(app.getHttpServer())
      .post('/auth/login')
      .send({ email: 'admin@nocibe.com', password: 'Admin123!' })
      .expect(200);

    adminToken = loginResponse.body.accessToken;
    expect(adminToken).toBeDefined();

    const updateResponse = await request(app.getHttpServer())
      .put(`/orders/${createdOrderId}/status`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ status: 'EN_PREPARATION' })
      .expect(200);

    expect(updateResponse.body.status).toBe('EN_PREPARATION');

    const ordersResponse = await request(app.getHttpServer())
      .get('/orders')
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(200);

    expect(ordersResponse.body.some((order: { id: number; status: string }) => order.id === createdOrderId && order.status === 'EN_PREPARATION')).toBe(true);
  });
});
