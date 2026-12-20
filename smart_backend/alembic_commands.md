# Alembic Command Cheat Sheet
# Always run these from inside smart_backend/ with venv activated

---

## CHECK STATE

# Where is my database right now?
alembic current

# See full migration chain (short)
alembic history

# See full migration chain (with dates and details)
alembic history --verbose

# Are there multiple latest points? (should always be 1)
alembic heads

---

## CREATE MIGRATIONS

# Generate migration by comparing models vs database (use this 99% of the time)
alembic revision --autogenerate -m "describe what changed"

# Create an empty migration manually (for data migrations or custom SQL)
alembic revision -m "describe what you will do manually"

---

## APPLY MIGRATIONS

# Apply all pending migrations (go to latest)
alembic upgrade head

# Apply exactly 1 migration forward
alembic upgrade +1

# Apply up to a specific revision
alembic upgrade <revision_id>

---

## UNDO MIGRATIONS

# Undo the last 1 migration
alembic downgrade -1

# Undo the last 2 migrations
alembic downgrade -2

# Undo ALL migrations (back to empty state)
alembic downgrade base

# Undo to a specific revision
alembic downgrade <revision_id>

---

## SPECIAL COMMANDS

# Tell Alembic "mark this as applied" WITHOUT running any SQL
# Use when: introducing Alembic to an existing project with real tables
alembic stamp head

# Mark a specific revision as current without running SQL
alembic stamp <revision_id>

# Merge two migration branches into one (fixes multiple heads)
alembic merge heads -m "merge migrations"

---

## WHEN TO USE EACH

| Situation                                      | Command                              |
|------------------------------------------------|--------------------------------------|
| Added/changed a model, need a migration        | alembic revision --autogenerate -m   |
| Apply all pending migrations                   | alembic upgrade head                 |
| Something broke, undo last migration           | alembic downgrade -1                 |
| Want to see what is applied                    | alembic current                      |
| Want to see all migrations ever made           | alembic history --verbose            |
| Introducing Alembic to existing project        | alembic stamp head                   |
| Two devs made migrations, need to combine      | alembic merge heads                  |

---

## GOLDEN RULES

1. Always run alembic commands from smart_backend/ folder
2. Always have venv activated before running alembic
3. Never delete a migration file that has already been applied to production
4. Always read the generated migration file BEFORE running upgrade head
5. New columns must be nullable=True — otherwise migration fails on existing rows
6. One migration = one logical change (don't bundle 5 changes into 1 migration)
7. Always commit migration files to git — they are part of your codebase

---

## MIGRATION FILE ANATOMY

# Every file in alembic/versions/ looks like this:

revision = '21587c587f0d'        # this migration's unique ID
down_revision = '0c37d1dff07a'   # previous migration's ID (forms the chain)

def upgrade():
    # SQL that runs when you apply this migration (alembic upgrade)
    op.add_column('documents', sa.Column('description', sa.Text()))

def downgrade():
    # SQL that runs when you undo this migration (alembic downgrade)
    op.drop_column('documents', 'description')

---

## YOUR PROJECT'S MIGRATION CHAIN (update this as you add more)

<base> -> 0c37d1dff07a  "initial schema"                              (checkpoint)
       -> 21587c587f0d  "add description column to documents"
       -> 5c074dc4fdff  "remove description column from documents"    (head)
