import type { Request, Response, NextFunction } from 'express'
import { verifyUserToken } from '../auth/utils/token'
import { tokenBlacklistTable } from '../../db/schema'
import { eq } from 'drizzle-orm'

import { db } from '../../db/index'
export function authenticationMiddleware() {
    return function (req: Request, res: Response, next: NextFunction) {
        const header = req.headers['authorization']
        if (!header) next()

        if (!header?.startsWith('Bearer')) {
            return res.status(400).json({ error: 'authorization header must start with Bearer' })
        }

        const token = header.split(' ')[1]

        if (!token) return res.status(400).json({ error: 'authorization header must start with Bearer and followed by token' })

        const user = verifyUserToken(token)

        // @ts-ignore
        req.user = user

        next()
    }
}

export function restrictToAuthenticatedUser() {
    return function (req: Request, res: Response, next: NextFunction) {
        // @ts-ignore
        if (!req.user) return res.status(401).json({ error: 'Authentication Required' })
        return next()
    }
}

// blacklist mein hai?
export function blacklistMiddleware() {
    return async function(req: Request, res: Response, next: NextFunction){
        const header = req.headers['authorization']
        if (!header) next()
        
        if (!header?.startsWith('Bearer')) {
            return res.status(400).json({ error: 'authorization header must start with Bearer' })
        }
        const token = header.split(' ')[1]
        if (!token) return res.status(400).json({ error: 'authorization header must start with Bearer and followed by token' })

         // blacklist check — token yahan available hai
            const blacklisted = await db.select()
            .from(tokenBlacklistTable)
            .where(eq(tokenBlacklistTable.token, token))
            if (blacklisted.length > 0) {
                return res.status(401).json({ error: 'Token has been invalidated, please login again' })
            }
    
        next()
    }
   
}
// export const blacklisted = await db.select()
//     .from(tokenBlacklistTable)
//     .where(eq(tokenBlacklistTable.token, token))

// if (blacklisted.length > 0) {
//     return res.status(401).json({ error: 'Token has been invalidated, please login again' })
// }
