-- CreateTable
CREATE TABLE "HelpAsset" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "kind" TEXT NOT NULL,
    "fileName" TEXT NOT NULL,
    "mimeType" TEXT NOT NULL,
    "sizeBytes" INTEGER NOT NULL,
    "data" BLOB NOT NULL,
    "uploadedBy" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- CreateTable
CREATE TABLE "HelpSetting" (
    "key" TEXT NOT NULL PRIMARY KEY,
    "value" TEXT NOT NULL,
    "updatedAt" DATETIME NOT NULL
);

-- CreateTable
CREATE TABLE "HelpGuide" (
    "id" TEXT NOT NULL PRIMARY KEY,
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
    "publishedAt" DATETIME,
    "createdBy" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "HelpGuide_pdfAssetId_fkey" FOREIGN KEY ("pdfAssetId") REFERENCES "HelpAsset" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "HelpGuide_thumbnailAssetId_fkey" FOREIGN KEY ("thumbnailAssetId") REFERENCES "HelpAsset" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "HelpGuidePlan" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "guideId" TEXT NOT NULL,
    "planId" TEXT NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "HelpGuidePlan_guideId_fkey" FOREIGN KEY ("guideId") REFERENCES "HelpGuide" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "HelpGuidePlan_planId_fkey" FOREIGN KEY ("planId") REFERENCES "Plan" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "HelpGuideProgress" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "guideId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "completedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "HelpGuideProgress_guideId_fkey" FOREIGN KEY ("guideId") REFERENCES "HelpGuide" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "HelpGuideProgress_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE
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
