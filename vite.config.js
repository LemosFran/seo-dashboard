import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import auditHandler from './api/audit.js'

function localAuditApi() {
  return {
    name: 'local-audit-api',
    configureServer(server) {
      server.middlewares.use('/api/audit', async (req, res, next) => {
        if (req.method !== 'POST') return next()
        try {
          let rawBody = ''
          for await (const chunk of req) {
            rawBody += chunk
            if (rawBody.length > 1_000_000) {
              res.statusCode = 413
              res.end(JSON.stringify({ ok: false, reason: 'bad-request' }))
              return
            }
          }
          req.body = rawBody ? JSON.parse(rawBody) : {}
          const apiResponse = {
            status(code) { res.statusCode = code; return this },
            json(value) {
              res.setHeader('Content-Type', 'application/json; charset=utf-8')
              res.end(JSON.stringify(value))
              return this
            },
          }
          await auditHandler(req, apiResponse)
        } catch (error) {
          server.config.logger.error(`[local-audit-api] ${error.message}`)
          if (!res.headersSent) {
            res.statusCode = 500
            res.setHeader('Content-Type', 'application/json; charset=utf-8')
            res.end(JSON.stringify({ ok: false, reason: 'local-api-error' }))
          }
        }
      })
    },
  }
}

export default defineConfig(({ mode }) => {
  // Read server-side .env files for the local API without exposing secrets to the browser.
  const env = loadEnv(mode, process.cwd(), '')
  if (!process.env.ANTHROPIC_API_KEY && env.ANTHROPIC_API_KEY) {
    process.env.ANTHROPIC_API_KEY = env.ANTHROPIC_API_KEY
  }
  return {
    plugins: [react(), localAuditApi()],
  }
})
