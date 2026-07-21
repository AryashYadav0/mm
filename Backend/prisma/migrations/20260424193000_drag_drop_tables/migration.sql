-- CreateTable
CREATE TABLE "DragDropQuestion" (
    "id" TEXT NOT NULL,
    "questionId" TEXT NOT NULL,
    "answerKey" TEXT,
    "answerLabel" TEXT,
    "staffImage" TEXT,
    "answerImage" TEXT,
    "correctX" DOUBLE PRECISION NOT NULL,
    "correctY" DOUBLE PRECISION NOT NULL,
    "tolerance" DOUBLE PRECISION NOT NULL DEFAULT 0.08,
    "marks" DOUBLE PRECISION NOT NULL DEFAULT 1,
    "allowOverwrite" BOOLEAN NOT NULL DEFAULT true,
    "metadata" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "DragDropQuestion_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "DragDropAttempt" (
    "id" TEXT NOT NULL,
    "attemptId" TEXT NOT NULL,
    "configId" TEXT,
    "questionId" TEXT NOT NULL,
    "answerKey" TEXT,
    "droppedX" DOUBLE PRECISION NOT NULL,
    "droppedY" DOUBLE PRECISION NOT NULL,
    "correctX" DOUBLE PRECISION,
    "correctY" DOUBLE PRECISION,
    "tolerance" DOUBLE PRECISION,
    "distance" DOUBLE PRECISION,
    "isCorrect" BOOLEAN NOT NULL,
    "marksAwarded" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "metadata" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "DragDropAttempt_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "DragDropQuestion_questionId_key" ON "DragDropQuestion"("questionId");

-- CreateIndex
CREATE UNIQUE INDEX "DragDropAttempt_attemptId_questionId_key" ON "DragDropAttempt"("attemptId", "questionId");

-- CreateIndex
CREATE INDEX "DragDropAttempt_attemptId_idx" ON "DragDropAttempt"("attemptId");

-- CreateIndex
CREATE INDEX "DragDropAttempt_questionId_idx" ON "DragDropAttempt"("questionId");

-- AddForeignKey
ALTER TABLE "DragDropAttempt" ADD CONSTRAINT "DragDropAttempt_attemptId_fkey" FOREIGN KEY ("attemptId") REFERENCES "ExamAttempt"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DragDropAttempt" ADD CONSTRAINT "DragDropAttempt_configId_fkey" FOREIGN KEY ("configId") REFERENCES "DragDropQuestion"("id") ON DELETE SET NULL ON UPDATE CASCADE;
