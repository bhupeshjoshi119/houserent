-- token column drop karke otp column add karo
ALTER TABLE "password_reset" DROP CONSTRAINT "password_reset_token_unique";
--> statement-breakpoint
ALTER TABLE "password_reset" DROP COLUMN "token";
--> statement-breakpoint
ALTER TABLE "password_reset" ADD COLUMN "otp" varchar(6) NOT NULL;
