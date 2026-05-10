import { pgTable, uuid, varchar, text, boolean, timestamp } from 'drizzle-orm/pg-core'


export const usersTable = pgTable('users', {
    id: uuid('id').primaryKey().defaultRandom(),

    firstName: varchar('first_name', { length: 45 }).notNull(),
    lastName: varchar('last_name', { length: 45 }),

    email: varchar('email', { length: 322 }).notNull().unique(),
    emailVerified: boolean('email_verified').default(false).notNull(),

    password: varchar('password', { length: 66 }),
    salt: text('salt'),

    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').$onUpdate(() => new Date()),
})

export const tokenBlacklistTable = pgTable('token_blacklist', {
    id: uuid('id').primaryKey().defaultRandom(),
    token: text('token').notNull().unique(),
    createdAt: timestamp('created_at').defaultNow().notNull(),
})

// for google / git hub currently
export const oauthTable = pgTable('oauth', {

    id: uuid('id').primaryKey().defaultRandom(),

    userId: uuid('user_id').references(() => usersTable.id),

    provider: varchar('provider', { length: 20 }).notNull(),
    providerId: varchar('provider_id', { length: 100 }).notNull(),

    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').$onUpdate(() => new Date()),

})
export type User = typeof usersTable.$inferSelect
export type NewUser = typeof usersTable.$inferInsert


export const passwordResetTable = pgTable('password_reset', {
    id: uuid('id').primaryKey().defaultRandom(),
    userId: uuid('user_id').references(() => usersTable.id).notNull(),
    otp: varchar('otp', { length: 5 }).notNull(),
    expiresAt: timestamp('expires_at').notNull(),
    createdAt: timestamp('created_at').defaultNow().notNull(),
})