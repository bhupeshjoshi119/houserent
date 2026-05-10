import express from 'express'
import type { Router } from 'express'
import AuthenticationController from './controller'

import { authenticationMiddleware, restrictToAuthenticatedUser,blacklistMiddleware } from '../middleware/auth-middleware'

const authenticationController=new AuthenticationController();

export const authRouter: Router = express.Router()


authRouter.post('/signup', authenticationController.handleSignup.bind(authenticationController))


authRouter.post('/signin',authenticationController.handleSignin.bind(authenticationController))


authRouter.get('/me', authenticationMiddleware(), restrictToAuthenticatedUser(), authenticationController.handleMe.bind(authenticationController))

authRouter.get('/logout', authenticationMiddleware(), blacklistMiddleware(), authenticationController.handleLogout.bind(authenticationController))

authRouter.post('/forgot-password', authenticationController.handleForgotPassword.bind(authenticationController))

authRouter.post('/reset-password', authenticationController.handleResetPassword.bind(authenticationController))
