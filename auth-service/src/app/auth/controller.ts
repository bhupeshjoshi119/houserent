import type{Request,Response} from 'express'
import {signupPayloadModel,signinPayloadModel} from "./model"
import { eq } from 'drizzle-orm'
import { db } from '../../db'
import { randomBytes, createHmac } from 'node:crypto'

import { usersTable,tokenBlacklistTable,passwordResetTable } from '../../db/schema'
import { createUserToken } from './utils/token'
import type { UserTokenPayload } from './utils/token'
// add required imports too
import { verifyUserToken } from '../auth/utils/token'
import { forgotPasswordModel, resetPasswordModel } from './model'


class AuthenticationController{
    public async handleSignup(req: Request, res: Response) {
        const validationResult = await signupPayloadModel.safeParseAsync(req.body)

                if (validationResult.error) return res.status(400).json({ message: 'body validation failed', error: validationResult.error.issues })

                    const { firstName, lastName, email, password } = validationResult.data

                            const userEmailResult = await db.select().from(usersTable).where(eq(usersTable.email, email))


                                    if (userEmailResult.length > 0) return res.status(400).json({ error: 'duplicate entry', message: `user with email ${email} already exists` })
const salt = randomBytes(32).toString('hex')
const hash = createHmac('sha256', salt).update(password).digest('hex')

        const [result] = await db.insert(usersTable).values({
            firstName,
            lastName,
            email,
            password: hash,
            salt
        }).returning({ id: usersTable.id })

                return res.status(201).json({ message: 'user has been created successfully', data: { id: result?.id } })

    }

    public async handleSignin(req: Request, res: Response) {
        const validationResult = await signinPayloadModel.safeParseAsync(req.body)

        if (validationResult.error) return res.status(400).json({ message: 'body validation failed', error: validationResult.error.issues })

        const { email, password } = validationResult.data

        const [userSelect] = await db.select().from(usersTable).where(eq(usersTable.email, email))

        if (!userSelect) return res.status(404).json({ message: `user with email ${email} does not exists` })

        const salt = userSelect.salt!
        const hash = createHmac('sha256', salt).update(password).digest('hex')

        if (userSelect.password !== hash) return res.status(400).json({ message: `email or password is incorrect` })

        const token = createUserToken({ id: userSelect.id })

        return res.json({ message: 'Signin Success', data: { token } })

    }

        public async handleMe(req: Request, res: Response) {
        // @ts-ignore
        const { id } = req.user! as UserTokenPayload

        const [userResult] = await db.select().from(usersTable).where(eq(usersTable.id, id))

        return res.json({
            firstName: userResult?.firstName,
            lastName: userResult?.lastName,
            email: userResult?.email
        })
    }

    public async handleLogout(req: Request, res: Response) {
    const header = req.headers['authorization']
    const token = header?.split(' ')[1]

    if (!token) return res.status(400).json({ message: 'No token provided' })

    // token ko blacklist table mein insert karo
    await db.insert(tokenBlacklistTable).values({ token })

    return res.json({ message: 'Logout successful' })
}

public async handleForgotPassword(req: Request, res: Response) {
    const { email } = req.body

    const [userResult] = await db.select().from(usersTable).where(eq(usersTable.email, email))

    // security reason — attacker ko pata na chale email exist karta hai ya nahi
    if (!userResult) return res.status(200).json({ message: 'If this email exists, an OTP has been sent' })

    // 6-digit OTP generate karo
    const otp = Math.floor(100000 + Math.random() * 900000).toString()

    // 10 min baad expire hoga
    const expiresAt = new Date(Date.now() + 10 * 60 * 1000)

    // purane OTPs delete karo (same user ke liye)
    await db.delete(passwordResetTable).where(eq(passwordResetTable.userId, userResult.id))

    // naya OTP save karo
    await db.insert(passwordResetTable).values({
        userId: userResult.id,
        otp,
        expiresAt
    })

    // baad mein email service lagana, abhi console pe print
    console.log(`\n=============================`)
    console.log(`OTP for ${email}: ${otp}`)
    console.log(`Expires in 10 minutes`)
    console.log(`=============================\n`)

    return res.status(200).json({ message: 'If this email exists, an OTP has been sent' })
}

public async handleResetPassword(req: Request, res: Response) {
    const { otp, newPassword } = req.body

    // passwordResetTable mein OTP dhundo
    const [resetRecord] = await db.select().from(passwordResetTable).where(eq(passwordResetTable.otp, otp))

    // nahi mila?
    if (!resetRecord) return res.status(400).json({ message: 'Invalid or expired OTP' })

    // expire ho gaya?
    if (resetRecord.expiresAt < new Date()) {
        await db.delete(passwordResetTable).where(eq(passwordResetTable.otp, otp))
        return res.status(400).json({ message: 'Invalid or expired OTP' })
    }

    // userId undefined nahi hona chahiye (schema mein notNull hai), but TS ko satisfy karo
    const userId = resetRecord.userId
    if (!userId) return res.status(400).json({ message: 'Invalid or expired OTP' })

    // naya password hash karo — same logic as signup
    const salt = randomBytes(32).toString('hex')
    const hash = createHmac('sha256', salt).update(newPassword).digest('hex')

    // usersTable mein password update karo
    await db.update(usersTable).set({ password: hash, salt }).where(eq(usersTable.id, userId))

    // OTP delete karo — ab kaam nahi aayega
    await db.delete(passwordResetTable).where(eq(passwordResetTable.otp, otp))

    return res.status(200).json({ message: 'Password has been reset successfully' })
}




public async handleDeleteAccount(req: Request, res: Response) {
        // @ts-ignore
        const { id } = req.user! as UserTokenPayload

        if (!id) return res.status(400).json({ message: 'Invalid user' })

        await db.delete(usersTable).where(eq(usersTable.id, id))

        return res.json({ message: 'Account has been deleted successfully' })
    }
//     public async handleUpdateAccount(req: Request, res: Response) {
//         // @ts-ignore
//         const { id } = req.user! as UserTokenPayload

//         const { firstName, lastName } = req.body

//         await db.update(usersTable).set({ firstName, lastName }).where(eq(usersTable.id, id))

//         return res.json({ message: 'Account has been updated successfully' })
//     }

//     public async handleGetAllUsers(req: Request, res: Response) {
//         const result = await db.select().from(usersTable)

//         return res.json({ data: result })
//     }
//     public async handleGetUserById(req: Request, res: Response) {
//         const { id } = req.params

// const [result] = await db.select().from(usersTable).where(eq(usersTable.id, id))
//         if (!result) return res.status(404).json({ message: `user with id ${id} does not exists` })

//         return res.json({ data: result })
//     }
//     public async handleUpdateUserById(req: Request, res: Response) {
//         const { id } = req.params
//         const { firstName, lastName, email } = req.body

//         const [result] = await db.select().from(usersTable).where(eq(usersTable.id, id))

//         if (!result) return res.status(404).json({ message: `user with id ${id} does not exists` })

//         await db.update(usersTable).set({ firstName, lastName, email }).where(eq(usersTable.id, id))

//         return res.json({ message: 'User has been updated successfully' })
//     }
//     public async handleDeleteUserById(req: Request, res: Response) {
//         const { id } = req.params

//         const [result] = await db.select().from(usersTable).where(eq(usersTable.id, id))

//         if (!result) return res.status(404).json({ message: `user with id ${id} does not exists` })

//         await db.delete(usersTable).where(eq(usersTable.id, id))

//         return res.json({ message: 'User has been deleted successfully' })
//     }





}

export default AuthenticationController;