import sqlite3
import os
import json

db_path = 'test_v25_migration.db'
if os.path.exists(db_path):
    os.remove(db_path)

conn = sqlite3.connect(db_path)
conn.execute('PRAGMA foreign_keys = ON;')
c = conn.cursor()

# 1. Build v25 schema
c.execute('''
CREATE TABLE test_history (
    id INTEGER PRIMARY KEY AUTOINCREMENT NOT NULL,
    title TEXT NOT NULL,
    category TEXT NOT NULL,
    questionCount INTEGER NOT NULL,
    timeLimitSeconds INTEGER DEFAULT NULL,
    bestScore INTEGER DEFAULT NULL,
    bestScorePercent REAL DEFAULT NULL,
    wrongAnswers INTEGER DEFAULT NULL,
    lastTakenAt INTEGER DEFAULT NULL,
    createdAt INTEGER NOT NULL
);
''')

c.execute('''
CREATE TABLE questions (
    id INTEGER PRIMARY KEY AUTOINCREMENT NOT NULL,
    testId INTEGER NOT NULL,
    questionIndex INTEGER NOT NULL,
    questionText TEXT NOT NULL,
    optionsJson TEXT NOT NULL,
    correctAnswerIndex INTEGER NOT NULL,
    topic TEXT DEFAULT NULL,
    citationJson TEXT DEFAULT NULL,
    pageNumber INTEGER DEFAULT NULL,
    verificationStatus TEXT NOT NULL DEFAULT 'UNVERIFIED',
    trustScore REAL NOT NULL DEFAULT 0.0,
    verifiedAt INTEGER DEFAULT NULL,
    FOREIGN KEY (testId) REFERENCES test_history(id) ON DELETE CASCADE
);
''')

c.execute('CREATE INDEX index_questions_testId ON questions(testId);')
c.execute('CREATE INDEX index_questions_pageNumber ON questions(pageNumber);')
c.execute('CREATE INDEX index_questions_verificationStatus ON questions(verificationStatus);')
c.execute('CREATE INDEX index_questions_trustScore ON questions(trustScore);')

c.execute('''
CREATE TABLE offline_assignments (
    id INTEGER PRIMARY KEY AUTOINCREMENT NOT NULL,
    assignmentId TEXT NOT NULL,
    score INTEGER NOT NULL,
    total INTEGER NOT NULL,
    isSynced INTEGER NOT NULL,
    createdAt INTEGER NOT NULL
);
''')

# Populate realistic v25 records
c.execute("""INSERT INTO test_history VALUES (1, 'GATE 2024 DA Mock', 'Data Science', 65, 10800, 58, 89.2, 5, 1714500000000, 1714000000000)""")
c.execute("""INSERT INTO test_history VALUES (2, 'SSC CHSL 2023 Tier 1', 'Government Exam', 100, 3600, 82, 82.0, 12, 1714600000000, 1714100000000)""")

c.execute("""INSERT INTO questions VALUES (101, 1, 1, 'What is the determinant of a 2x2 identity matrix?', '["0","1","2","-1"]', 1, 'Linear Algebra', NULL, 1, 'VERIFIED', 0.95, 1714500000000)""")
c.execute("""INSERT INTO questions VALUES (102, 1, 2, 'Which distribution models the number of arrivals in fixed time?', '["Normal","Poisson","Binomial","Uniform"]', 1, 'Probability', NULL, 1, 'UNVERIFIED', 0.75, NULL)""")
c.execute("""INSERT INTO questions VALUES (103, 2, 1, 'Select the correct synonym of AUDACIOUS', '["Timid","Bold","Weak","Cowardly"]', 1, 'English', NULL, 2, 'VERIFIED', 0.90, 1714600000000)""")

c.execute("""INSERT INTO offline_assignments VALUES (1, 'assign_gate_001', 58, 65, 1, 1714500000000)""")

conn.commit()

# Record pre-migration metrics
pre_test_count = c.execute('SELECT COUNT(*) FROM test_history').fetchone()[0]
pre_q_count = c.execute('SELECT COUNT(*) FROM questions').fetchone()[0]
pre_assign_count = c.execute('SELECT COUNT(*) FROM offline_assignments').fetchone()[0]
pre_q101 = c.execute('SELECT * FROM questions WHERE id = 101').fetchone()

print(f'PRE-MIGRATION: tests={pre_test_count}, questions={pre_q_count}, offline={pre_assign_count}')
print(f'PRE-MIGRATION Q101: {pre_q101}')

