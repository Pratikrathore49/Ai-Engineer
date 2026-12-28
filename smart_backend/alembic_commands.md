# Alembic Master Reference
# Commands + Interview Questions + Concepts
# Read this file before any interview. Everything you need is here.
# Always run alembic commands from inside smart_backend/ with venv activated.

---

## PART 1 — COMMAND CHEAT SHEET

### CHECK STATE

```bash
# Where is my database right now?
alembic current

# See full migration chain (short)
alembic history

# See full migration chain (with dates and details)
alembic history --verbose

# Are there multiple latest points? (should always be 1)
alembic heads
```

### CREATE MIGRATIONS

```bash
# Generate migration by comparing models vs database (use this 99% of the time)
alembic revision --autogenerate -m "describe what changed"

# Create an empty migration manually (for renames, data migrations, custom SQL)
alembic revision -m "describe what you will do manually"
```

### APPLY MIGRATIONS

```bash
# Apply all pending migrations (go to latest)
alembic upgrade head

# Apply exactly 1 migration forward
alembic upgrade +1

# Apply up to a specific revision
alembic upgrade <revision_id>
```

### UNDO MIGRATIONS

```bash
# Undo the last 1 migration
alembic downgrade -1

# Undo the last 2 migrations
alembic downgrade -2

# Undo ALL migrations (back to empty state)
alembic downgrade base

# Undo to a specific revision
alembic downgrade <revision_id>
```

### SPECIAL COMMANDS

```bash
# Tell Alembic "mark this as applied" WITHOUT running any SQL
# Use when: introducing Alembic to an existing project with real tables
alembic stamp head

# Mark a specific revision as current without running SQL
alembic stamp <revision_id>

# Merge two migration branches into one (fixes multiple heads)
alembic merge heads -m "merge migrations"
```

### WHEN TO USE EACH COMMAND

| Situation                                        | Command                             |
|--------------------------------------------------|-------------------------------------|
| Added or changed a model, need a migration       | alembic revision --autogenerate -m  |
| Apply all pending migrations                     | alembic upgrade head                |
| Something broke, undo last migration             | alembic downgrade -1                |
| Want to see what is applied right now            | alembic current                     |
| Want to see all migrations ever made             | alembic history --verbose           |
| Introducing Alembic to existing project          | alembic stamp head                  |
| Two developers made migrations, need to combine  | alembic merge heads                 |
| Column rename or any change autogenerate misses  | alembic revision -m (manual)        |

---

## PART 2 — CORE CONCEPTS

### What is a database migration?
A migration is a file that describes exactly one change to your database schema.
It has two functions:
  - upgrade()   → apply the change (add column, create table, etc.)
  - downgrade() → reverse the change (drop column, drop table, etc.)

Each file has a unique revision ID and they form a chain.
Think of it like git commits but for your database schema.

### Why not just use create_all()?
create_all() only creates tables that do not exist yet.
If a table already exists, it does nothing — it never alters it.
So if you add a new column to your model and restart the app,
create_all() silently skips the existing table and your new column
never appears in the database. Your app crashes when it tries to use it.

Alembic detects the difference and generates the exact SQL needed.

### How does Alembic track state?
Alembic creates a table called alembic_version in your database.
It stores exactly one value — the revision ID of the last applied migration.
When you run upgrade head, Alembic reads that value, finds all migrations
ahead of it in the chain, and runs them in order.

### What is the migration chain?
Migrations form a linked list. Each file has:
  revision      = its own unique ID
  down_revision = the ID of the migration before it

Example:
  <base> → 0c37d1dff07a → 21587c587f0d → 5c074dc4fdff (head)

head = the latest migration. If your current = head, you are fully up to date.

### Migration file anatomy

```python
revision = '21587c587f0d'        # this migration's unique ID
down_revision = '0c37d1dff07a'   # previous migration's ID (forms the chain)

def upgrade():
    # SQL that runs when you apply this migration
    op.add_column('documents', sa.Column('description', sa.Text()))

def downgrade():
    # SQL that runs when you undo this migration
    op.drop_column('documents', 'description')
```

---

## PART 3 — INTERVIEW QUESTIONS AND ANSWERS

---

### Q1. You added a new column to your model and restarted the app. The app crashes with "column does not exist". Why?

ANSWER:
create_all() only creates tables that do not exist yet. If a table already
exists in the database, create_all() skips it completely — it never alters
existing tables. So the new column was added to the SQLAlchemy model but
never created in the actual PostgreSQL table. The fix is to use Alembic,
which detects the difference between the model and the real database and
generates the correct ALTER TABLE statement.

