import { MigrationInterface, QueryRunner } from 'typeorm'

/** The Personal CRM's home: people, touchpoints, and decay timers. */
export class Relationships1700000005000 implements MigrationInterface {
  name = 'Relationships1700000005000'

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE "ctx_relationship" (
        "id" uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
        "user_id" uuid NOT NULL REFERENCES "users"("id") ON DELETE CASCADE,
        "name" varchar(256) NOT NULL,
        "tags" text[] NOT NULL DEFAULT '{}',
        "last_contact" date NOT NULL,
        "decay_days" int NOT NULL DEFAULT 60,
        "interactions" jsonb NOT NULL DEFAULT '[]'::jsonb,
        "ping_draft" text,
        "created_at" timestamptz NOT NULL DEFAULT now()
      )
    `)
    await queryRunner.query(`CREATE INDEX "idx_relationship_user_contact" ON "ctx_relationship" ("user_id", "last_contact")`)
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE IF EXISTS "ctx_relationship"`)
  }
}