# 2. EXECUTE MIGRATION_25_26 DDL
migration_sql = """
ALTER TABLE `questions` ADD COLUMN `examId` TEXT DEFAULT NULL;
ALTER TABLE `questions` ADD COLUMN `disciplineId` TEXT DEFAULT NULL;
ALTER TABLE `questions` ADD COLUMN `sectionId` TEXT DEFAULT NULL;
ALTER TABLE `questions` ADD COLUMN `subjectId` TEXT DEFAULT NULL;
ALTER TABLE `questions` ADD COLUMN `primaryTopicId` TEXT DEFAULT NULL;
ALTER TABLE `questions` ADD COLUMN `primaryTopicName` TEXT DEFAULT NULL;
ALTER TABLE `questions` ADD COLUMN `secondaryTopicIdsJson` TEXT DEFAULT '[]';
ALTER TABLE `questions` ADD COLUMN `subtopicId` TEXT DEFAULT NULL;
ALTER TABLE `questions` ADD COLUMN `canonicalConceptId` TEXT DEFAULT NULL;
ALTER TABLE `questions` ADD COLUMN `canonicalConceptIdsJson` TEXT DEFAULT '[]';
ALTER TABLE `questions` ADD COLUMN `classificationStatus` TEXT NOT NULL DEFAULT 'PROVISIONAL';
ALTER TABLE `questions` ADD COLUMN `classificationSource` TEXT NOT NULL DEFAULT 'RULE_BASED';
ALTER TABLE `questions` ADD COLUMN `confidence` REAL NOT NULL DEFAULT 0.0;
ALTER TABLE `questions` ADD COLUMN `reviewNotes` TEXT DEFAULT NULL;
CREATE INDEX IF NOT EXISTS `index_questions_primaryTopicId` ON `questions` (`primaryTopicId`);
CREATE INDEX IF NOT EXISTS `index_questions_canonicalConceptId` ON `questions` (`canonicalConceptId`);
CREATE INDEX IF NOT EXISTS `index_questions_classificationStatus` ON `questions` (`classificationStatus`);
"""

for stmt in migration_sql.strip().split(';'):
    stmt = stmt.strip()
    if stmt:
        c.execute(stmt)

conn.commit()

# 3. POST-MIGRATION VERIFICATION
post_test_count = c.execute('SELECT COUNT(*) FROM test_history').fetchone()[0]
post_q_count = c.execute('SELECT COUNT(*) FROM questions').fetchone()[0]
post_assign_count = c.execute('SELECT COUNT(*) FROM offline_assignments').fetchone()[0]

print(f'\nPOST-MIGRATION: tests={post_test_count}, questions={post_q_count}, offline={post_assign_count}')

assert pre_test_count == post_test_count, 'Test count mismatch!'
assert pre_q_count == post_q_count, 'Questions count mismatch!'
assert pre_assign_count == post_assign_count, 'Assignments count mismatch!'

# Check existing record data preservation
post_q101 = c.execute('SELECT * FROM questions WHERE id = 101').fetchone()
print(f'POST-MIGRATION Q101 (26 columns): {post_q101}')
assert post_q101[:12] == pre_q101, 'Original 12 columns mutated!'
assert post_q101[12] is None, 'examId default mismatch'
assert post_q101[22] == 'PROVISIONAL', 'classificationStatus default mismatch'
assert post_q101[23] == 'RULE_BASED', 'classificationSource default mismatch'
assert post_q101[24] == 0.0, 'confidence default mismatch'

# Check index presence
indexes = [row[1] for row in c.execute('PRAGMA index_list(questions)').fetchall()]
print(f'\nIndexes on questions: {indexes}')
assert 'index_questions_primaryTopicId' in indexes
assert 'index_questions_canonicalConceptId' in indexes
assert 'index_questions_classificationStatus' in indexes

# Test inserting new v3 record
c.execute("""
INSERT INTO questions (
    testId, questionIndex, questionText, optionsJson, correctAnswerIndex,
    examId, disciplineId, sectionId, subjectId, primaryTopicId, primaryTopicName,
    canonicalConceptId, classificationStatus, classificationSource, confidence
) VALUES (
    1, 3, 'Find the limit of (sin x)/x as x -> 0', '["0","1","infinity","undefined"]', 1,
    'gate', 'da', 'sec_math', 'mathematics', 'calculus', 'Calculus & Vector Calculus',
    'concept_limits_continuity', 'PROVISIONAL', 'RULE_BASED', 0.88
)
""")
conn.commit()

# Query by new index
row = c.execute('SELECT id, primaryTopicId, canonicalConceptId, confidence FROM questions WHERE primaryTopicId = "calculus"').fetchone()
print(f'\nQueried new v3 record by primaryTopicId: {row}')
assert row[1] == 'calculus'
assert row[2] == 'concept_limits_continuity'
assert row[3] == 0.88

# Test CASCADE delete integrity
c.execute('DELETE FROM test_history WHERE id = 2')
conn.commit()
remaining_q = [r[0] for r in c.execute('SELECT id FROM questions').fetchall()]
print(f'Remaining questions after deleting testId=2: {remaining_q}')
assert 103 not in remaining_q, 'CASCADE delete failed!'

print('\n=== ALL ROOM MIGRATION SQL INVARIANTS 100% VERIFIED ON SQLITE! ===')
conn.close()
if os.path.exists(db_path):
    os.remove(db_path)