---

### Q2. A new developer joins the team. The database has migrations 001, 002, 003 applied. The developer runs "alembic upgrade head" on a fresh local machine. What happens?

ANSWER:
Alembic checks the alembic_version table on the developer's local database.
It is empty, so Alembic knows no migrations have been applied yet.
It finds all three migrations in the chain and runs them in order:
001 first, then 002, then 003.
The developer ends up with the exact same schema as production.
This is one of the biggest advantages of Alembic — every developer
always gets the same database schema automatically.

---

### Q3. You are introducing Alembic to a FastAPI project that has been using create_all() for six months. The database already has tables with real production data. What is the first thing you do?

ANSWER:
You generate a migration with --autogenerate from the existing models,
but you do NOT run alembic upgrade head.
Instead you run alembic stamp head.
This tells Alembic "consider all existing tables as already migrated"
without touching the actual database at all.
Running upgrade head on an existing database would try to create tables
that already exist and fail.
stamp head is the safe way to introduce Alembic to an existing project.

---

### Q4. Why can't Alembic autogenerate detect column renames? What happens if you let it try?

ANSWER:
Alembic compares models against the database by looking at column names.
When you rename a column, Alembic sees:
  - the old name is missing from the model  → generates DROP COLUMN
  - the new name appears in the model       → generates ADD COLUMN
It has no way to know these are the same column.
The result is a DROP + ADD instead of a RENAME.
DROP destroys all existing data in that column permanently.
The fix: never use --autogenerate for renames.
Always use: alembic revision -m "rename ..." (no --autogenerate flag)
Then manually write: op.alter_column('table', 'old_name', new_column_name='new_name')

---

### Q5. A junior developer wants to drop a column from a production table with 50 million rows during business hours. What do you tell them?

ANSWER:
Two problems with that approach:

Problem 1 — Code safety:
If any part of the running application still reads or writes that column,
the app will crash the moment the column is dropped.
The safe approach is called expand and contract:
  Step 1: Remove all code that uses the column. Deploy. Wait until stable.
  Step 2: Only then drop the column from the database.
This way there is never a moment where code references a missing column.

Problem 2 — Performance:
ALTER TABLE DROP COLUMN on a large table can lock the table.
During that lock, no reads or writes can happen.
On 50 million rows this could take seconds or minutes.
During business hours this is unacceptable.
Run it during off-peak hours, or use tools that support non-blocking DDL.

---

### Q6. What is the difference between alembic upgrade head and alembic stamp head?

ANSWER:
upgrade head  → actually runs the SQL in upgrade() functions and updates
                alembic_version. Use this to apply real schema changes.

stamp head    → only updates alembic_version to the latest revision ID.
                It does NOT run any SQL. The database schema is not touched.
                Use this when the schema already matches your models and you
                just need to tell Alembic where it currently stands.

Practical example: when you first introduce Alembic to an existing project,
you stamp head instead of upgrading because the tables already exist.

---

### Q7. What happens to previous migrations when you add a new one?

ANSWER:
Nothing. Previous migrations that have already been applied are never re-run.
Alembic reads alembic_version to know the current position, then runs only
the migrations that come after that position in the chain.

Important edge case: if you downgrade to an earlier revision and then add
a new migration, the new migration is added at head. When you run upgrade head,
Alembic will apply every unapplied migration between your current position
and head — including any migrations you skipped over by downgrading.
So if you downgraded past a migration and forgot to delete it, it will
still apply when you upgrade again.

---

### Q8. Why must new columns be nullable=True when adding them to an existing table?

ANSWER:
When you add a NOT NULL column to a table that already has rows,
PostgreSQL needs to put a value in that column for every existing row.
If you do not provide a server-side default, PostgreSQL has no value to use
and the migration fails with: "column contains null values".
The safe approach:
  Step 1: Add the column as nullable=True (migration succeeds, existing rows get NULL)
  Step 2: Backfill the data (write a data migration to fill in the values)
  Step 3: Add a second migration to set nullable=False
This three-step pattern is the production-safe way to add a required column.

---

### Q9. What is the difference between a schema migration and a data migration?

ANSWER:
Schema migration  → changes the structure of the database.
                    Examples: add column, drop table, rename column, add index.
                    Generated by Alembic autogenerate.

Data migration    → moves or transforms the actual data inside the tables.
                    Examples: backfill a new column, split one column into two,
                    encrypt existing values, normalize data into a new table.
                    Cannot be autogenerated — you write raw SQL or ORM queries
                    inside upgrade() manually.

