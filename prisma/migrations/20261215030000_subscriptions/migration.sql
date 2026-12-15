-- CreateTable
CREATE TABLE "Plan" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "name" TEXT NOT NULL,
    "tagline" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "audience" TEXT NOT NULL,
    "currency" TEXT NOT NULL DEFAULT 'USD',
    "monthlyPriceCents" INTEGER,
    "annualPriceCents" INTEGER,
    "free" BOOLEAN NOT NULL DEFAULT false,
    "customPricing" BOOLEAN NOT NULL DEFAULT false,
    "recommended" BOOLEAN NOT NULL DEFAULT false,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "listingLimit" INTEGER,
    "staffLimit" INTEGER,
    "featuredPlacements" INTEGER NOT NULL DEFAULT 0,
    "analyticsLevel" TEXT NOT NULL DEFAULT 'basic',
    "supportLevel" TEXT NOT NULL DEFAULT 'community',
    "entitlementsJson" TEXT NOT NULL DEFAULT '{}',
    "featuresJson" TEXT NOT NULL DEFAULT '[]',
    "categoryFeaturesJson" TEXT NOT NULL DEFAULT '{}',
    "excludedJson" TEXT NOT NULL DEFAULT '[]',
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL
);

-- CreateTable
CREATE TABLE "PlanCategory" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "planId" TEXT NOT NULL,
    "category" TEXT NOT NULL,
    "monthlyPriceCents" INTEGER,
    "annualPriceCents" INTEGER,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "PlanCategory_planId_fkey" FOREIGN KEY ("planId") REFERENCES "Plan" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "PartnerProfile" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "operatorId" TEXT NOT NULL,
    "category" TEXT,
    "headline" TEXT,
    "bio" TEXT,
    "city" TEXT,
    "region" TEXT,
    "languages" TEXT,
    "coverUploadId" TEXT,
    "logoUploadId" TEXT,
    "verificationStatus" TEXT NOT NULL DEFAULT 'NOT_SUBMITTED',
    "verificationNote" TEXT,
    "verificationSubmittedAt" DATETIME,
    "verifiedAt" DATETIME,
    "onboardingStep" INTEGER NOT NULL DEFAULT 1,
    "onboardingCompletedAt" DATETIME,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "PartnerProfile_operatorId_fkey" FOREIGN KEY ("operatorId") REFERENCES "Operator" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "VerificationDocument" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "operatorId" TEXT NOT NULL,
    "profileId" TEXT NOT NULL,
    "uploadId" TEXT NOT NULL,
    "type" TEXT NOT NULL,
    "label" TEXT,
    "status" TEXT NOT NULL DEFAULT 'SUBMITTED',
    "reviewNote" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "VerificationDocument_operatorId_fkey" FOREIGN KEY ("operatorId") REFERENCES "Operator" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "VerificationDocument_profileId_fkey" FOREIGN KEY ("profileId") REFERENCES "PartnerProfile" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "VerificationDocument_uploadId_fkey" FOREIGN KEY ("uploadId") REFERENCES "Upload" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "Upload" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "operatorId" TEXT NOT NULL,
    "kind" TEXT NOT NULL,
    "fileName" TEXT NOT NULL,
    "mimeType" TEXT NOT NULL,
    "sizeBytes" INTEGER NOT NULL,
    "data" BLOB NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "Upload_operatorId_fkey" FOREIGN KEY ("operatorId") REFERENCES "Operator" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "Subscription" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "operatorId" TEXT NOT NULL,
    "planId" TEXT NOT NULL,
    "category" TEXT NOT NULL DEFAULT 'tour_operator',
    "billingCycle" TEXT NOT NULL DEFAULT 'monthly',
    "status" TEXT NOT NULL DEFAULT 'ACTIVE',
    "currentPeriodStart" DATETIME,
    "currentPeriodEnd" DATETIME,
    "cancelAtPeriodEnd" BOOLEAN NOT NULL DEFAULT false,
    "cancelledAt" DATETIME,
    "suspendedAt" DATETIME,
    "suspensionReason" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "Subscription_operatorId_fkey" FOREIGN KEY ("operatorId") REFERENCES "Operator" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "Subscription_planId_fkey" FOREIGN KEY ("planId") REFERENCES "Plan" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "SubscriptionOrder" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "number" TEXT NOT NULL,
    "operatorId" TEXT NOT NULL,
    "planId" TEXT NOT NULL,
    "planName" TEXT NOT NULL,
    "category" TEXT NOT NULL,
    "billingCycle" TEXT NOT NULL,
    "kind" TEXT NOT NULL DEFAULT 'new',
    "status" TEXT NOT NULL DEFAULT 'PENDING_PAYMENT',
    "currency" TEXT NOT NULL DEFAULT 'USD',
    "subtotalCents" INTEGER NOT NULL,
    "discountCents" INTEGER NOT NULL DEFAULT 0,
    "discountLabel" TEXT,
    "taxLabel" TEXT,
    "taxRatePct" REAL NOT NULL DEFAULT 0,
    "taxCents" INTEGER NOT NULL DEFAULT 0,
    "totalCents" INTEGER NOT NULL,
    "periodMonths" INTEGER NOT NULL DEFAULT 1,
    "paymentMethod" TEXT,
    "providerRef" TEXT,
    "paymentReference" TEXT,
    "failureReason" TEXT,
    "billingName" TEXT,
    "billingEmail" TEXT,
    "billingPhone" TEXT,
    "billingCompany" TEXT,
    "billingAddress" TEXT,
    "billingCountry" TEXT,
    "billingTaxId" TEXT,
    "termsAcceptedAt" DATETIME,
    "eventsJson" TEXT NOT NULL DEFAULT '[]',
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    "paidAt" DATETIME,
    "failedAt" DATETIME,
    "cancelledAt" DATETIME,
    "expiresAt" DATETIME,
    CONSTRAINT "SubscriptionOrder_operatorId_fkey" FOREIGN KEY ("operatorId") REFERENCES "Operator" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "SubscriptionOrder_planId_fkey" FOREIGN KEY ("planId") REFERENCES "Plan" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "SubscriptionInvoice" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "number" TEXT NOT NULL,
    "operatorId" TEXT NOT NULL,
    "orderId" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'ISSUED',
    "planName" TEXT NOT NULL,
    "category" TEXT NOT NULL,
    "billingCycle" TEXT NOT NULL,
    "periodLabel" TEXT NOT NULL,
    "currency" TEXT NOT NULL,
    "subtotalCents" INTEGER NOT NULL,
    "discountCents" INTEGER NOT NULL DEFAULT 0,
    "discountLabel" TEXT,
    "taxLabel" TEXT,
    "taxRatePct" REAL NOT NULL DEFAULT 0,
    "taxCents" INTEGER NOT NULL DEFAULT 0,
    "totalCents" INTEGER NOT NULL,
    "billingName" TEXT,
    "billingEmail" TEXT,
    "billingCompany" TEXT,
    "billingAddress" TEXT,
    "billingCountry" TEXT,
    "billingTaxId" TEXT,
    "paymentMethod" TEXT,
    "paymentRef" TEXT,
    "issuedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "paidAt" DATETIME,
    CONSTRAINT "SubscriptionInvoice_operatorId_fkey" FOREIGN KEY ("operatorId") REFERENCES "Operator" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "SubscriptionInvoice_orderId_fkey" FOREIGN KEY ("orderId") REFERENCES "SubscriptionOrder" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "PlatformEnquiry" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "name" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "company" TEXT,
    "category" TEXT,
    "planInterest" TEXT,
    "message" TEXT NOT NULL,
    "handledAt" DATETIME,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- CreateIndex
