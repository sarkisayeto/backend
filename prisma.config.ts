import 'dotenv/config'
import { defineConfig } from '@prisma/config'

// Make datasource URL optional during build (e.g. container image build)
// so that `prisma generate` can run without DATABASE_URL present.
const fallbackUrl = 'mysql://root:rootpassword@db:3306/nocibe'
const databaseUrl = process.env.DATABASE_URL ?? fallbackUrl

export default defineConfig({
  schema: './prisma/schema.prisma',
  datasource: {
    url: databaseUrl,
  },
})