Both use the same Alembic migration file format. The difference is what
goes inside upgrade() — DDL statements vs DML statements.

---

### Q11. Why should you avoid making many model changes in one single migration?

ANSWER:
Alembic can technically detect and bundle multiple changes into one migration file.
But if that migration fails halfway through, the database is in a broken
half-migrated state. You cannot easily tell what ran and what did not.
The professional rule is: one migration = one logical change.
Small focused migrations are easy to read, easy to rollback individually
with downgrade -1, and easy to understand six months later.
The only exception is tightly coupled changes — for example, adding a
foreign key column and its index together, because one is useless without the other.

---

### Q12. Why not add an index on every column to make all reads faster?

ANSWER:
Indexes make reads faster but writes slower. Every INSERT, UPDATE, and DELETE
must update not just the table but every index on it too.
The more indexes you have, the slower your write operations become.
Indexes also consume disk space and memory.
Additionally, indexes on low-cardinality columns — columns with very few
unique values like a boolean or a status with 3 possible values — give
little benefit because PostgreSQL still reads a large percentage of rows.
The right approach: add indexes only on columns used in WHERE clauses,
JOIN conditions, or ORDER BY, and only after measuring that those queries
are actually slow.

---

### Q13. What is the difference between unique=True on a column vs UniqueConstraint in __table_args__?

ANSWER:
unique=True on a column is a shortcut for a single-column unique constraint.
SQLAlchemy generates it automatically with an auto-generated name like
"documents_filename_key". Fine for quick prototyping.

UniqueConstraint in __table_args__ gives you explicit control:
  - You name it yourself following a convention (uq_tablename_columnname)
  - You can span multiple columns in one constraint
    e.g. UniqueConstraint('first_name', 'last_name') means the COMBINATION
    must be unique, not each column individually
  - Named constraints make downgrade migrations reliable — you always know
    the exact name to pass to op.drop_constraint()

In production always use UniqueConstraint with an explicit name.
Auto-generated names make migrations fragile.

---

### Q14. Alembic refused to generate a new migration with "Target database is not up to date". What does this mean and how do you fix it?

ANSWER:
This means your database is not on the latest migration (head).
You generated a migration but forgot to run alembic upgrade head to apply it.
Alembic refuses to generate new migrations on top of an unapplied state
because the autogenerate comparison would compare your models against an
old schema and produce incorrect SQL.

Fix: run alembic upgrade head to apply pending migrations, then run
alembic revision --autogenerate again.

The correct workflow every time:
  1. Edit model
  2. alembic revision --autogenerate -m "..."
  3. Read the generated file carefully
  4. alembic upgrade head
  5. alembic current  (confirm it shows head)
  6. Only then make the next change

---

### Q15. What is the difference between defining a foreign key in SQLAlchemy vs at the database level?

ANSWER:
Defining a foreign key in SQLAlchemy (via ForeignKey in the model) tells
SQLAlchemy about the relationship for ORM purposes — it enables joins,
lazy loading, and cascading in Python code.

Defining it at the database level (via the actual migration applying
ALTER TABLE ADD CONSTRAINT FOREIGN KEY) enforces referential integrity
in PostgreSQL itself — the database prevents orphaned rows and handles
ondelete CASCADE at the database level.

You can have one without the other:
  - SQLAlchemy ForeignKey only → relationships work in Python but database
    has no protection. You can insert invalid foreign keys via raw SQL.
  - Database FK only → database enforces integrity but SQLAlchemy doesn't
    know about the relationship and cannot do automatic joins or cascades.

Best practice: always use both together. Define ForeignKey in your model
and let Alembic generate the database constraint automatically.

---

### Q16. You tried to add a unique constraint but the migration failed with "duplicate key value violates unique constraint". What happened and how do you fix it?

ANSWER:
The table already has duplicate values in the column you're trying to make
unique. PostgreSQL refuses to create a unique constraint on data that
violates that constraint.

This is a common production scenario. The fix is a two-step process:

Step 1: Write a DATA migration to clean duplicates.
  Example: DELETE FROM documents WHERE id NOT IN (
    SELECT DISTINCT ON (filename) id FROM documents
    ORDER BY filename, created_at DESC
  );

Step 2: Then apply the SCHEMA migration that adds the unique constraint.

The lesson: always check your data before adding constraints.
Constraints validate data quality — if the constraint fails, your data
has quality issues that need fixing first.

---

### Q17. Why can't you just change nullable=True to nullable=False in the model and generate a migration?

