import { PrismaClient, Role, OrderStatus } from '@prisma/client'
import * as bcrypt from 'bcrypt'

const prisma = new PrismaClient()

async function main() {
  const password = await bcrypt.hash('Admin123!', 10)

  await prisma.user.upsert({
    where: { email: 'admin@nocibe.com' },
    update: {},
    create: {
      name: 'Administrateur NOCIBE',
      email: 'admin@nocibe.com',
      password,
      role: Role.ADMIN,
      phone: '+221000000000',
      address: '12 Parc Industriel, Dakar',
    },
  })

  const clientPassword = await bcrypt.hash('Client123!', 10)

  const client = await prisma.user.upsert({
    where: { email: 'client@nocibe.com' },
    update: {},
    create: {
      name: 'Construction Dev SARL',
      email: 'client@nocibe.com',
      password: clientPassword,
      role: Role.CLIENT,
      phone: '+221118888888',
      address: 'Avenue du Ciment, Dakar',
    },
  })

  await prisma.cart.upsert({
    where: { userId: client.id },
    update: {},
    create: {
      userId: client.id,
    },
  })

  const productSeed = [
    {
      sku: 'NC-45-PRM',
      name: 'CPJ 45 Ciment Premium',
      type: 'Portland',
      description: 'Haute resistance pour fondations structurelles',
      price: 8500,
      stock: 1240,
      imageUrl: '/images/cement-1.jpg',
      grade: '45R',
      unit: 'sac 50kg',
    },
    {
      sku: 'NC-35-STD',
      name: 'CPJ 35 Melange Standard',
      type: 'Portland',
      description: 'Ideal pour la finition et la maconnerie generale',
      price: 6750,
      stock: 4800,
      imageUrl: '/images/cement-2.jpg',
      grade: '35N',
      unit: 'sac 50kg',
    },
    {
      sku: 'NC-55-HES',
      name: 'CPA 55 Haute Resistance',
      type: 'Haute Resistance',
      description: 'Prise rapide pour elements precoules',
      price: 12200,
      stock: 85,
      imageUrl: '/images/cement-3.jpg',
      grade: '55R',
      unit: 'sac 50kg',
    },
    {
      sku: 'NC-W-32',
      name: 'Ciment Portland Blanc',
      type: 'Specialise',
      description: 'Applications esthetiques architecturales',
      price: 15400,
      stock: 420,
      imageUrl: '/images/cement-4.jpg',
      grade: 'WHT',
      unit: 'sac 50kg',
    },
  ]

  const products = await Promise.all(
    productSeed.map((product) =>
      prisma.product.upsert({
        where: { sku: product.sku },
        update: product,
        create: product,
      }),
    ),
  )

  await prisma.order.upsert({
    where: { orderNumber: 'NCB-0001' },
    update: {},
    create: {
      orderNumber: 'NCB-0001',
      userId: client.id,
      totalAmount: 850000,
      status: OrderStatus.EN_LIVRAISON,
      deliveryAddress: client.address ?? 'Depot Client',
      items: {
        create: [
          {
            productId: products[0].id,
            quantity: 100,
            price: products[0].price,
            productName: products[0].name,
          },
        ],
      },
      history: {
        create: [
          { status: OrderStatus.EN_ATTENTE },
          { status: OrderStatus.CONFIRMEE },
          { status: OrderStatus.EN_PREPARATION },
          { status: OrderStatus.EN_LIVRAISON },
        ],
      },
    },
  })

  console.log('Seed data inserted successfully')
}

main()
  .catch((e) => {
    console.error(e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
