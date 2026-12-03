-- CreateEnum
CREATE TYPE "WalletSetupStatus" AS ENUM ('PENDING', 'READY');

-- CreateTable
CREATE TABLE "WalletSetupRequest" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "assetId" TEXT NOT NULL,
    "status" "WalletSetupStatus" NOT NULL DEFAULT 'PENDING',
    "requestedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "completedAt" TIMESTAMP(3),

    CONSTRAINT "WalletSetupRequest_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "WalletSetupRequest_userId_assetId_key" ON "WalletSetupRequest"("userId", "assetId");

-- CreateIndex
CREATE INDEX "WalletSetupRequest_status_requestedAt_idx" ON "WalletSetupRequest"("status", "requestedAt");

-- AddForeignKey
ALTER TABLE "WalletSetupRequest" ADD CONSTRAINT "WalletSetupRequest_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "WalletSetupRequest" ADD CONSTRAINT "WalletSetupRequest_assetId_fkey" FOREIGN KEY ("assetId") REFERENCES "Asset"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
