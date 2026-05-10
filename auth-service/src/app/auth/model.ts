import { z } from 'zod'


export const signupPayloadModel = z.object({
    firstName: z.string().min(2),
    lastName: z.string().nullable().optional(),
    email: z.email(),
    password: z.string().min(6)
})

export const signinPayloadModel = z.object({
    email: z.email(),
    password: z.string().min(6)
})

export const forgotPasswordModel = z.object({
    email: z.email()
})
export const resetPasswordModel = z.object({
    password: z.string().min(6),
    token: z.string().min(1)
})
