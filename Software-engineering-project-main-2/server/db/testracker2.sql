
CREATE TABLE Users (
    userId        INT AUTO_INCREMENT PRIMARY KEY,
    email         VARCHAR(255) UNIQUE NOT NULL,
    passwordHash  VARCHAR(255),
    role          ENUM('STUDENT', 'INSTRUCTOR') NOT NULL DEFAULT 'STUDENT',
    createdAt     TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE Classes (
    classId       INT AUTO_INCREMENT PRIMARY KEY,
    instructorId  INT NOT NULL,
    classCode     VARCHAR(50) UNIQUE NOT NULL,
    name          VARCHAR(255) NOT NULL,
    createdAt     TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (instructorId) REFERENCES Users(userId)
        ON DELETE CASCADE
);

CREATE TABLE Enrollments (
    enrollmentId  INT AUTO_INCREMENT PRIMARY KEY,
    classId       INT NOT NULL,
    studentId     INT NOT NULL,
    enrolledAt    TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (classId) REFERENCES Classes(classId)
        ON DELETE CASCADE,
    FOREIGN KEY (studentId) REFERENCES Users(userId)
        ON DELETE CASCADE,
    UNIQUE (classId, studentId)
);

CREATE TABLE Assessments (
    assessmentId  INT AUTO_INCREMENT PRIMARY KEY,
    classId       INT NOT NULL,
    title         VARCHAR(255) NOT NULL,
    description   TEXT,
    config        JSON,                     
    timeLimitMins INT,
    hideAfter     BOOLEAN DEFAULT TRUE,
    createdAt     TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (classId) REFERENCES Classes(classId)
        ON DELETE CASCADE
);

CREATE TABLE Questions (
    questionId    INT AUTO_INCREMENT PRIMARY KEY,
    assessmentId  INT NOT NULL,
    text          TEXT NOT NULL,
    type          ENUM('MCQ', 'FREE_RESPONSE') NOT NULL,
    options       JSON,                     
    answer        JSON,                     
    difficulty    INT DEFAULT 1,
    createdAt     TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (assessmentId) REFERENCES Assessments(assessmentId)
        ON DELETE CASCADE
);

CREATE TABLE ExamAttempts (
    attemptId     INT AUTO_INCREMENT PRIMARY KEY,
    assessmentId  INT NOT NULL,
    studentId     INT NOT NULL,
    responses     JSON,                     
    score         DECIMAL(5,2),
    startedAt     TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    submittedAt   TIMESTAMP NULL,
    timeLimitMins INT,
    FOREIGN KEY (assessmentId) REFERENCES Assessments(assessmentId)
        ON DELETE CASCADE,
    FOREIGN KEY (studentId) REFERENCES Users(userId)
        ON DELETE CASCADE
);