CREATE INDEX "PlanCategory_category_idx" ON "PlanCategory"("category");

-- CreateIndex
CREATE UNIQUE INDEX "PlanCategory_planId_category_key" ON "PlanCategory"("planId", "category");

-- CreateIndex
CREATE UNIQUE INDEX "PartnerProfile_operatorId_key" ON "PartnerProfile"("operatorId");

-- CreateIndex
CREATE INDEX "VerificationDocument_operatorId_idx" ON "VerificationDocument"("operatorId");

-- CreateIndex
CREATE INDEX "VerificationDocument_profileId_idx" ON "VerificationDocument"("profileId");

-- CreateIndex
CREATE INDEX "Upload_operatorId_idx" ON "Upload"("operatorId");

-- CreateIndex
CREATE UNIQUE INDEX "Subscription_operatorId_key" ON "Subscription"("operatorId");

-- CreateIndex
CREATE UNIQUE INDEX "SubscriptionOrder_number_key" ON "SubscriptionOrder"("number");

-- CreateIndex
CREATE INDEX "SubscriptionOrder_operatorId_idx" ON "SubscriptionOrder"("operatorId");

-- CreateIndex
CREATE INDEX "SubscriptionOrder_status_idx" ON "SubscriptionOrder"("status");

-- CreateIndex
CREATE UNIQUE INDEX "SubscriptionInvoice_number_key" ON "SubscriptionInvoice"("number");

-- CreateIndex
CREATE UNIQUE INDEX "SubscriptionInvoice_orderId_key" ON "SubscriptionInvoice"("orderId");

-- CreateIndex
CREATE INDEX "SubscriptionInvoice_operatorId_idx" ON "SubscriptionInvoice"("operatorId");

-- CreateIndex
CREATE INDEX "PlatformEnquiry_createdAt_idx" ON "PlatformEnquiry"("createdAt");

