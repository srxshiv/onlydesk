import { MigrationInterface, QueryRunner } from 'typeorm'

/** Settings-modal profile fields: public username + bio. */
export class UserProfile1700000006000 implements MigrationInterface {
  name = 'UserProfile1700000006000'

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "users" ADD COLUMN "username" varchar(48) UNIQUE`)
    await queryRunner.query(`ALTER TABLE "users" ADD COLUMN "bio" text`)
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "users" DROP COLUMN "bio"`)
    await queryRunner.query(`ALTER TABLE "users" DROP COLUMN "username"`)
  }
}
