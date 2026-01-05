// import "dotenv/config";
import { PrismaClient } from "../../generated/prisma/client"
// import { PrismaClient } from '@prisma/client/edge'
// import { withAccelerate } from '@prisma/extension-accelerate'

const prisma = new PrismaClient({
	accelerateUrl: process.env.DATABASE_URL ?? '',
})
// .$extends(withAccelerate())

export function getPrismaClient() {
  return prisma
}
