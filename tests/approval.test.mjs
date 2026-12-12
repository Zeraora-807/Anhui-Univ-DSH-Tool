import assert from 'node:assert/strict'
import { registerHooks } from 'node:module'
import test from 'node:test'

// Only the host's tool descriptor factory is needed to register the real tools.
const hooks = registerHooks({
  resolve(specifier, context, next) {
    if (specifier === '@deepseek-ai/dsh-tools') {
      return { shortCircuit: true, url: 'data:text/javascript,export const defineTool = tool => tool' }
    }
    return next(specifier, context)
  },
})
const { apply } = await import('../src/index.ts')
const { AhuCoreBridge } = await import('../src/bridge.ts')
hooks.deregister()

function fixture(t, decision) {
  const tools = new Map()
  const request = t.mock.fn(decision)
  const call = t.mock.method(AhuCoreBridge.prototype, 'call', async () => ({ ok: true }))
  const controller = new AbortController()
  const exec = { agent: {}, signal: controller.signal, callId: 'first' }
  apply({
    get: key => key === 'approval' && decision ? { request } : undefined,
    tools: { register: tool => tools.set(tool.name, tool) },
    effect: install => t.after(install()),
  })
  const run = (name, overrides) => tools.get(name).execute({}, { ...exec, ...overrides })
  return { request, call, run, controller }
}

test('one approval cannot be reused for grades or a second identical query', async t => {
  const { run, call, request } = fixture(t, async ({ callId }) =>
    callId === 'first' ? 'allowed-once' : 'denied')
  await run('ahu_get_schedule')
  for (const name of ['ahu_get_grades', 'ahu_get_schedule']) {
    await assert.rejects(run(name, { callId: name }), { code: 'AHU_AUTHORIZATION_DENIED' })
  }
  assert.equal(request.mock.callCount(), 3)
  assert.match(request.mock.calls[1].arguments[0].reason, /grades will be returned/)
  assert.equal(call.mock.callCount(), 1)
  assert.equal(call.mock.calls[0].arguments[0], 'schedule')
})

test('status works without approval, account calls fail closed', async t => {
  const { run, call } = fixture(t)
  assert.equal((await run('ahu_plugin_status')).loaded, true)
  await assert.rejects(run('ahu_get_grades'), /user-approval/)
  await assert.rejects(run('ahu_get_exams', { agent: undefined }), /agent-backed/)
  assert.equal(call.mock.callCount(), 0)
})

test('cancellation while awaiting approval cannot reach the local core', async t => {
  const { run, controller, call, request } = fixture(t, async () => {
    controller.abort()
    return 'allowed-once'
  })
  await assert.rejects(run('ahu_get_exams'), { name: 'AbortError' })
  await assert.rejects(run('ahu_get_semesters'), { name: 'AbortError' })
  assert.equal(request.mock.callCount(), 1)
  assert.equal(call.mock.callCount(), 0)
})