ANSWER:
If the column already has NULL values in some rows, PostgreSQL will reject
the migration with: "ERROR: column contains null values".
You cannot create a NOT NULL constraint on data that violates that constraint.

The safe production pattern is three steps:
  1. Add the column as nullable=True (allows NULL initially)
  2. Write a data migration to backfill NULL values
     UPDATE table SET column = 'default_value' WHERE column IS NULL
  3. Write a schema migration to change nullable=False
     ALTER COLUMN column SET NOT NULL

This ensures every row has a value before the constraint is enforced.
In high-scale systems you might deploy step 2, monitor for days, then
deploy step 3 to minimize risk.

---

### Q18. What is the difference between a data migration and a schema migration?

ANSWER:
Schema migration → changes the structure (DDL)
  Examples: CREATE TABLE, ALTER COLUMN, ADD INDEX, DROP CONSTRAINT
  Generated by Alembic autogenerate
  Reversible via downgrade

Data migration → transforms the actual data (DML)
  Examples: UPDATE rows, INSERT seed data, DELETE orphaned records
  Written manually — cannot be autogenerated
  Often not fully reversible (you lose information about original state)

Both use the same Alembic migration file format. The difference is what
goes inside upgrade() — DDL statements vs DML statements.

Production pattern: data migration first, schema migration second.
Example: backfill NULL values, then add NOT NULL constraint.

---

### Q19. You need to populate a new column by computing values from other columns on a table with 10 million rows. Would you use Python or raw SQL? Why?

ANSWER:
Always use raw SQL in the migration, never Python loops.

Python approach (WRONG):
  for row in session.query(Table).all():
      row.new_col = compute_value(row.old_col)
  session.commit()

Problems:
  - Loads all 10 million rows into memory → crashes or swaps
  - Thousands of individual UPDATE statements → extremely slow
  - Holds transaction open for hours → locks the entire table
  - Times out before completion

SQL approach (CORRECT):
  op.execute("""
      UPDATE table
      SET new_col = LOWER(SPLIT_PART(old_col, '.', -1))
      WHERE new_col IS NULL
  """)

Benefits:
  - PostgreSQL processes rows in batches internally
  - Single statement, optimized execution plan
  - Completes in seconds to minutes even on huge tables
  - Minimal memory usage

Golden rule: for bulk updates, always write SQL. Only use Python for
complex business logic that SQL cannot express easily.

---

### Q10. What is a multiple heads situation and how do you fix it?

ANSWER:
Multiple heads happens when two developers each create a migration from the
same base revision. Now the chain has two tips instead of one:

  base → A → B → C  (developer 1's migration)
             ↘
               D    (developer 2's migration)

Alembic refuses to run upgrade head because it does not know which tip to follow.

Fix: run alembic merge heads -m "merge developer migrations"
This creates a new migration file that has both C and D as its down_revision.
The chain becomes linear again:

  base → A → B → C → merge_migration (head)
                 D ↗

---

## PART 4 — GOLDEN RULES

1. Always run alembic commands from smart_backend/ folder with venv activated
2. Never delete a migration file that has already been applied to production
3. Always READ the generated migration file before running upgrade head
4. New columns on existing tables must be nullable=True
5. Never use --autogenerate for column renames — always write manually
6. One migration = one logical change (never bundle 5 changes into 1 migration)
7. Always commit migration files to git — they are part of your codebase
8. Use stamp head (not upgrade head) when introducing Alembic to existing projects
9. Never drop columns in one step on production — use expand and contract pattern
10. After a rename migration, update ALL code references before deploying

---

## PART 5 — YOUR PROJECT'S MIGRATION CHAIN
## Update this every time you add a new migration

```
<base> -> 0c37d1dff07a  "initial schema"                                       (checkpoint)
       -> 21587c587f0d  "add description column to documents"
       -> 5c074dc4fdff  "remove description column from documents"
       -> fc420c71530f  "increase status column length in documents"
       -> 72d54c9050ad  "add indexes on status and document_id"
       -> c420a0a93eac  "add unique constraint on document filename"
       -> 954d8e059cc0  "add document_tags table with foreign key"
       -> 7160e6f2a129  "backfill null content in documents"
       -> 4da05df29b16  "make content column not null in documents"
       -> 6aca1c503ee1  "add file_extension column to documents"               (branchpoint)
              ├─→ 83fa2529015e  "populate file_extension from filename"
              └─→ 0a3893795a85  "add notes column to documents"
                        ↓
       -> aa32b1851ab1  "merge file_extension and notes branches"              (head, mergepoint)
```
