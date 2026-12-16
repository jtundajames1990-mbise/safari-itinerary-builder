-- CreateTable
CREATE TABLE "HelpAsset" (
    "id" TEXT NOT NULL,
    "kind" TEXT NOT NULL,
    "fileName" TEXT NOT NULL,
    "mimeType" TEXT NOT NULL,
    "sizeBytes" INTEGER NOT NULL,
    "data" BYTEA NOT NULL,
    "uploadedBy" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "HelpAsset_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "HelpSetting" (
    "key" TEXT NOT NULL,
    "value" TEXT NOT NULL,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "HelpSetting_pkey" PRIMARY KEY ("key")
);

-- CreateTable
CREATE TABLE "HelpGuide" (
    "id" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "category" TEXT NOT NULL,
    "summary" TEXT NOT NULL,
    "language" TEXT NOT NULL DEFAULT 'English',
    "readingMinutes" INTEGER NOT NULL DEFAULT 5,
    "bodyJson" TEXT NOT NULL DEFAULT '{}',
    "status" TEXT NOT NULL DEFAULT 'DRAFT',
    "access" TEXT NOT NULL DEFAULT 'FREE',
    "featured" BOOLEAN NOT NULL DEFAULT false,
    "version" INTEGER NOT NULL DEFAULT 1,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "videoUrl" TEXT,
    "videoTitle" TEXT,
    "pdfMode" TEXT NOT NULL DEFAULT 'GENERATED',
    "pdfAssetId" TEXT,
    "thumbnailAssetId" TEXT,
    "views" INTEGER NOT NULL DEFAULT 0,
    "downloads" INTEGER NOT NULL DEFAULT 0,
    "publishedAt" TIMESTAMP(3),
    "createdBy" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "HelpGuide_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "HelpGuidePlan" (
    "id" TEXT NOT NULL,
    "guideId" TEXT NOT NULL,
    "planId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "HelpGuidePlan_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "HelpGuideProgress" (
    "id" TEXT NOT NULL,
    "guideId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "completedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "HelpGuideProgress_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "HelpGuide_slug_key" ON "HelpGuide"("slug");

-- CreateIndex
CREATE INDEX "HelpGuide_status_category_idx" ON "HelpGuide"("status", "category");

-- CreateIndex
CREATE INDEX "HelpGuide_category_idx" ON "HelpGuide"("category");

-- CreateIndex
CREATE UNIQUE INDEX "HelpGuidePlan_guideId_planId_key" ON "HelpGuidePlan"("guideId", "planId");

-- CreateIndex
CREATE INDEX "HelpGuidePlan_planId_idx" ON "HelpGuidePlan"("planId");

-- CreateIndex
CREATE UNIQUE INDEX "HelpGuideProgress_guideId_userId_key" ON "HelpGuideProgress"("guideId", "userId");

-- CreateIndex
CREATE INDEX "HelpGuideProgress_userId_idx" ON "HelpGuideProgress"("userId");

-- AddForeignKey
ALTER TABLE "HelpGuide" ADD CONSTRAINT "HelpGuide_pdfAssetId_fkey" FOREIGN KEY ("pdfAssetId") REFERENCES "HelpAsset"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "HelpGuide" ADD CONSTRAINT "HelpGuide_thumbnailAssetId_fkey" FOREIGN KEY ("thumbnailAssetId") REFERENCES "HelpAsset"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "HelpGuidePlan" ADD CONSTRAINT "HelpGuidePlan_guideId_fkey" FOREIGN KEY ("guideId") REFERENCES "HelpGuide"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "HelpGuidePlan" ADD CONSTRAINT "HelpGuidePlan_planId_fkey" FOREIGN KEY ("planId") REFERENCES "Plan"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "HelpGuideProgress" ADD CONSTRAINT "HelpGuideProgress_guideId_fkey" FOREIGN KEY ("guideId") REFERENCES "HelpGuide"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "HelpGuideProgress" ADD CONSTRAINT "HelpGuideProgress_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
