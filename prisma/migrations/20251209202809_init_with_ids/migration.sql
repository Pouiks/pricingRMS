-- CreateTable
CREATE TABLE "ContractType" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "code" TEXT NOT NULL,
    "label" TEXT NOT NULL,
    "description" TEXT,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL
);

-- CreateTable
CREATE TABLE "CampaignType" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "code" TEXT NOT NULL,
    "label" TEXT NOT NULL,
    "description" TEXT,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL
);

-- CreateTable
CREATE TABLE "AttributeType" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "code" TEXT NOT NULL,
    "label" TEXT NOT NULL,
    "description" TEXT,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL
);

-- CreateTable
CREATE TABLE "PricingFloorCeiling" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "residenceId" TEXT NOT NULL,
    "typologyId" TEXT NOT NULL,
    "contractTypeId" TEXT NOT NULL,
    "priceFloor" DECIMAL,
    "priceCeiling" DECIMAL,
    "currency" TEXT NOT NULL DEFAULT 'EUR',
    "validFrom" DATETIME,
    "validTo" DATETIME,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL
);

-- CreateTable
CREATE TABLE "AttributePremiumRule" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "label" TEXT NOT NULL,
    "attributeTypeId" TEXT NOT NULL,
    "contractTypeId" TEXT NOT NULL,
    "deltaType" TEXT NOT NULL,
    "deltaValue" DECIMAL NOT NULL,
    "currency" TEXT,
    "residenceId" TEXT,
    "typologyId" TEXT,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL
);

-- CreateTable
CREATE TABLE "PricingCampaign" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "code" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "campaignTypeId" TEXT NOT NULL,
    "stayStart" DATETIME,
    "stayEnd" DATETIME,
    "bookingStart" DATETIME,
    "bookingEnd" DATETIME,
    "discountType" TEXT NOT NULL,
    "discountValue" DECIMAL NOT NULL,
    "applyOn" TEXT NOT NULL,
    "residenceId" TEXT,
    "typologyId" TEXT,
    "channels" TEXT,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL
);

-- CreateTable
CREATE TABLE "PromoCode" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "code" TEXT NOT NULL,
    "description" TEXT,
    "campaignId" TEXT,
    "discountType" TEXT NOT NULL,
    "discountValue" DECIMAL NOT NULL,
    "applyOn" TEXT NOT NULL,
    "maxGlobalUsage" INTEGER,
    "maxUsagePerUser" INTEGER,
    "currentUsage" INTEGER NOT NULL DEFAULT 0,
    "validFrom" DATETIME,
    "validTo" DATETIME,
    "isCombinable" BOOLEAN NOT NULL DEFAULT false,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "PromoCode_campaignId_fkey" FOREIGN KEY ("campaignId") REFERENCES "PricingCampaign" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "ReferralProgram" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "code" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "startDate" DATETIME,
    "endDate" DATETIME,
    "residenceId" TEXT,
    "typologyId" TEXT,
    "rewardFilleulType" TEXT NOT NULL,
    "rewardFilleulValue" DECIMAL NOT NULL,
    "rewardFilleulMonths" INTEGER,
    "rewardParrainType" TEXT NOT NULL,
    "rewardParrainValue" DECIMAL NOT NULL,
    "rewardParrainOccurrences" INTEGER,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL
);

-- CreateIndex
CREATE UNIQUE INDEX "ContractType_code_key" ON "ContractType"("code");

-- CreateIndex
CREATE UNIQUE INDEX "CampaignType_code_key" ON "CampaignType"("code");

-- CreateIndex
CREATE UNIQUE INDEX "AttributeType_code_key" ON "AttributeType"("code");

-- CreateIndex
CREATE INDEX "PricingFloorCeiling_residenceId_typologyId_contractTypeId_idx" ON "PricingFloorCeiling"("residenceId", "typologyId", "contractTypeId");

-- CreateIndex
CREATE UNIQUE INDEX "PricingFloorCeiling_residenceId_typologyId_contractTypeId_key" ON "PricingFloorCeiling"("residenceId", "typologyId", "contractTypeId");

-- CreateIndex
CREATE INDEX "AttributePremiumRule_attributeTypeId_idx" ON "AttributePremiumRule"("attributeTypeId");

-- CreateIndex
CREATE INDEX "AttributePremiumRule_residenceId_typologyId_idx" ON "AttributePremiumRule"("residenceId", "typologyId");

-- CreateIndex
CREATE UNIQUE INDEX "PricingCampaign_code_key" ON "PricingCampaign"("code");

-- CreateIndex
CREATE INDEX "PricingCampaign_code_idx" ON "PricingCampaign"("code");

-- CreateIndex
CREATE INDEX "PricingCampaign_residenceId_typologyId_idx" ON "PricingCampaign"("residenceId", "typologyId");

-- CreateIndex
CREATE UNIQUE INDEX "PromoCode_code_key" ON "PromoCode"("code");

-- CreateIndex
CREATE INDEX "PromoCode_code_idx" ON "PromoCode"("code");

-- CreateIndex
CREATE UNIQUE INDEX "ReferralProgram_code_key" ON "ReferralProgram"("code");

-- CreateIndex
CREATE INDEX "ReferralProgram_code_idx" ON "ReferralProgram"("code");

-- CreateIndex
CREATE INDEX "ReferralProgram_residenceId_typologyId_idx" ON "ReferralProgram"("residenceId", "typologyId");
