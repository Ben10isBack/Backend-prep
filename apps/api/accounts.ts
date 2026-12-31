import express from 'express'
import { existsSync, readFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { join } from 'node:path'
import { parseEnv } from 'node:util'

export function accountConfig(loadProfile: boolean) {
  const file = join(homedir(), '.bytetrail', 'accounts.env')
  const env = loadProfile && existsSync(file) ? parseEnv(readFileSync(file, 'utf8')) : {}
  const url = process.env.SUPABASE_URL || env.SUPABASE_URL || ''
  const key = process.env.SUPABASE_PUBLISHABLE_KEY || env.SUPABASE_PUBLISHABLE_KEY || ''
  return /^https:\/\/[a-z0-9-]+\.supabase\.co$/.test(url) && /^sb_publishable_[\w-]+$/.test(key)
    ? { url, key }
    : null
}

export function accounts(config: NonNullable<ReturnType<typeof accountConfig>>) {
  const router = express.Router()
  const endpoints = new Set([
    'POST /auth/v1/signup',
    'POST /auth/v1/token',
    'POST /auth/v1/recover',
    'POST /auth/v1/logout',
    'GET /auth/v1/user',
    'PUT /auth/v1/user',
    'GET /auth/v1/authorize',
    'GET /rest/v1/learner_profiles',
    'POST /rest/v1/learner_profiles',
    'PATCH /rest/v1/learner_profiles',
    'GET /rest/v1/learner_themes',
    'POST /rest/v1/learner_themes',
    'POST /rest/v1/rpc/switch_learner_theme',
    'GET /rest/v1/learner_progress',
    'POST /rest/v1/learner_progress',
    'PATCH /rest/v1/learner_progress',
  ])
  router.use(
    express.raw({ type: 'application/json', limit: '8mb', inflate: false }),
    async (req, res) => {
      if (!endpoints.has(req.method + ' ' + req.path)) return res.sendStatus(404)
      const target = new URL(config.url + req.path)
      target.search = new URL(req.url, 'http://localhost').search
      const headers = new Headers({ apikey: config.key, 'content-type': 'application/json' })
      const token = req.get('authorization')
      if (token?.startsWith('Bearer ') && token !== 'Bearer bytetrail-local')
        headers.set('authorization', token)
      for (const k of ['prefer', 'accept', 'x-supabase-api-version'])
        if (req.get(k)) headers.set(k, req.get(k)!)
      try {
        const response = await fetch(target, {
          method: req.method,
          headers,
          body: req.body,
          redirect: 'manual',
          signal: AbortSignal.timeout(16000),
        })
        if (response.status >= 300 && response.status < 400) {
          const redirect = response.headers.get('location')
          if (
            req.path === '/auth/v1/authorize' &&
            redirect?.startsWith('https://') &&
            !redirect.includes(config.key)
          )
            return res.redirect(302, redirect)
          return res.sendStatus(502)
        }
        const body = await response.text()
        if (body.includes(config.key)) return res.sendStatus(502)
        return res.status(response.status).type('application/json').send(body)
      } catch {
        return res.status(502).json({ message: 'Account service unavailable.' })
      }
    },
  )
  return router
}
