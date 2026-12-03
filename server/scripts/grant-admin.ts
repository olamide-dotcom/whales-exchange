import 'dotenv/config'
import { PrismaClient } from '@prisma/client'

const email = process.argv[2]?.trim().toLowerCase()

async function main() {
  if (!email) throw new Error('Usage: npm run admin:grant -- user@example.com')
  const prisma = new PrismaClient()

  try {
    const user = await prisma.user.findUnique({ where: { email }, select: { id: true, email: true } })
    if (!user) throw new Error(`No account found for ${email}. Register the account first.`)

    const role = await prisma.role.upsert({
      where: { name: 'ADMIN' },
      update: {},
      create: { name: 'ADMIN', permissions: ['deposit:review', 'wallet-address:manage', 'asset-price:manage'] },
    })
    await prisma.userRole.upsert({
      where: { userId_roleId: { userId: user.id, roleId: role.id } },
      update: {},
      create: { userId: user.id, roleId: role.id },
    })
    process.stdout.write(`Administrator access granted to ${user.email}\n`)
  } finally {
    await prisma.$disconnect()
  }
}

main().catch((error: unknown) => {
  process.stderr.write(`${error instanceof Error ? error.message : String(error)}\n`)
  process.exitCode = 1
})
