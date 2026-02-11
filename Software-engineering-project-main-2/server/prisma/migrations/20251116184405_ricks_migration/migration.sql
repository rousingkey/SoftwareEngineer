-- CreateTable
CREATE TABLE `Assessments` (
    `assessmentId` INTEGER NOT NULL AUTO_INCREMENT,
    `title` VARCHAR(191) NOT NULL,
    `description` VARCHAR(191) NULL,
    `classId` INTEGER NOT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,
    `isPublished` BOOLEAN NOT NULL DEFAULT false,
    `timeLimitMin` INTEGER NULL,

    PRIMARY KEY (`assessmentId`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `Classes` (
    `classId` INTEGER NOT NULL AUTO_INCREMENT,
    `instructorId` INTEGER NOT NULL,
    `classCode` VARCHAR(50) NOT NULL,
    `name` VARCHAR(255) NOT NULL,
    `createdAt` TIMESTAMP(0) NULL DEFAULT CURRENT_TIMESTAMP(0),

    UNIQUE INDEX `classCode`(`classCode`),
    INDEX `instructorId`(`instructorId`),
    PRIMARY KEY (`classId`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `Enrollments` (
    `enrollmentId` INTEGER NOT NULL AUTO_INCREMENT,
    `classId` INTEGER NOT NULL,
    `studentId` INTEGER NOT NULL,
    `enrolledAt` TIMESTAMP(0) NULL DEFAULT CURRENT_TIMESTAMP(0),

    INDEX `studentId`(`studentId`),
    UNIQUE INDEX `classId`(`classId`, `studentId`),
    PRIMARY KEY (`enrollmentId`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `ExamAttempts` (
    `attemptId` INTEGER NOT NULL AUTO_INCREMENT,
    `assessmentId` INTEGER NOT NULL,
    `studentId` INTEGER NOT NULL,
    `responses` JSON NULL,
    `score` DECIMAL(5, 2) NULL,
    `startedAt` TIMESTAMP(0) NULL DEFAULT CURRENT_TIMESTAMP(0),
    `submittedAt` TIMESTAMP(0) NULL,
    `timeLimitMins` INTEGER NULL,

    INDEX `assessmentId`(`assessmentId`),
    INDEX `studentId`(`studentId`),
    PRIMARY KEY (`attemptId`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `Questions` (
    `questionId` INTEGER NOT NULL AUTO_INCREMENT,
    `assessmentId` INTEGER NOT NULL,
    `text` TEXT NOT NULL,
    `type` ENUM('MCQ', 'FREE_RESPONSE') NOT NULL,
    `options` JSON NULL,
    `answer` JSON NULL,
    `difficulty` INTEGER NULL DEFAULT 1,
    `createdAt` TIMESTAMP(0) NULL DEFAULT CURRENT_TIMESTAMP(0),

    INDEX `assessmentId`(`assessmentId`),
    PRIMARY KEY (`questionId`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `Users` (
    `userId` INTEGER NOT NULL AUTO_INCREMENT,
    `email` VARCHAR(255) NOT NULL,
    `passwordHash` VARCHAR(255) NULL,
    `role` ENUM('STUDENT', 'INSTRUCTOR') NOT NULL DEFAULT 'STUDENT',
    `createdAt` TIMESTAMP(0) NULL DEFAULT CURRENT_TIMESTAMP(0),

    UNIQUE INDEX `email`(`email`),
    PRIMARY KEY (`userId`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `Assessments` ADD CONSTRAINT `Assessments_classId_fkey` FOREIGN KEY (`classId`) REFERENCES `Classes`(`classId`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Classes` ADD CONSTRAINT `Classes_ibfk_1` FOREIGN KEY (`instructorId`) REFERENCES `Users`(`userId`) ON DELETE CASCADE ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE `Enrollments` ADD CONSTRAINT `Enrollments_ibfk_1` FOREIGN KEY (`classId`) REFERENCES `Classes`(`classId`) ON DELETE CASCADE ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE `Enrollments` ADD CONSTRAINT `Enrollments_ibfk_2` FOREIGN KEY (`studentId`) REFERENCES `Users`(`userId`) ON DELETE CASCADE ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE `ExamAttempts` ADD CONSTRAINT `ExamAttempts_ibfk_1` FOREIGN KEY (`assessmentId`) REFERENCES `Assessments`(`assessmentId`) ON DELETE CASCADE ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE `ExamAttempts` ADD CONSTRAINT `ExamAttempts_ibfk_2` FOREIGN KEY (`studentId`) REFERENCES `Users`(`userId`) ON DELETE CASCADE ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE `Questions` ADD CONSTRAINT `Questions_ibfk_1` FOREIGN KEY (`assessmentId`) REFERENCES `Assessments`(`assessmentId`) ON DELETE CASCADE ON UPDATE NO ACTION;
