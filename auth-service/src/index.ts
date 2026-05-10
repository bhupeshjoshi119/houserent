import { createServer } from 'node:http'
import { createApplication } from './app'

const app = createApplication()

// local development
if (process.env.NODE_ENV !== 'production') {
    const server = createServer(app)
    const PORT: number = 8080
    server.listen(PORT, () => {
        console.log(`Http server is running on PORT ${PORT}`)
    })
}

// vercel serverless export
export default app